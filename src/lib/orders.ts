import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { CURRENCY } from "./format";
import { getGateway } from "./payments";
import { CheckoutError, priceCart, type CartInput, type DeliveryChoice } from "./pricing";

export { CheckoutError, type CartInput };

export type CheckoutOptions = { deliveryMethod?: DeliveryChoice; voucherCode?: string | null; affiliateCode?: string | null };

/** Prices the cart on the server and stores a PENDING order. */
export async function createPendingOrder(items: CartInput, user: { id: string; email: string } | null, opts: CheckoutOptions = {}) {
  const quote = await priceCart(items, opts, user);
  if (quote.voucherError && opts.voucherCode) throw new CheckoutError(quote.voucherError);
  if (quote.total < 200) throw new CheckoutError("Online payments need a total of at least RM2.00.");
  const order = await prisma.order.create({
    data: {
      userId: user?.id,
      email: user?.email ?? "",
      currency: CURRENCY,
      subtotal: quote.subtotal,
      shipping: quote.shipping,
      discount: quote.discount,
      shippingDiscount: quote.shippingDiscount,
      total: quote.total,
      commissionRate: quote.commissionRate,
      deliveryMethod: quote.deliveryMethod,
      voucherId: quote.voucher?.id,
      affiliateId: quote.affiliate?.id,
      items: {
        create: quote.lines.map(({ sellerUserId: _seller, productId, variantId, sellerId, ...l }) => ({
          ...l,
          product: { connect: { id: productId } },
          variant: variantId ? { connect: { id: variantId } } : undefined,
          seller: { connect: { id: sellerId } },
        })),
      },
    },
    include: { items: true },
  });
  return { order, quote };
}

/** Creates the hosted payment page for an order and remembers its session id. */
export async function startCheckout(items: CartInput, user: { id: string; email: string } | null, opts: CheckoutOptions = {}, gatewayId?: string) {
  const { order, quote } = await createPendingOrder(items, user, opts);
  const gateway = getGateway(gatewayId);
  const { url, sessionId } = await gateway.createCheckout({
    orderId: order.id,
    orderNumber: order.number,
    currency: order.currency,
    email: user?.email,
    shippingAmount: order.shipping - order.shippingDiscount,
    discountAmount: order.discount,
    discountLabel: quote.voucher?.code,
    collectAddress: order.deliveryMethod === "DELIVERY",
    lines: order.items.map((i) => ({
      name: i.variantName ? `${i.title} (${i.variantName})` : i.title,
      image: i.image,
      unitAmount: i.unitPrice,
      quantity: i.quantity,
    })),
  });
  await prisma.order.update({ where: { id: order.id }, data: { stripeSessionId: sessionId } });
  return { url, orderId: order.id };
}

/**
 * Idempotently marks an order paid: decrements stock, moves items to PAID,
 * and pays each seller their share (Stripe Connect transfer when the seller is onboarded,
 * otherwise a PENDING payout the admin can settle later).
 */
export async function markOrderPaid(opts: {
  orderId: string;
  email?: string | null;
  paymentIntentId?: string | null;
  chargeId?: string | null;
  shippingName?: string | null;
  shippingAddress?: Prisma.InputJsonValue | null;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: opts.orderId }, include: { items: true } });
    if (!order) throw new Error(`Order ${opts.orderId} not found`);
    if (order.status === "PAID") return null; // already handled (webhook retry)
    if (order.voucherId) await tx.voucher.update({ where: { id: order.voucherId }, data: { usedCount: { increment: 1 } } });

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        email: order.email || opts.email || "",
        stripePaymentIntentId: opts.paymentIntentId ?? undefined,
        shippingName: opts.shippingName ?? undefined,
        shippingAddress: opts.shippingAddress ?? undefined,
      },
    });

    for (const item of order.items) {
      await tx.orderItem.update({ where: { id: item.id }, data: { fulfillmentStatus: "PAID" } });
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity }, soldCount: { increment: item.quantity } },
      });
      if (item.variantId) {
        await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { decrement: item.quantity } } });
      }
    }

    // Group seller earnings
    const bySeller = new Map<string, number>();
    for (const item of order.items) bySeller.set(item.sellerId, (bySeller.get(item.sellerId) ?? 0) + item.sellerEarning);

    const payouts = [];
    for (const [sellerId, amount] of bySeller) {
      payouts.push(
        await tx.payout.create({
          data: { sellerId, orderId: order.id, amount, currency: order.currency, status: "PENDING" },
          include: { seller: true },
        }),
      );
    }
    return { order, payouts };
  });

  if (!result) return;

  // Transfers happen outside the DB transaction (network calls).
  const gateway = getGateway();
  for (const payout of result.payouts) {
    const { seller } = payout;
    if (!gateway.transferToSeller || !seller.stripeAccountId || !seller.payoutsEnabled) {
      await prisma.payout.update({
        where: { id: payout.id },
        data: { note: "Seller has not finished Stripe onboarding. Held for manual payout." },
      });
      continue;
    }
    try {
      const { transferId } = await gateway.transferToSeller({
        orderId: result.order.id,
        currency: result.order.currency,
        amount: payout.amount,
        destinationAccountId: seller.stripeAccountId,
        sourceTransaction: opts.chargeId,
      });
      await prisma.payout.update({ where: { id: payout.id }, data: { status: "PAID", stripeTransferId: transferId } });
    } catch (err) {
      await prisma.payout.update({
        where: { id: payout.id },
        data: { status: "FAILED", note: err instanceof Error ? err.message.slice(0, 300) : "Transfer failed" },
      });
    }
  }
}

export async function cancelOrder(orderId: string) {
  await prisma.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
  await prisma.orderItem.updateMany({ where: { orderId, fulfillmentStatus: "PENDING" }, data: { fulfillmentStatus: "CANCELLED" } });
}
