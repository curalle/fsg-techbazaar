import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cardSelect } from "@/lib/queries";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const user = await requireUser(undefined, "/wishlist");
  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id, product: { status: "ACTIVE" } },
    orderBy: { createdAt: "desc" },
    include: { product: { select: cardSelect } },
  });
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Wishlist</h1>
      <p className="mt-1 text-slate-500">{items.length} saved item(s)</p>
      {items.length === 0 ? (
        <div className="card mt-6 grid place-items-center p-16 text-center">
          <Heart className="h-12 w-12 text-slate-300" />
          <p className="mt-3 text-slate-500">Tap the heart on any product to save it for later.</p>
          <Link href="/products" className="btn-primary mt-6">Browse products</Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {items.map((i) => <ProductCard key={i.productId} p={i.product} saved />)}
        </div>
      )}
    </div>
  );
}
