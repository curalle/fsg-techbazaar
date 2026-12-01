import type { Affiliate, Voucher } from "@prisma/client";
import { prisma } from "./prisma";
import { getSettings } from "./settings";

export type CartInput = { productId: string; variantId?: string | null; quantity: number }[];
export type DeliveryChoice = "DELIVERY" | "PICKUP";

export class CheckoutError extends Error {}

export type PricedLine = {
  productId: string;
  variantId: string | null;
  sellerId: string;
  sellerUserId: string;
  title: string;
  variantName: string | null;
  image: string | null;
  unitPrice: number;
  quantity: number;
  commission: number;
  affiliateCommission: number;
  shippingShare: number;
  sellerEarning: number;
};

export type Quote = {
  lines: PricedLine[];
  subtotal: number;
  shipping: number;
  discount: number;
  shippingDiscount: number;
  total: number;
  commissionRate: number;
  deliveryMethod: DeliveryChoice;
  pickupAllowed: boolean;
  voucher: Voucher | null;
  voucherError: string | null;
  affiliate: (Affiliate & { user: { name: string } }) | null;
  affiliateError: string | null;
  /** Postage per seller, for display. */
  sellers: { sellerId: string; storeName: string; shipping: number }[];
};

/** Works out what a voucher takes off. Returns an error message instead when it can't be used. */
export async function evaluateVoucher(
  code: string,
  userId: string | null,
  subtotal: number,
  shipping: number,
): Promise<{ voucher: Voucher; discount: number; shippingDiscount: number } | { error: string }> {
  const voucher = await prisma.voucher.findUnique({ where: { code: code.trim().toUpperCase() } });
  const now = new Date();
  if (!voucher || !voucher.active) return { error: "This voucher code isn't valid." };
  if (voucher.startsAt && voucher.startsAt > now) return { error: "This voucher isn't active yet." };
  if (voucher.expiresAt && voucher.expiresAt < now) return { error: "This voucher has expired." };
  if (voucher.usageLimit !== null && voucher.usedCount >= voucher.usageLimit) return { error: "This voucher has been fully redeemed." };
  if (!userId) return { error: "Sign in to use vouchers." };
  if (subtotal < voucher.minSpend) return { error: `Spend at least RM${(voucher.minSpend / 100).toFixed(2)} to use this voucher.` };
  const used = await prisma.order.count({ where: { userId, voucherId: voucher.id, status: "PAID" } });
  if (used >= voucher.perUserLimit) return { error: "You've already used this voucher." };

  const base = voucher.type === "SHIPPING" ? shipping : subtotal;
  if (voucher.type === "SHIPPING" && shipping === 0) return { error: "This postage voucher only applies to orders with postage." };
  let amount = voucher.kind === "FIXED" ? voucher.value : Math.round((base * voucher.value) / 100);
  if (voucher.maxDiscount) amount = Math.min(amount, voucher.maxDiscount);
  amount = Math.min(amount, base);
  return voucher.type === "SHIPPING"
    ? { voucher, discount: 0, shippingDiscount: amount }
    : { voucher, discount: amount, shippingDiscount: 0 };
}

/**
 * Prices a cart from the database (client prices are never trusted):
 * postage is set per product by the seller and charged once per seller (the highest fee among their items),
 * campus pickup is free when every item allows it, the platform commission and any Siswapreneur commission
 * come out of the seller's share, and vouchers are funded by the platform.
 */
export async function priceCart(
  items: CartInput,
  opts: { deliveryMethod?: DeliveryChoice; voucherCode?: string | null; affiliateCode?: string | null },
  user: { id: string } | null,
): Promise<Quote> {
  const settings = await getSettings();
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) }, type: "PRODUCT", status: "ACTIVE", seller: { status: "APPROVED" } },
    include: { variants: true, seller: { select: { id: true, userId: true, storeName: true } } },
  });

  let affiliate: Quote["affiliate"] = null;
  let affiliateError: string | null = null;
  if (opts.affiliateCode?.trim()) {
    affiliate = await prisma.affiliate.findUnique({ where: { code: opts.affiliateCode.trim().toUpperCase() }, include: { user: { select: { name: true } } } });
    if (!affiliate || affiliate.status !== "ACTIVE") {
      affiliateError = "This Siswapreneur code isn't valid.";
      affiliate = null;
    } else if (user && affiliate.userId === user.id) {
      affiliateError = "You can't use your own Siswapreneur code.";
      affiliate = null;
    }
  }

  const raw = items.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) throw new CheckoutError("An item in your cart is no longer available.");
    const variant = item.variantId ? product.variants.find((v) => v.id === item.variantId) : null;
    if (item.variantId && !variant) throw new CheckoutError(`The selected option for ${product.title} is unavailable.`);
    const available = variant ? variant.stock : product.stock;
    if (available < item.quantity) throw new CheckoutError(`Only ${available} left of ${product.title}.`);
    return { item, product, variant };
  });

  const pickupAllowed = raw.length > 0 && raw.every((r) => r.product.pickupAvailable);
  const deliveryMethod: DeliveryChoice = opts.deliveryMethod === "PICKUP" && pickupAllowed ? "PICKUP" : "DELIVERY";

  // Postage per seller = highest postage among that seller's items
  const postage = new Map<string, number>();
  if (deliveryMethod === "DELIVERY") {
    for (const r of raw) postage.set(r.product.sellerId, Math.max(postage.get(r.product.sellerId) ?? 0, r.product.shippingFee));
  }
  const charged = new Set<string>();

  const lines: PricedLine[] = raw.map(({ item, product, variant }) => {
    const unitPrice = variant?.price ?? product.price;
    const lineTotal = unitPrice * item.quantity;
    const commission = Math.round(lineTotal * settings.commissionRate);
    const selfReferral = affiliate && affiliate.userId === product.seller.userId;
    const affiliateCommission = affiliate && !selfReferral ? Math.round(lineTotal * product.affiliateRate) : 0;
    let shippingShare = 0;
    if (!charged.has(product.sellerId)) {
      shippingShare = postage.get(product.sellerId) ?? 0;
      charged.add(product.sellerId);
    }
    return {
      productId: product.id,
      variantId: variant?.id ?? null,
      sellerId: product.sellerId,
      sellerUserId: product.seller.userId,
      title: product.title,
      variantName: variant?.name ?? null,
      image: product.images[0] ?? null,
      unitPrice,
      quantity: item.quantity,
      commission,
      affiliateCommission,
      shippingShare,
      sellerEarning: lineTotal - commission - affiliateCommission + shippingShare,
    };
  });

  const subtotal = lines.reduce((n, l) => n + l.unitPrice * l.quantity, 0);
  const shipping = lines.reduce((n, l) => n + l.shippingShare, 0);

  let voucher: Voucher | null = null;
  let voucherError: string | null = null;
  let discount = 0;
  let shippingDiscount = 0;
  if (opts.voucherCode?.trim()) {
    const v = await evaluateVoucher(opts.voucherCode, user?.id ?? null, subtotal, shipping);
    if ("error" in v) voucherError = v.error;
    else ({ voucher, discount, shippingDiscount } = v);
  }

  const sellers = [...new Map(raw.map((r) => [r.product.sellerId, r.product.seller.storeName])).entries()].map(([sellerId, storeName]) => ({
    sellerId,
    storeName,
    shipping: postage.get(sellerId) ?? 0,
  }));

  return {
    lines, subtotal, shipping, discount, shippingDiscount, total: subtotal + shipping - discount - shippingDiscount,
    commissionRate: settings.commissionRate, deliveryMethod, pickupAllowed, voucher, voucherError, affiliate, affiliateError, sellers,
  };
}
