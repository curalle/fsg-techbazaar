"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reviewSchema } from "@/lib/validators";

export async function submitReview(_: { error: string }, form: FormData) {
  const session = await getSession();
  if (!session?.user) return { error: "Please sign in first" };
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { productId, rating, comment } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.review.create({ data: { productId, rating, comment, userId: session.user.id } });
      const agg = await tx.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: true });
      const product = await tx.product.update({
        where: { id: productId },
        data: { rating: agg._avg.rating ?? 0, reviewCount: agg._count },
      });
      revalidatePath(`/products/${product.slug}`);
    });
  } catch {
    return { error: "You have already reviewed this product" };
  }
  return { error: "" };
}
