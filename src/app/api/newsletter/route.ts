import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit, TOO_MANY } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (!(await rateLimit(`newsletter:${await clientIp(req.headers)}`, 5, 3600))) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  const parsed = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
  await prisma.newsletterSubscriber.upsert({ where: { email: parsed.data.email }, update: {}, create: parsed.data });
  return NextResponse.json({ ok: true });
}
