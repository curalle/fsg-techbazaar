import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { Logo } from "./logo";
import { CartButton } from "./cart-button";
import { AccountMenu } from "./account-menu";
import { CartDrawer } from "./cart-drawer";

export async function Header() {
  const [session, categories] = await Promise.all([
    getSession(),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { name: true, slug: true } }),
  ]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="bg-slate-900 text-xs text-slate-300">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5">
          <p>Free shipping on orders over RM200 · Secure payments by Stripe</p>
          <div className="hidden gap-4 sm:flex">
            <Link href="/track" className="hover:text-white">Track order</Link>
            <Link href="/seller" className="hover:text-white">Sell on TechBazaar</Link>
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Logo />
        <form action="/products" className="relative ml-auto hidden flex-1 md:block md:max-w-xl">
          <label htmlFor="q" className="sr-only">Search products</label>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="q"
            name="q"
            placeholder="Search phones, laptops, headphones…"
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
          />
        </form>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <AccountMenu user={session?.user ?? null} />
          <CartButton />
        </div>
      </div>
      <form action="/products" className="px-4 pb-3 md:hidden">
        <input
          name="q"
          aria-label="Search products"
          placeholder="Search products…"
          className="w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-brand-500"
        />
      </form>
      <nav className="border-t border-slate-100">
        <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 py-2.5 text-sm font-medium text-slate-600">
          <Link href="/products" className="shrink-0 hover:text-brand-600">All products</Link>
          <Link href="/products?deals=1" className="shrink-0 text-accent-600 hover:text-accent-500">Deals</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/products?category=${c.slug}`} className="shrink-0 hover:text-brand-600">
              {c.name}
            </Link>
          ))}
        </div>
      </nav>
      <CartDrawer />
    </header>
  );
}
