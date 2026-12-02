import { APP_URL, getStripe, isStripeConfigured } from "../stripe";
import type { PaymentGateway } from "./types";
import { BRAND } from "../brand";

export const stripeGateway: PaymentGateway = {
  id: "stripe",
  label: "Card / Wallets (Stripe)",
  isConfigured: isStripeConfigured,

  async createCheckout({ orderId, orderNumber, currency, email, lines, shippingAmount, discountAmount, discountLabel, collectAddress = true }) {
    const stripe = getStripe();
    // Vouchers become a single-use Stripe coupon for this session.
    const coupon = discountAmount
      ? await stripe.coupons.create({ amount_off: discountAmount, currency, duration: "once", max_redemptions: 1, name: discountLabel ? `Voucher ${discountLabel}` : "Voucher" })
      : null;
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email,
      client_reference_id: orderId,
      metadata: { orderId },
      payment_intent_data: {
        // Separate charges and transfers: funds land on the platform and are
        // transferred to each seller (minus commission) by the webhook.
        transfer_group: `order_${orderId}`,
        metadata: { orderId },
      },
      line_items: lines.map((l) => ({
        quantity: l.quantity,
        price_data: {
          currency,
          unit_amount: l.unitAmount,
          product_data: {
            name: l.name,
            images: l.image && l.image.startsWith("http") ? [l.image] : undefined,
          },
        },
      })),
      discounts: coupon ? [{ coupon: coupon.id }] : undefined,
      shipping_address_collection: collectAddress ? { allowed_countries: ["MY", "SG", "BN"] } : undefined,
      shipping_options: [
        {
          shipping_rate_data: {
            display_name: !collectAddress ? "Campus pickup" : shippingAmount === 0 ? "Free postage" : "Postage",
            type: "fixed_amount",
            fixed_amount: { amount: shippingAmount, currency },
            delivery_estimate: { minimum: { unit: "business_day", value: 2 }, maximum: { unit: "business_day", value: 5 } },
          },
        },
      ],
      success_url: `${APP_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/cart?cancelled=1`,
      custom_text: { submit: { message: `${BRAND} order #${orderNumber}` } },
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { url: session.url, sessionId: session.id };
  },

  async transferToSeller({ orderId, currency, amount, destinationAccountId, sourceTransaction }) {
    const stripe = getStripe();
    const transfer = await stripe.transfers.create({
      amount,
      currency,
      destination: destinationAccountId,
      transfer_group: `order_${orderId}`,
      source_transaction: sourceTransaction ?? undefined,
      metadata: { orderId },
    });
    return { transferId: transfer.id };
  },
};
