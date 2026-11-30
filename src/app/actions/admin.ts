"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGateway } from "@/lib/payments";

const admin = () => requireUser(["ADMIN"], "/admin");

export async function setSellerStatus(form: FormData) {
  await admin();
  const { id, status } = z.object({ id: z.string(), status: z.enum(["APPROVED", "REJECTED", "SUSPENDED", "PENDING"]) }).parse(Object.fromEntries(form));
  const seller = await prisma.seller.update({ where: { id }, data: { status } });
  if (status === "APPROVED") await prisma.user.updateMany({ where: { id: seller.userId, role: "CUSTOMER" }, data: { role: "SELLER" } });
  revalidatePath("/admin", "layout");
}

export async function moderateProduct(form: FormData) {
  await admin();
  const { id, action } = z.object({ id: z.string(), action: z.enum(["approve", "reject", "feature", "unfeature"]) }).parse(Object.fromEntries(form));
  const data =
    action === "approve" ? { status: "ACTIVE" as const } :
    action === "reject" ? { status: "REJECTED" as const, featured: false } :
    { featured: action === "feature" };
  await prisma.product.update({ where: { id }, data });
  revalidatePath("/admin/products");
  revalidatePath("/");
}

const settingsSchema = z.object({
  commissionPercent: z.coerce.number().min(0).max(50),
  shippingFlat: z.coerce.number().min(0).max(1000),
  freeShippingAt: z.coerce.number().min(0).max(100000),
});

export async function updateSettings(_: { error: string; ok?: boolean }, form: FormData) {
  await admin();
  const parsed = settingsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = { commissionRate: d.commissionPercent / 100, shippingFlat: Math.round(d.shippingFlat * 100), freeShippingAt: Math.round(d.freeShippingAt * 100) };
  await prisma.platformSetting.upsert({ where: { id: "default" }, update: data, create: { id: "default", ...data } });
  revalidatePath("/admin/settings");
  return { error: "", ok: true };
}

/** Retries a held/failed payout through Stripe Connect, or records a manual bank transfer. */
export async function settlePayout(form: FormData) {
  await admin();
  const { id, mode } = z.object({ id: z.string(), mode: z.enum(["retry", "manual"]) }).parse(Object.fromEntries(form));
  const payout = await prisma.payout.findUnique({ where: { id }, include: { seller: true, order: true } });
  if (!payout || payout.status === "PAID") return;
  if (mode === "manual") {
    await prisma.payout.update({ where: { id }, data: { status: "PAID", note: "Settled manually by admin" } });
  } else {
    const gateway = getGateway();
    if (!payout.seller.stripeAccountId || !payout.seller.payoutsEnabled || !gateway.transferToSeller) {
      await prisma.payout.update({ where: { id }, data: { note: "Seller still has no active Stripe account" } });
    } else {
      try {
        const { transferId } = await gateway.transferToSeller({
          orderId: payout.orderId ?? payout.id,
          currency: payout.currency,
          amount: payout.amount,
          destinationAccountId: payout.seller.stripeAccountId,
        });
        await prisma.payout.update({ where: { id }, data: { status: "PAID", stripeTransferId: transferId, note: null } });
      } catch (e) {
        await prisma.payout.update({ where: { id }, data: { status: "FAILED", note: (e as Error).message.slice(0, 300) } });
      }
    }
  }
  revalidatePath("/admin/payouts");
}
