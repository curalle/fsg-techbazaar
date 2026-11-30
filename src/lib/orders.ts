import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { CURRENCY } from "./format";
import { getSettings, shippingFor } from "./settings";
import { getGateway } from "./payments";

export type CartInput = { productId: string; variantId?: string | null; quantity: number }[];

export class CheckoutError extends Error {}

/**
 * Re-prices the cart from the database (never trust client prices), checks stock,
 * splits commission per line, and stores a PENDING order.
 */
export async function createPendingOrder(items: CartInput, user: { id: string; email: string } | null) {
  const settings = await getSettings();
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) }, status: "ACTIVE", seller: { status: "APPROVED" } },
    include: { variants: true },
  });

  const lines: Prisma.OrderItemCreateWithoutOrderInput[] = [];
  let subtotal = 0;

  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) throw new CheckoutError("An item in your cart is no longer available.");
    const variant = item.variantId ? product.variants.find((v) => v.id === item.variantId) : null;
    if (item.variantId && !variant) throw new CheckoutError(`The selected option for ${product.title} is unavailable.`);
    const available = variant ? variant.stock : product.stock;
    if (available < item.quantity) throw new CheckoutError(`Only ${available} left of ${product.title}.`);

    const unitPrice = variant?.price ?? product.price;
    const lineTotal = unitPrice * item.quantity;
    const commission = Math.round(lineTotal * settings.commissionRate);
    subtotal += lineTotal;

    lines.push({
      product: { connect: { id: product.id } },
      variant: variant ? { connect: { id: variant.id } } : undefined,
      seller: { connect: { id: product.sellerId } },
      title: product.title,
      variantName: variant?.name,
      image: product.images[0],
      unitPrice,
      quantity: item.quantity,
      commission,
      sellerEarning: lineTotal - commission,
    });
  }

  const shipping = shippingFor(subtotal, settings);
  return prisma.order.create({
    data: {
      userId: user?.id,
      email: user?.email ?? "",
      currency: CURRENCY,
      subtotal,
      shipping,
      total: subtotal + shipping,
      commissionRate: settings.commissionRate,
      items: { create: lines },
    },
    include: { items: true },
  });
}

/** Creates the hosted payment page for an order and remembers its session id. */
export async function startCheckout(items: CartInput, user: { id: string; email: string } | null, gatewayId?: string) {
  const order = await createPendingOrder(items, user);
  const gateway = getGateway(gatewayId);
  const { url, sessionId } = await gateway.createCheckout({
    orderId: order.id,
    orderNumber: order.number,
    currency: order.currency,
    email: user?.email,
    shippingAmount: order.shipping,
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
