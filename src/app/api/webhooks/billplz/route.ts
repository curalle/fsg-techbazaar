import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { markOrderPaid } from "@/lib/orders";
import { getBill, verifyBillplzSignature } from "@/lib/payments/billplz";
import { confirmPassBill } from "@/lib/pass-payments";

/**
 * Billplz payment callback (server to server, form-encoded, signed with X Signature).
 * The signature proves the call came from Billplz; we then re-read the bill from the
 * Billplz API and check the amount before marking the order paid.
 */
export async function POST(req: Request) {
  const params = Object.fromEntries(new URLSearchParams(await req.text())) as Record<string, string>;
  if (!verifyBillplzSignature(params)) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  if (params.paid !== "true") return NextResponse.json({ received: true });

  const order = await prisma.order.findUnique({ where: { stripeSessionId: params.id } });
  if (!order) {
    // Not an order: maybe a monthly listing fee for services or SiswaRunner.
    const pass = await prisma.listingPass.findUnique({ where: { billId: params.id } });
    if (!pass) return NextResponse.json({ error: "Unknown bill" }, { status: 404 });
    try {
      if ((await confirmPassBill(pass)) === "mismatch") return NextResponse.json({ error: "Bill not paid or amount mismatch" }, { status: 409 });
    } catch (err) {
      console.error("billplz pass callback failed", err);
      return NextResponse.json({ error: "Handler failed" }, { status: 500 });
    }
    return NextResponse.json({ received: true });
  }

  try {
    const bill = await getBill(params.id);
    if (!bill.paid || bill.amount !== order.total) {
      console.error("billplz callback mismatch", { bill: bill.id, paid: bill.paid, amount: bill.amount, total: order.total });
      return NextResponse.json({ error: "Bill not paid or amount mismatch" }, { status: 409 });
    }
    await markOrderPaid({ orderId: order.id, paymentIntentId: params.transaction_id || null });
  } catch (err) {
    console.error("billplz callback failed", err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 }); // Billplz retries
  }
  return NextResponse.json({ received: true });
}
