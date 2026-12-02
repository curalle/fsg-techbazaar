import Link from "next/link";
import { Bike, CalendarClock, GraduationCap, Lock, Megaphone, Search, ShoppingBag, Tag, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { Logo } from "./logo";
import { CartButton } from "./cart-button";
import { AccountMenu } from "./account-menu";
import { CartDrawer } from "./cart-drawer";
import { BRAND, TAGLINE } from "@/lib/brand";

const MAIN = [
  { href: "/products", label: "Shop", icon: ShoppingBag },
  { href: "/products?deals=1", label: "Deals", icon: Tag, className: "text-accent-600 hover:text-accent-700" },
  { href: "/faculties", label: "Faculties", icon: GraduationCap },
];
// Services and riders: any signed-in account. Siswapreneur and the board: verified UiTM members only.
const SIGNED_IN = [
  { href: "/services", label: "Services", icon: CalendarClock },
  { href: "/siswarunner", label: "SiswaRunner", icon: Bike },
];
const UITM = [
  { href: "/siswapreneur", label: "Siswapreneur", icon: Users },
  { href: "/board", label: "Board", icon: Megaphone },
];

export async function Header() {
  const [session, categories] = await Promise.all([
    getSession(),
    prisma.category.findMany({ where: { slug: { not: "services" } }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
  ]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="bg-slate-900 text-xs text-slate-300">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5">
          <p className="truncate"><b className="font-semibold">{TAGLINE}</b> · Free campus pickup · Secure payments by Stripe</p>
          <div className="hidden gap-4 sm:flex">
            <Link href="/track" className="transition hover:text-white">Track order</Link>
            <Link href="/faculties" className="transition hover:text-white">Faculties</Link>
            <Link href="/seller" className="transition hover:text-white">Sell on FSG</Link>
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
            placeholder="Search skincare, food, gadgets, books…"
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
      <nav className="border-t border-slate-100" aria-label="Main">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-2 py-1.5 text-sm font-medium text-slate-600 sm:px-4">
          {MAIN.map((m) => (
            <Link key={m.href} href={m.href} className={`nav-link ${m.className ?? ""}`}>
              <m.icon className="h-4 w-4" /> {m.label}
            </Link>
          ))}
          {session?.user ? (
            [...SIGNED_IN, ...(session.user.member ? UITM : [])].map((m) => (
              <Link key={m.href} href={m.href} className="nav-link text-brand-700 hover:bg-brand-50">
                <m.icon className="h-4 w-4" /> {m.label}
              </Link>
            ))
          ) : (
            <Link href="/register" className="nav-link ml-1 bg-brand-50 text-brand-700 ring-1 ring-brand-100 hover:bg-brand-100">
              <Lock className="h-4 w-4" /> Sign up for services
            </Link>
          )}
          <span className="mx-2 h-5 w-px shrink-0 bg-slate-200" aria-hidden />
          {categories.map((c) => (
            <Link key={c.slug} href={`/products?category=${c.slug}`} className="nav-link text-slate-500">
              {c.name}
            </Link>
          ))}
        </div>
      </nav>
      <CartDrawer />
    </header>
  );
}
