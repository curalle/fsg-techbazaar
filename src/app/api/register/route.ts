import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { demoLoginsEnabled, isAdminEmail, isDemoEmail } from "@/lib/access";

export async function POST(req: Request) {
  const parsed = registerSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const { name, email, password } = parsed.data;
  if (isDemoEmail(email) && !demoLoginsEnabled()) {
    return NextResponse.json({ error: "Please use a real email address" }, { status: 400 });
  }
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 10), role: isAdminEmail(email) ? "ADMIN" : "CUSTOMER" } });
  return NextResponse.json({ ok: true }, { status: 201 });
}
