import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Sign in to save items" }, { status: 401 });
  const parsed = z.object({ productId: z.string().min(1) }).safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid product" }, { status: 400 });
  const key = { userId_productId: { userId: session.user.id, productId: parsed.data.productId } };
  const existing = await prisma.wishlistItem.findUnique({ where: key });
  if (existing) {
    await prisma.wishlistItem.delete({ where: key });
    return NextResponse.json({ saved: false });
  }
  await prisma.wishlistItem.create({ data: { userId: session.user.id, productId: parsed.data.productId } });
  return NextResponse.json({ saved: true });
}
