import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BadgeCheck, MapPin, ShieldCheck, Store, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { cardSelect, publicProduct, savedIds } from "@/lib/queries";
import { formatDate, formatMoney, publicName } from "@/lib/format";
import { Stars } from "@/components/stars";
import { Gallery } from "@/components/gallery";
import { BuyBox } from "@/components/buy-box";
import { ProductCard } from "@/components/product-card";
import { ReviewForm } from "@/components/review-form";
import { WishlistButton } from "@/components/wishlist-button";
import { Countdown } from "@/components/countdown";
import { ShareButton } from "@/components/share-button";

type Params = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  return prisma.product.findFirst({
    where: { slug, ...publicProduct },
    include: {
      category: true,
      variants: { orderBy: { price: "asc" } },
      seller: { include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } } },
      reviews: { orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true } } } },
    },
  });
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return { title: "Product not found" };
  const description = p.description.slice(0, 155);
  return {
    title: p.title,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.title, description, images: p.images.slice(0, 1), type: "website" },
  };
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) {
    const service = await prisma.product.findFirst({ where: { slug, type: "SERVICE" }, select: { slug: true } });
    if (service) permanentRedirect(`/services/${service.slug}`);
    notFound();
  }

  const [session, related, saved] = await Promise.all([
    getSession(),
    prisma.product.findMany({ where: { ...publicProduct, categoryId: p.categoryId, NOT: { id: p.id } }, take: 4, orderBy: { soldCount: "desc" }, select: cardSelect }),
    savedIds(),
  ]);
  const purchasedBy = new Set(
    (
      await prisma.orderItem.findMany({
        where: { productId: p.id, order: { status: "PAID", userId: { in: p.reviews.map((r) => r.userId) } } },
        select: { order: { select: { userId: true } } },
      })
    ).map((o) => o.order.userId),
  );
  const affiliate = session?.user ? await prisma.affiliate.findUnique({ where: { userId: session.user.id } }) : null;
  const myReview = session?.user ? p.reviews.find((r) => r.userId === session.user.id) : undefined;
  const specs = Object.entries((p.specs ?? {}) as Record<string, string>);
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: p.reviews.filter((r) => r.rating === n).length }));
  const dealActive = p.dealEndsAt && p.dealEndsAt > new Date();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    image: p.images,
    description: p.description,
    brand: { "@type": "Brand", name: p.brand },
    aggregateRating: p.reviewCount ? { "@type": "AggregateRating", ratingValue: p.rating.toFixed(1), reviewCount: p.reviewCount } : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "MYR",
      price: (p.price / 100).toFixed(2),
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: p.seller.storeName },
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="mb-6 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-600">Home</Link> /{" "}
        <Link href={`/products?category=${p.category.slug}`} className="hover:text-brand-600">{p.category.name}</Link> /{" "}
        <span className="text-slate-800">{p.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <Gallery images={p.images} title={p.title} />
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">{p.brand}</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight">{p.title}</h1>
            </div>
            <WishlistButton productId={p.id} initial={saved.has(p.id)} className="ring-1 ring-slate-200" />
          </div>
          <div className="mt-3 flex items-center gap-3 text-sm">
            <Stars rating={p.rating} size={16} />
            <a href="#reviews" className="text-slate-500 hover:text-brand-600">{p.reviewCount} reviews</a>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500">{p.soldCount} sold</span>
          </div>

          {dealActive && (
            <div className="mt-5 flex items-center justify-between rounded-xl bg-gradient-to-r from-accent-600 to-rose-500 px-4 py-3 text-white">
              <span className="text-sm font-semibold">Flash deal ends in</span>
              <Countdown endsAt={p.dealEndsAt!.toISOString()} compact />
            </div>
          )}

          <BuyBox
            product={{ id: p.id, title: p.title, slug: p.slug, image: p.images[0], price: p.price, compareAtPrice: p.compareAtPrice, stock: p.stock }}
            variants={p.variants.map((v) => ({ id: v.id, name: v.name, price: v.price, stock: v.stock }))}
          />

          <ul className="mt-6 grid gap-3 rounded-2xl bg-slate-100/70 p-4 text-sm sm:grid-cols-3">
            <li className="flex items-center gap-2"><Truck className="h-4 w-4 shrink-0 text-brand-600" /> {p.shippingFee ? `Postage ${formatMoney(p.shippingFee)}` : "Free postage"}</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-brand-600" /> {p.pickupAvailable ? "Free campus pickup" : "Delivery only"}</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" /> Secure FPX, card or e-wallet payment</li>
          </ul>
          {affiliate?.status === "ACTIVE" && p.affiliateRate > 0 && session?.user.id !== p.seller.userId && (
            <div className="mt-4"><ShareButton code={affiliate.code} path={`/products/${p.slug}`} rate={p.affiliateRate} /></div>
          )}

          <div className="card mt-6 flex items-center gap-4 p-4">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-slate-900 text-lg font-bold text-white">{p.seller.storeName.slice(0, 1)}</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 font-semibold">
                {p.seller.storeName} <BadgeCheck className="h-4 w-4 text-brand-600" aria-label="Verified seller" />
              </p>
              <p className="text-xs text-slate-500">{p.seller._count.products} products · Seller since {formatDate(p.seller.createdAt)}</p>
            </div>
            <Link href={`/products?store=${p.seller.slug}`} className="btn-secondary px-4 py-2">
              <Store className="h-4 w-4" /> Visit store
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="text-xl font-bold">About this product</h2>
          <div className="mt-3 whitespace-pre-line leading-relaxed text-slate-600">{p.description}</div>
        </section>
        {specs.length > 0 && (
          <section>
            <h2 className="text-xl font-bold">Specifications</h2>
            <dl className="card mt-3 divide-y divide-slate-100 text-sm">
              {specs.map(([k, v]) => (
                <div key={k} className="grid grid-cols-2 gap-4 px-4 py-2.5">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-800">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      <section id="reviews" className="mt-14 scroll-mt-40">
        <h2 className="text-xl font-bold">Customer reviews</h2>
        <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="card p-6">
            <p className="text-5xl font-bold">{p.rating.toFixed(1)}</p>
            <Stars rating={p.rating} size={18} />
            <p className="mt-1 text-sm text-slate-500">Based on {p.reviewCount} reviews</p>
            <div className="mt-5 space-y-2">
              {dist.map(({ n, c }) => (
                <div key={n} className="flex items-center gap-2 text-sm">
                  <span className="w-6">{n}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${p.reviews.length ? (c / p.reviews.length) * 100 : 0}%` }} />
                  </div>
                  <span className="w-6 text-right text-slate-500">{c}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 border-t border-slate-100 pt-6">
              {session?.user ? (
                myReview ? (
                  <p className="text-sm text-slate-500">Thanks, you&apos;ve reviewed this product.</p>
                ) : (
                  <ReviewForm productId={p.id} />
                )
              ) : (
                <Link href={`/login?callbackUrl=/products/${p.slug}`} className="btn-secondary w-full">Sign in to write a review</Link>
              )}
            </div>
          </div>
          <ul className="space-y-4 lg:col-span-2">
            {p.reviews.length === 0 && <li className="card p-6 text-slate-500">No reviews yet. Be the first to share your thoughts.</li>}
            {p.reviews.map((r) => (
              <li key={r.id} className="card p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{r.user.name.slice(0, 1)}</span>
                    <div>
                      <p className="text-sm font-semibold">{publicName(r.user.name)}</p>
                      {purchasedBy.has(r.userId) && <p className="text-xs font-medium text-emerald-600">Verified purchase</p>}
                    </div>
                  </div>
                  <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                </div>
                <div className="mt-3"><Stars rating={r.rating} /></div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{r.comment}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-6 text-xl font-bold">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((r) => <ProductCard key={r.id} p={r} saved={saved.has(r.id)} />)}
          </div>
        </section>
      )}
    </div>
  );
}
