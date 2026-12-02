import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { SlidersHorizontal } from "lucide-react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { cardSelect, publicProduct, savedIds } from "@/lib/queries";
import { ProductCard } from "@/components/product-card";
import { BRAND, TAGLINE } from "@/lib/brand";

type SP = Record<string, string | string[] | undefined>;
const PAGE_SIZE = 12;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

const SORTS: Record<string, { label: string; orderBy: Prisma.ProductOrderByWithRelationInput[] }> = {
  popular: { label: "Most popular", orderBy: [{ soldCount: "desc" }] },
  newest: { label: "Newest", orderBy: [{ createdAt: "desc" }] },
  "price-asc": { label: "Price: low to high", orderBy: [{ price: "asc" }] },
  "price-desc": { label: "Price: high to low", orderBy: [{ price: "desc" }] },
  rating: { label: "Top rated", orderBy: [{ rating: "desc" }, { reviewCount: "desc" }] },
};

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const q = one(sp.q);
  const cat = one(sp.category);
  const category = cat ? await prisma.category.findUnique({ where: { slug: cat } }) : null;
  const title = q ? `Search results for "${q}"` : category ? `${category.name}` : "Shop student products";
  return { title, description: category?.description ?? `Browse products made and sold by FSG students on ${BRAND}.`, alternates: { canonical: cat ? `/products?category=${cat}` : "/products" } };
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = one(sp.q)?.trim();
  const category = one(sp.category);
  if (category === "services") redirect("/services");
  const store = one(sp.store);
  const brands = many(sp.brand);
  const min = Number(one(sp.min)) || undefined;
  const max = Number(one(sp.max)) || undefined;
  const rating = Number(one(sp.rating)) || undefined;
  const deals = one(sp.deals) === "1";
  const inStock = one(sp.instock) === "1";
  const sort = SORTS[one(sp.sort) ?? ""] ? one(sp.sort)! : "popular";
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const where: Prisma.ProductWhereInput = {
    ...publicProduct,
    ...(q && {
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(category && { category: { slug: category } }),
    ...(store && { seller: { slug: store, status: "APPROVED" } }),
    ...(brands.length && { brand: { in: brands } }),
    ...((min || max) && { price: { gte: min ? min * 100 : undefined, lte: max ? max * 100 : undefined } }),
    ...(rating && { rating: { gte: rating } }),
    ...(deals && { compareAtPrice: { not: null } }),
    ...(inStock && { stock: { gt: 0 } }),
  };

  const [products, total, categories, brandRows, saved, storeRow] = await Promise.all([
    prisma.product.findMany({ where, orderBy: SORTS[sort].orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: cardSelect }),
    prisma.product.count({ where }),
    prisma.category.findMany({ where: { slug: { not: "services" } }, orderBy: { name: "asc" } }),
    prisma.product.groupBy({ by: ["brand"], where: { ...publicProduct, ...(category && { category: { slug: category } }) }, _count: true, orderBy: { brand: "asc" } }),
    savedIds(),
    store ? prisma.seller.findUnique({ where: { slug: store } }) : null,
  ]);

  const pages = Math.ceil(total / PAGE_SIZE);
  const activeCat = categories.find((c) => c.slug === category);
  const heading = q ? `Results for “${q}”` : storeRow ? storeRow.storeName : activeCat?.name ?? (deals ? "Today's deals" : "All products");

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) for (const val of many(v)) p.append(k, val);
    for (const [k, v] of Object.entries(patch)) {
      p.delete(k);
      if (v) p.set(k, v);
    }
    return `/products?${p.toString()}`;
  };

  const filters = (
    <form className="space-y-6" action="/products">
      {q && <input type="hidden" name="q" value={q} />}
      {store && <input type="hidden" name="store" value={store} />}
      <input type="hidden" name="sort" value={sort} />
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Category</legend>
        <div className="space-y-1.5 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="category" value="" defaultChecked={!category} className="accent-brand-600" /> All
          </label>
          {categories.map((c) => (
            <label key={c.id} className="flex items-center gap-2">
              <input type="radio" name="category" value={c.slug} defaultChecked={c.slug === category} className="accent-brand-600" /> {c.name}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Price (RM)</legend>
        <div className="flex items-center gap-2">
          <input name="min" type="number" min={0} placeholder="Min" defaultValue={min} className="input py-2" aria-label="Minimum price" />
          <span className="text-slate-400">–</span>
          <input name="max" type="number" min={0} placeholder="Max" defaultValue={max} className="input py-2" aria-label="Maximum price" />
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Brand</legend>
        <div className="max-h-56 space-y-1.5 overflow-y-auto text-sm">
          {brandRows.map((b) => (
            <label key={b.brand} className="flex items-center gap-2">
              <input type="checkbox" name="brand" value={b.brand} defaultChecked={brands.includes(b.brand)} className="accent-brand-600" />
              <span className="flex-1">{b.brand}</span>
              <span className="text-xs text-slate-400">{b._count}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Rating</legend>
        <div className="space-y-1.5 text-sm">
          {[4, 3].map((r) => (
            <label key={r} className="flex items-center gap-2">
              <input type="radio" name="rating" value={r} defaultChecked={rating === r} className="accent-brand-600" /> {r}★ & up
            </label>
          ))}
          <label className="flex items-center gap-2">
            <input type="radio" name="rating" value="" defaultChecked={!rating} className="accent-brand-600" /> Any
          </label>
        </div>
      </fieldset>
      <fieldset className="space-y-1.5 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="deals" value="1" defaultChecked={deals} className="accent-brand-600" /> On sale
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="instock" value="1" defaultChecked={inStock} className="accent-brand-600" /> In stock only
        </label>
      </fieldset>
      <div className="flex gap-2">
        <button className="btn-primary flex-1">Apply</button>
        <Link href="/products" className="btn-secondary">Reset</Link>
      </div>
    </form>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-4 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-600">Home</Link> / <span className="text-slate-800">{heading}</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{heading}</h1>
          <p className="mt-1 text-sm text-slate-500">{total} products</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(SORTS).map(([key, s]) => (
            <Link
              key={key}
              href={qs({ sort: key, page: undefined })}
              className={`chip ${sort === key ? "chip-active" : ""}`}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <details className="card p-4 lg:hidden">
            <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </summary>
            <div className="mt-4">{filters}</div>
          </details>
          <div className="card sticky top-36 hidden p-5 lg:block">{filters}</div>
        </aside>
        <div>
          {products.length === 0 ? (
            <div className="card grid place-items-center p-16 text-center">
              <p className="text-lg font-semibold">No products match your filters</p>
              <p className="mt-1 text-sm text-slate-500">Try removing a filter or searching for something else.</p>
              <Link href="/products" className="btn-primary mt-6">Clear filters</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {products.map((p) => (
                <ProductCard key={p.id} p={p} saved={saved.has(p.id)} />
              ))}
            </div>
          )}
          {pages > 1 && (
            <nav className="mt-10 flex justify-center gap-2" aria-label="Pagination">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={qs({ page: String(n) })}
                  aria-current={n === page ? "page" : undefined}
                  className={`grid h-10 w-10 place-items-center rounded-full text-sm font-medium ${n === page ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-200 hover:ring-brand-300"}`}
                >
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
