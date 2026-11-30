import Link from "next/link";
import { discountPercent, formatMoney } from "@/lib/format";
import { Stars } from "./stars";
import { QuickAdd } from "./quick-add";
import { WishlistButton } from "./wishlist-button";

export type CardProduct = {
  id: string;
  title: string;
  slug: string;
  brand: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  rating: number;
  reviewCount: number;
  stock: number;
  seller?: { storeName: string } | null;
  _count?: { variants: number };
};

export function ProductCard({ p, saved = false }: { p: CardProduct; saved?: boolean }) {
  const off = discountPercent(p.price, p.compareAtPrice);
  const hasVariants = (p._count?.variants ?? 0) > 0;
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:shadow-card">
      <Link href={`/products/${p.slug}`} className="relative block aspect-square overflow-hidden bg-slate-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={p.images[0]}
          alt={p.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        {off > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-accent-500 px-2 py-0.5 text-xs font-semibold text-white">
            -{off}%
          </span>
        )}
        {p.stock === 0 && (
          <span className="absolute inset-x-0 bottom-0 bg-slate-900/70 py-1 text-center text-xs font-medium text-white">
            Out of stock
          </span>
        )}
      </Link>
      <div className="absolute right-3 top-3">
        <WishlistButton productId={p.id} initial={saved} />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{p.brand}</p>
        <Link href={`/products/${p.slug}`} className="line-clamp-2 text-sm font-medium text-slate-800 hover:text-brand-600">
          {p.title}
        </Link>
        <Stars rating={p.rating} count={p.reviewCount} />
        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <p className="text-lg font-bold text-slate-900">{formatMoney(p.price)}</p>
            {off > 0 && <p className="text-xs text-slate-400 line-through">{formatMoney(p.compareAtPrice!)}</p>}
          </div>
          {hasVariants ? (
            <Link
              href={`/products/${p.slug}`}
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-brand-500 hover:text-brand-600"
            >
              Options
            </Link>
          ) : (
            <QuickAdd
              line={{ productId: p.id, title: p.title, slug: p.slug, image: p.images[0], price: p.price, maxStock: p.stock }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
