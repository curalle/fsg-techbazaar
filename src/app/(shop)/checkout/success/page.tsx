import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { markOrderPaid } from "@/lib/orders";
import { formatMoney } from "@/lib/format";
import { ClearCart } from "@/components/clear-cart";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  let order = session_id ? await prisma.order.findUnique({ where: { stripeSessionId: session_id }, include: { items: true } }) : null;

  // The webhook is the source of truth; this is a fallback so local dev works without `stripe listen`.
  if (order && order.status === "PENDING" && session_id?.startsWith("cs_") && isStripeConfigured()) {
    try {
      const stripe = getStripe();
      const s = await stripe.checkout.sessions.retrieve(session_id, { expand: ["payment_intent"] });
      if (s.payment_status === "paid") {
        const pi = typeof s.payment_intent === "object" ? s.payment_intent : null;
        const charge = pi?.latest_charge;
        await markOrderPaid({
          orderId: order.id,
          email: s.customer_details?.email,
          paymentIntentId: pi?.id,
          chargeId: typeof charge === "string" ? charge : charge?.id,
          shippingName: s.customer_details?.name,
          shippingAddress: s.customer_details?.address ? JSON.parse(JSON.stringify(s.customer_details.address)) : null,
        });
        order = await prisma.order.findUnique({ where: { id: order.id }, include: { items: true } });
      }
    } catch (e) {
      console.error("success page verification failed", e);
    }
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">We couldn&apos;t find that order</h1>
        <Link href="/" className="btn-primary mt-6">Back to the store</Link>
      </div>
    );
  }

  const paid = order.status === "PAID";
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      {paid && <ClearCart />}
      <div className="card p-8 text-center">
        {paid ? <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" /> : <Clock className="mx-auto h-14 w-14 text-amber-500" />}
        <h1 className="mt-4 text-3xl font-bold">{paid ? "Thank you for your order!" : "Payment processing"}</h1>
        <p className="mt-2 text-slate-500">
          Order <b>#{order.number}</b>{" "}
          {paid ? `is confirmed. We\u2019ll email updates to ${order.email}.` : "is waiting for payment confirmation. Refresh this page in a minute once the bank confirms."}
        </p>
        <ul className="mt-8 divide-y divide-slate-100 text-left">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {i.image && <img src={i.image} alt="" className="h-14 w-14 rounded-lg object-cover" />}
              <div className="flex-1 text-sm">
                <p className="font-medium">{i.title}</p>
                <p className="text-slate-500">{i.variantName ? `${i.variantName} · ` : ""}Qty {i.quantity}</p>
              </div>
              <p className="text-sm font-semibold">{formatMoney(i.unitPrice * i.quantity, order.currency)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between border-t border-slate-100 pt-4 font-semibold">
          <span>Total paid</span>
          <span>{formatMoney(order.total, order.currency)}</span>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/track?order=${order.number}&email=${encodeURIComponent(order.email)}`} className="btn-primary">Track order</Link>
          <Link href="/products" className="btn-secondary">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
