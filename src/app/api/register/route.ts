import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { STAFF_DOMAIN, STUDENT_DOMAIN, demoLoginsEnabled, isAdminEmail, isDemoEmail, memberTypeForEmail } from "@/lib/access";
import { clientIp, rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { sendVerification } from "@/lib/verification";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!(await rateLimit(`register:${await clientIp(req.headers)}`, 5, 3600))) return fail(TOO_MANY, 429);
  const parsed = registerSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { name, email, password, memberNo } = parsed.data;

  const admin = isAdminEmail(email);
  if (isDemoEmail(email) && !demoLoginsEnabled()) return fail("This email is reserved. Please use your own email address.");

  // A UiTM email makes a campus member (must match the Student/Staff choice and give a number).
  // Any other email makes a public account: it can shop, book services and hire riders,
  // but not use the board, Siswapreneur or rider sign-up. Every account still verifies its email.
  const memberType = memberTypeForEmail(email);
  const chosen = parsed.data.memberType;
  if (!admin) {
    if (!memberType && chosen && chosen !== "PUBLIC") {
      return fail(`Student and staff accounts need a UiTM email: @${STUDENT_DOMAIN} or @${STAFF_DOMAIN}. Choose Public to sign up with another email.`);
    }
    if (memberType) {
      if (chosen && chosen !== memberType) {
        return fail(memberType === "STUDENT" ? "That's a UiTM student email. Choose Student above." : "That's a UiTM staff email. Choose Staff above.");
      }
      if (!memberNo) return fail(memberType === "STUDENT" ? "Enter your student (matric) number" : "Enter your staff number");
      if (memberType === "STUDENT" && !/^\d{10}$/.test(memberNo)) return fail("Student numbers have 10 digits, e.g. 2023123456");
      if (memberType === "STAFF" && !/^[A-Z0-9]{4,12}$/.test(memberNo)) return fail("Enter a valid staff number (letters and numbers only)");
      if (await prisma.user.findFirst({ where: { memberType, memberNo } })) {
        return fail(`An account already uses this ${memberType === "STUDENT" ? "student" : "staff"} number. Sign in, or contact the admin if this is a mistake.`, 409);
      }
    }
  }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return fail("An account with this email already exists. Try signing in.", 409);

  const user = await prisma.user.create({
    data: {
      name, email, passwordHash: await bcrypt.hash(password, 12),
      role: admin ? "ADMIN" : "CUSTOMER",
      memberType,
      memberNo: memberType ? memberNo ?? null : null,
      emailVerified: admin ? new Date() : null,
    },
  });
  if (admin) return NextResponse.json({ ok: true, verify: false }, { status: 201 });
  const sent = await sendVerification(user);
  return NextResponse.json({ ok: true, verify: true, sent }, { status: 201 });
}
