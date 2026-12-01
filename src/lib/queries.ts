import { prisma } from "./prisma";
import { getSession } from "./auth";

export const cardSelect = {
  id: true,
  title: true,
  slug: true,
  brand: true,
  price: true,
  compareAtPrice: true,
  images: true,
  rating: true,
  reviewCount: true,
  stock: true,
  dealEndsAt: true,
  seller: { select: { storeName: true } },
  _count: { select: { variants: true } },
} as const;

export const publicProduct = { status: "ACTIVE", type: "PRODUCT", seller: { status: "APPROVED" } } as const;
export const publicService = { status: "ACTIVE", type: "SERVICE", seller: { status: "APPROVED" } } as const;

/** Product ids the signed-in user has saved, so cards can render the filled heart. */
export async function savedIds(): Promise<Set<string>> {
  const session = await getSession();
  if (!session?.user) return new Set();
  const rows = await prisma.wishlistItem.findMany({ where: { userId: session.user.id }, select: { productId: true } });
  return new Set(rows.map((r) => r.productId));
}
