import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { cancelOrder, markOrderPaid } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch (err) {
    return NextResponse.json({ error: `Invalid signature: ${(err as Error).message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status !== "paid") break; // async methods (e.g. FPX) confirm later
        const orderId = session.metadata?.orderId ?? session.client_reference_id;
        if (!orderId) break;
        const piId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
        let chargeId: string | null = null;
        if (piId) {
          const pi = await stripe.paymentIntents.retrieve(piId);
          chargeId = typeof pi.latest_charge === "string" ? pi.latest_charge : (pi.latest_charge?.id ?? null);
        }
        const shipping = session.collected_information?.shipping_details;
        await markOrderPaid({
          orderId,
          email: session.customer_details?.email,
          paymentIntentId: piId,
          chargeId,
          shippingName: shipping?.name,
          shippingAddress: shipping?.address ? JSON.parse(JSON.stringify(shipping.address)) : null,
        });
        break;
      }
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId ?? session.client_reference_id;
        if (orderId) await cancelOrder(orderId);
        break;
      }
      case "account.updated": {
        const account = event.data.object as Stripe.Account;
        await prisma.seller.updateMany({
          where: { stripeAccountId: account.id },
          data: { payoutsEnabled: Boolean(account.charges_enabled && account.payouts_enabled) },
        });
        break;
      }
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
        if (pi && charge.refunded) await prisma.order.updateMany({ where: { stripePaymentIntentId: pi }, data: { status: "REFUNDED" } });
        break;
      }
    }
  } catch (err) {
    console.error(`webhook ${event.type} failed`, err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 }); // Stripe will retry
  }

  return NextResponse.json({ received: true });
}
