import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { sendVerification } from "@/lib/verification";

/** Re-sends the verification email. Always answers the same way so it can't be used to find accounts. */
export async function POST(req: Request) {
  const parsed = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
  const { email } = parsed.data;
  const ip = await clientIp(req.headers);
  if (!(await rateLimit(`verify:${email}`, 3, 3600)) || !(await rateLimit(`verify-ip:${ip}`, 10, 3600))) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.emailVerified) await sendVerification(user);
  return NextResponse.json({ ok: true });
}
