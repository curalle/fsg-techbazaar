import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { cancelOrder, markOrderPaid } from "@/lib/orders";
import { getBill, verifyBillplzSignature } from "@/lib/payments/billplz";

export const metadata = { robots: { index: false } };

/**
 * Where Billplz sends the buyer after paying (GET ?billplz[id]=..&billplz[paid]=..&billplz[x_signature]=..).
 * The callback is the main source of truth; this confirms straight away so the buyer
 * sees "paid" without waiting for it.
 */
export default async function BillplzReturn({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string") params[k] = v;
  const id = params["billplz[id]"];
  if (!id || !verifyBillplzSignature(params)) redirect("/cart?cancelled=1");

  const order = await prisma.order.findUnique({ where: { stripeSessionId: id } });
  if (!order) redirect("/cart?cancelled=1");

  if (order.status !== "PAID") {
    let paid = false;
    try {
      const bill = await getBill(id);
      paid = bill.paid && bill.amount === order.total;
    } catch (err) {
      console.error("billplz return check failed", err);
      // Trust the signed redirect only as far as showing "processing"; the callback will confirm.
      if (params["billplz[paid]"] === "true") redirect(`/checkout/success?session_id=${encodeURIComponent(id)}`);
    }
    if (paid) await markOrderPaid({ orderId: order.id, paymentIntentId: params["billplz[transaction_id]"] || null });
    else {
      await cancelOrder(order.id);
      redirect("/cart?cancelled=1");
    }
  }
  redirect(`/checkout/success?session_id=${encodeURIComponent(id)}`);
}
