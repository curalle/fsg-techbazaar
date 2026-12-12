"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession, requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { rateLimit } from "@/lib/rate-limit";
import { productSchema, sellerRegisterSchema } from "@/lib/validators";
import { notifyItemDelivered, notifyItemShipped, safely } from "@/lib/notify";

export async function registerSeller(_: { error: string }, form: FormData) {
  const session = await getSession();
  if (!session?.user) return { error: "Please sign in first" };
  const parsed = sellerRegisterSchema.safeParse({
    storeName: form.get("storeName"),
    description: form.get("description") || undefined,
    phone: form.get("phone") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (await prisma.seller.findUnique({ where: { userId: session.user.id } })) redirect("/seller");

  let slug = slugify(parsed.data.storeName) || "store";
  if (await prisma.seller.findUnique({ where: { slug } })) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  await prisma.$transaction([
    prisma.seller.create({ data: { ...parsed.data, slug, userId: session.user.id } }),
    prisma.user.update({ where: { id: session.user.id, role: "CUSTOMER" }, data: { role: "SELLER" } }),
  ]).catch(async () => {
    // Admins keep their role; just create the store.
    await prisma.seller.create({ data: { ...parsed.data, slug, userId: session.user.id } });
  });
  redirect("/seller/pending");
}

export type ProductFormState = { error: string; fieldErrors?: Record<string, string> };

export async function saveProduct(productId: string | null, payload: unknown): Promise<ProductFormState> {
  const { seller } = await requireSeller();
  if (!(await rateLimit(`listing:${seller.id}`, 60, 86400))) return { error: "You've saved a lot of listings today. Please try again tomorrow." } as ProductFormState;
  const parsed = productSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[i.path.join(".")] ??= i.message;
    return { error: "Please fix the highlighted fields", fieldErrors };
  }
  const d = parsed.data;
  const toMinor = (v: number | null | undefined) => (v === null || v === undefined || Number.isNaN(v) ? null : Math.round(v * 100));
  const compareAt = toMinor(d.compareAtPrice);
  const price = toMinor(d.price)!;
  const variants = d.variants.map((v) => ({ name: v.name, sku: v.sku || null, price: toMinor(v.price), stock: v.stock }));
  const isService = d.type === "SERVICE";
  const stock = isService ? 0 : variants.length ? variants.reduce((n, v) => n + v.stock, 0) : d.stock;
  const servicesCategory = isService ? await prisma.category.findUnique({ where: { slug: "services" } }) : null;
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const availability = isService ? d.availability.map((a) => ({ weekday: a.weekday, startMin: toMin(a.start), endMin: toMin(a.end) })) : [];
  const data = {
    title: d.title,
    description: d.description,
    brand: d.brand,
    categoryId: servicesCategory?.id ?? d.categoryId,
    type: d.type,
    shippingFee: isService ? 0 : toMinor(d.shippingFee) ?? 0,
    pickupAvailable: isService ? false : d.pickupAvailable,
    affiliateRate: isService ? 0 : Math.round(d.affiliatePercent * 10) / 1000,
    durationMins: isService ? d.durationMins : null,
    location: isService ? d.location : null,
    price,
    compareAtPrice: compareAt && compareAt > price ? compareAt : null,
    images: d.images,
    specs: d.specs,
    stock,
    status: d.status === "ACTIVE" ? ("PENDING" as const) : ("DRAFT" as const),
  };
  let outcome = d.status === "ACTIVE" ? "review" : "draft";

  if (productId) {
    const existing = await prisma.product.findFirst({ where: { id: productId, sellerId: seller.id } });
    if (!existing) return { error: "Product not found" };
    await prisma.$transaction(async (tx) => {
      // New or resubmitted listings wait for admin approval. A live listing stays live for stock, price and postage
      // edits, but goes back to review when its title, description, photos or category change.
      const contentChanged =
        existing.title !== data.title || existing.description !== data.description ||
        existing.categoryId !== data.categoryId || existing.images.join("|") !== data.images.join("|");
      const status = d.status === "DRAFT" ? "DRAFT" : existing.status === "ACTIVE" && !contentChanged ? "ACTIVE" : "PENDING";
      outcome = status === "ACTIVE" ? "live" : status === "PENDING" ? "review" : "draft";
      await tx.product.update({ where: { id: productId }, data: { ...data, status } });
      await tx.serviceAvailability.deleteMany({ where: { productId } });
      if (availability.length) await tx.serviceAvailability.createMany({ data: availability.map((a) => ({ ...a, productId })) });
      const keep = await tx.productVariant.findMany({ where: { productId } });
      // Replace variants that are not referenced by orders; update by name otherwise.
      for (const v of variants) {
        const match = keep.find((k) => k.name === v.name);
        if (match) await tx.productVariant.update({ where: { id: match.id }, data: v });
        else await tx.productVariant.create({ data: { ...v, productId } });
      }
      const names = new Set(variants.map((v) => v.name));
      for (const k of keep.filter((k) => !names.has(k.name))) {
        const used = await tx.orderItem.count({ where: { variantId: k.id } });
        if (used) await tx.productVariant.update({ where: { id: k.id }, data: { stock: 0 } });
        else await tx.productVariant.delete({ where: { id: k.id } });
      }
    });
  } else {
    let slug = slugify(d.title);
    if (await prisma.product.findUnique({ where: { slug } })) slug = `${slug}-${Math.random().toString(36).slice(2, 7)}`;
    await prisma.product.create({
      data: { ...data, slug, sellerId: seller.id, variants: { create: isService ? [] : variants }, availability: { create: availability } },
    });
  }
  revalidatePath("/seller/products");
  redirect(`/seller/products?saved=${outcome}`);
}

export async function deleteProduct(form: FormData) {
  const { seller } = await requireSeller();
  const id = z.string().parse(form.get("id"));
  const product = await prisma.product.findFirst({ where: { id, sellerId: seller.id }, include: { _count: { select: { orderItems: true } } } });
  if (!product) return;
  // Products with order history are archived (kept as DRAFT) so past orders stay intact.
  if (product._count.orderItems) await prisma.product.update({ where: { id }, data: { status: "DRAFT", stock: 0 } });
  else await prisma.product.delete({ where: { id } });
  revalidatePath("/seller/products");
}

const fulfilSchema = z.object({
  itemId: z.string(),
  action: z.enum(["ship", "deliver", "cancel"]),
  carrier: z.string().trim().max(40).optional(),
  trackingNumber: z.string().trim().max(60).optional(),
});

export async function updateFulfillment(form: FormData) {
  const { seller } = await requireSeller();
  const d = fulfilSchema.parse(Object.fromEntries(form));
  const item = await prisma.orderItem.findFirst({ where: { id: d.itemId, sellerId: seller.id, order: { status: "PAID" } }, include: { order: { select: { deliveryMethod: true } } } });
  if (!item) return;
  const pickup = item.order.deliveryMethod === "PICKUP";
  if (d.action === "deliver" && pickup && item.fulfillmentStatus === "PAID") {
    // Campus pickup: the buyer collected it in person, so it goes straight to delivered.
    await prisma.orderItem.update({ where: { id: item.id }, data: { fulfillmentStatus: "DELIVERED", shippedAt: new Date(), deliveredAt: new Date() } });
    await safely(() => notifyItemDelivered(item.id));
  } else if (d.action === "ship" && item.fulfillmentStatus === "PAID" && !pickup) {
    await prisma.orderItem.update({
      where: { id: item.id },
      data: { fulfillmentStatus: "SHIPPED", shippedAt: new Date(), carrier: d.carrier || null, trackingNumber: d.trackingNumber || null },
    });
    await safely(() => notifyItemShipped(item.id));
  } else if (d.action === "deliver" && item.fulfillmentStatus === "SHIPPED") {
    await prisma.orderItem.update({ where: { id: item.id }, data: { fulfillmentStatus: "DELIVERED", deliveredAt: new Date() } });
    await safely(() => notifyItemDelivered(item.id));
  }
  revalidatePath("/seller/orders");
}

const storeSchema = z.object({
  storeName: z.string().trim().min(3).max(60),
  description: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(30).optional(),
  logo: z.string().trim().url().or(z.literal("")).optional(),
});

export async function updateStore(_: { error: string; ok?: boolean }, form: FormData) {
  const { seller } = await requireSeller();
  const parsed = storeSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await prisma.seller.update({ where: { id: seller.id }, data: { ...parsed.data, logo: parsed.data.logo || null } });
  revalidatePath("/seller", "layout");
  return { error: "", ok: true };
}

const bankSchema = z.object({
  bankName: z.string().trim().min(2, "Choose your bank").max(60),
  bankAccountName: z.string().trim().min(2, "Enter the account holder's name").max(80),
  bankAccountNo: z.string().trim().regex(/^[0-9]{6,20}$/, "Account numbers use digits only (6 to 20)"),
});

/** Saves where the admin should send this seller's earnings. */
export async function saveBankDetails(_: { error: string; ok?: boolean }, form: FormData) {
  const { seller } = await requireSeller({ approved: false });
  const parsed = bankSchema.safeParse({ ...Object.fromEntries(form), bankAccountNo: String(form.get("bankAccountNo") ?? "").replace(/[\s-]/g, "") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await prisma.seller.update({ where: { id: seller.id }, data: parsed.data });
  revalidatePath("/seller", "layout");
  return { error: "", ok: true };
}
