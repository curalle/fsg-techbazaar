import Link from "next/link";
import { ArrowRight, BadgeCheck, Headset, RotateCcw, ShieldCheck, Truck, Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cardSelect, publicProduct, savedIds } from "@/lib/queries";
import { discountPercent, formatMoney } from "@/lib/format";
import { ProductCard } from "@/components/product-card";
import { Countdown } from "@/components/countdown";
import { CategoryIcon } from "@/components/category-icon";
import { NewsletterForm } from "@/components/newsletter-form";

export default async function HomePage() {
  const now = new Date();
  const [hero, categories, deals, trending, newest, sellers, saved, stats] = await Promise.all([
    prisma.product.findFirst({ where: { ...publicProduct, featured: true }, orderBy: { soldCount: "desc" }, select: cardSelect }),
    prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: { where: publicProduct } } } } }),
    prisma.product.findMany({ where: { ...publicProduct, dealEndsAt: { gt: now } }, orderBy: { dealEndsAt: "asc" }, take: 4, select: cardSelect }),
    prisma.product.findMany({ where: publicProduct, orderBy: [{ soldCount: "desc" }, { rating: "desc" }], take: 8, select: cardSelect }),
    prisma.product.findMany({ where: publicProduct, orderBy: { createdAt: "desc" }, take: 4, select: cardSelect }),
    prisma.seller.findMany({
      where: { status: "APPROVED" },
      take: 4,
      include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
      orderBy: { products: { _count: "desc" } },
    }),
    savedIds(),
    Promise.all([
      prisma.product.count({ where: publicProduct }),
      prisma.seller.count({ where: { status: "APPROVED" } }),
      prisma.product.aggregate({ where: { ...publicProduct, reviewCount: { gt: 0 } }, _avg: { rating: true } }),
    ]),
  ]);
  const [productCount, sellerCount, avg] = stats;

  const dealEnds = deals[0]?.dealEndsAt?.toISOString();

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-brand-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <span className="badge bg-white/10 text-brand-100 ring-1 ring-white/20">
              <Zap className="mr-1 h-3.5 w-3.5" /> Year-end Tech Sale · up to 40% off
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              The latest tech,
              <br />
              <span className="bg-gradient-to-r from-sky-300 to-amber-200 bg-clip-text text-transparent">from sellers you can trust.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-brand-100">
              Phones, laptops, audio and gaming gear from verified Malaysian sellers, with secure checkout and buyer protection on every order.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn bg-white px-6 py-3 text-brand-800 hover:bg-brand-50">
                Shop now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/seller/register" className="btn px-6 py-3 text-white ring-1 ring-white/30 hover:bg-white/10">
                Become a seller
              </Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 text-sm">
              {[[productCount.toLocaleString(), "Products"], [String(sellerCount), "Verified sellers"], [`${(avg._avg.rating ?? 0).toFixed(1)}★`, "Avg. rating"]].map(([v, l]) => (
                <div key={l}>
                  <dt className="text-2xl font-bold">{v}</dt>
                  <dd className="text-brand-200">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          {hero && (
            <Link href={`/products/${hero.slug}`} className="group relative mx-auto w-full max-w-md">
              <div className="overflow-hidden rounded-3xl bg-white/5 p-3 ring-1 ring-white/15 backdrop-blur">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={hero.images[0]} alt={hero.title} className="aspect-square w-full rounded-2xl object-cover transition duration-700 group-hover:scale-[1.02]" />
              </div>
              <div className="absolute -bottom-5 -left-4 rounded-2xl bg-white p-4 text-slate-900 shadow-2xl sm:-left-8">
                <p className="text-xs font-medium text-slate-500">Featured</p>
                <p className="max-w-[14rem] truncate font-semibold">{hero.title}</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="text-lg font-bold text-brand-700">{formatMoney(hero.price)}</span>
                  {hero.compareAtPrice && <span className="text-xs text-slate-400 line-through">{formatMoney(hero.compareAtPrice)}</span>}
                </p>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Trust badges */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-6 md:grid-cols-4">
          {[
            [ShieldCheck, "Secure payments", "Stripe-protected checkout"],
            [BadgeCheck, "Verified sellers", "Every store is reviewed"],
            [Truck, "Fast delivery", "Free over RM200"],
            [RotateCcw, "Easy returns", "7-day return window"],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof ShieldCheck;
            return (
              <div key={t as string} className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <I className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t as string}</p>
                  <p className="text-xs text-slate-500">{d as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHead title="Shop by category" href="/products" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.slug}`}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-center transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card"
            >
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600 transition group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white">
                <CategoryIcon name={c.icon} className="h-6 w-6" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-slate-800">{c.name}</span>
                <span className="text-xs text-slate-400">{c._count.products} items</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Deals */}
      {deals.length > 0 && dealEnds && (
        <section className="mx-auto max-w-7xl px-4">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-accent-600 to-rose-500 p-6 text-white sm:p-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-orange-100">Flash deals</p>
                <h2 className="mt-1 text-3xl font-bold">Ends soon. Don&apos;t miss out.</h2>
              </div>
              <Countdown endsAt={dealEnds} />
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {deals.map((p) => (
                <Link key={p.id} href={`/products/${p.slug}`} className="group rounded-2xl bg-white p-3 text-slate-900 transition hover:shadow-xl">
                  <div className="relative overflow-hidden rounded-xl bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.images[0]} alt={p.title} className="aspect-square w-full object-cover transition group-hover:scale-105" />
                    <span className="absolute left-2 top-2 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                      -{discountPercent(p.price, p.compareAtPrice)}%
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-1 text-sm font-medium">{p.title}</p>
                  <p className="flex items-baseline gap-2">
                    <span className="font-bold text-rose-600">{formatMoney(p.price)}</span>
                    {p.compareAtPrice && <span className="text-xs text-slate-400 line-through">{formatMoney(p.compareAtPrice)}</span>}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-accent-500 to-rose-500" style={{ width: `${Math.min(95, 30 + (p.reviewCount % 60))}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{p.stock} left in stock</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trending */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHead title="Trending now" subtitle="Best sellers this week" href="/products?sort=popular" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {trending.map((p) => (
            <ProductCard key={p.id} p={p} saved={saved.has(p.id)} />
          ))}
        </div>
      </section>

      {/* Promo split */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 md:grid-cols-2">
        <Link href="/products?category=laptops" className="group relative overflow-hidden rounded-3xl bg-slate-900 p-8 text-white">
          <p className="text-sm font-semibold text-sky-300">Work & study</p>
          <h3 className="mt-2 text-2xl font-bold">Laptops built for everything</h3>
          <p className="mt-2 max-w-xs text-sm text-slate-300">Ultrabooks, creator machines and gaming rigs with official warranty.</p>
          <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold">Explore laptops <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          <CategoryIcon name="laptop" className="absolute -bottom-6 -right-6 h-40 w-40 text-white/5" />
        </Link>
        <Link href="/products?category=audio" className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-500 p-8 text-white">
          <p className="text-sm font-semibold text-violet-100">Sound on</p>
          <h3 className="mt-2 text-2xl font-bold">Premium audio, lower prices</h3>
          <p className="mt-2 max-w-xs text-sm text-violet-100">Noise-cancelling headphones, earbuds and speakers from top brands.</p>
          <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold">Shop audio <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          <CategoryIcon name="headphones" className="absolute -bottom-6 -right-6 h-40 w-40 text-white/10" />
        </Link>
      </section>

      {/* New arrivals */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHead title="New arrivals" href="/products?sort=newest" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {newest.map((p) => (
            <ProductCard key={p.id} p={p} saved={saved.has(p.id)} />
          ))}
        </div>
      </section>

      {/* Top sellers */}
      <section className="mx-auto max-w-7xl px-4">
        <SectionHead title="Top stores" subtitle="Verified sellers with great ratings" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sellers.map((s) => (
            <Link key={s.id} href={`/products?store=${s.slug}`} className="card flex items-center gap-4 p-5 transition hover:shadow-card">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-900 text-lg font-bold text-white">
                {s.storeName.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate font-semibold">
                  {s.storeName} <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" />
                </p>
                <p className="text-xs text-slate-500">{s._count.products} products</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Sell CTA + newsletter */}
      <section className="mx-auto mt-14 grid max-w-7xl grid-cols-1 gap-4 px-4 lg:grid-cols-5">
        <div className="card flex flex-col justify-center p-8 lg:col-span-2">
          <Headset className="h-8 w-8 text-brand-600" />
          <h3 className="mt-4 text-2xl font-bold">Sell to thousands of tech shoppers</h3>
          <p className="mt-2 text-sm text-slate-500">
            Open your store in minutes. Get paid automatically through Stripe after every order, with a simple commission and no monthly fee.
          </p>
          <Link href="/seller/register" className="btn-primary mt-6 self-start">Start selling</Link>
        </div>
        <div className="flex flex-col justify-center rounded-3xl bg-gradient-to-br from-brand-700 to-brand-950 p-8 text-white lg:col-span-3">
          <h3 className="text-2xl font-bold">Get deals before everyone else</h3>
          <p className="mb-6 mt-2 text-brand-100">Weekly drops, flash sale alerts and members-only vouchers. No spam.</p>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}

function SectionHead({ title, subtitle, href }: { title: string; subtitle?: string; href?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
