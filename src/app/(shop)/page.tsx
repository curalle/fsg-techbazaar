import Link from "next/link";
import { ArrowRight, BadgeCheck, Bike, CalendarClock, GraduationCap, Lock, MapPin, Megaphone, ShieldCheck, ShoppingBag, Store, Ticket, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cardSelect, publicProduct, savedIds } from "@/lib/queries";
import { publicRiderWhere, publicServiceWhere } from "@/lib/passes";
import { discountPercent, formatMoney } from "@/lib/format";
import { ProductCard } from "@/components/product-card";
import { ServiceCard } from "@/components/service-card";
import { PostCard, postCardSelect } from "@/components/post-card";
import { RiderAvatar } from "@/components/rider-card";
import { Countdown } from "@/components/countdown";
import { CategoryIcon } from "@/components/category-icon";
import { NewsletterForm } from "@/components/newsletter-form";
import { getSession } from "@/lib/auth";
import { BRAND, TAGLINE } from "@/lib/brand";

const QUICK = [
  { href: "/products", icon: ShoppingBag, title: "Shop", text: "Products by students", tone: "from-sky-400 to-brand-600" },
  { href: "/services", icon: CalendarClock, title: "Book a service", text: "Tutors, repairs, photos", tone: "from-violet-400 to-fuchsia-600" },
  { href: "/siswarunner", icon: Bike, title: "SiswaRunner", text: "Riders on campus", tone: "from-emerald-400 to-teal-600" },
  { href: "/siswapreneur", icon: Users, title: "Siswapreneur", text: "Share & earn", tone: "from-amber-300 to-accent-600" },
];

export default async function HomePage() {
  const now = new Date();
  const user = (await getSession())?.user;
  const member = Boolean(user); // signed in: services and riders
  const uitm = Boolean(user?.member); // verified UiTM: Siswapreneur, rider sign-up, board
  const [publicService, publicRider] = await Promise.all([publicServiceWhere(now), publicRiderWhere(now)]);
  const [categories, deals, trending, newest, services, riders, posts, faculties, sellers, saved, counts] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: { where: { status: "ACTIVE", seller: { status: "APPROVED" } } } } } },
    }),
    prisma.product.findMany({ where: { ...publicProduct, dealEndsAt: { gt: now } }, orderBy: { dealEndsAt: "asc" }, take: 4, select: cardSelect }),
    prisma.product.findMany({ where: publicProduct, orderBy: [{ soldCount: "desc" }, { rating: "desc" }], take: 8, select: cardSelect }),
    prisma.product.findMany({ where: publicProduct, orderBy: { createdAt: "desc" }, take: 4, select: cardSelect }),
    prisma.product.findMany({
      where: publicService, orderBy: [{ featured: "desc" }, { rating: "desc" }], take: 4,
      select: { id: true, slug: true, title: true, brand: true, price: true, images: true, rating: true, reviewCount: true, durationMins: true, location: true },
    }),
    member ? prisma.rider.findMany({ where: publicRider, orderBy: [{ available: "desc" }, { createdAt: "asc" }], take: 3 }) : [],
    uitm ? prisma.post.findMany({ where: { hidden: false }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 4, select: postCardSelect }) : [],
    prisma.faculty.findMany({ orderBy: { shortName: "asc" }, select: { slug: true, shortName: true, name: true } }),
    prisma.seller.findMany({
      where: { status: "APPROVED" },
      take: 4,
      include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
      orderBy: { products: { _count: "desc" } },
    }),
    savedIds(),
    Promise.all([
      prisma.product.count({ where: publicProduct }),
      prisma.product.count({ where: publicService }),
      prisma.seller.count({ where: { status: "APPROVED" } }),
      prisma.rider.count({ where: publicRider }),
    ]),
  ]);
  const [productCount, serviceCount, sellerCount, riderCount] = counts;
  // Latest announcement this visitor may see (campus-only and seller notices need the right account).
  const audiences: ("ALL" | "MEMBERS" | "SELLERS")[] = ["ALL", ...(uitm ? (["MEMBERS"] as const) : []), ...(user?.role === "SELLER" || user?.role === "ADMIN" ? (["SELLERS"] as const) : [])];
  const announcement = await prisma.announcement.findFirst({
    where: { showOnSite: true, audience: { in: audiences }, createdAt: { gt: new Date(now.getTime() - 30 * 86400e3) } },
    orderBy: { createdAt: "desc" },
  });
  const dealEnds = deals[0]?.dealEndsAt?.toISOString();

  return (
    <>
      {announcement && (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm text-amber-950">
            <Megaphone className="h-4 w-4 shrink-0 text-amber-600" />
            <p className="min-w-0 flex-1"><b>{announcement.title}</b> <span className="text-amber-900/80">{announcement.body.length > 160 ? `${announcement.body.slice(0, 160)}…` : announcement.body}</span></p>
            {announcement.link && <Link href={announcement.link} className="font-semibold text-amber-700 hover:underline">Find out more →</Link>}
          </div>
        </div>
      )}
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-brand-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <span className="badge bg-white/10 text-brand-100 ring-1 ring-white/20">
              <GraduationCap className="mr-1 h-3.5 w-3.5" /> {BRAND} · {TAGLINE}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Buy, sell and book
              <br />
              <span className="bg-gradient-to-r from-sky-300 to-amber-200 bg-clip-text text-transparent">from fellow students.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-brand-100">
              Innovative products and services made by FSG students: tech, skincare, food, household and more. Pay securely, pick up on campus or get it posted.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn bg-white px-6 py-3 text-brand-800 hover:bg-brand-50">
                Start shopping <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/seller/register" className="btn px-6 py-3 text-white ring-1 ring-white/30 hover:bg-white/10">
                Sell your product
              </Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-4 gap-4 text-sm">
              {[[productCount, "Products"], [serviceCount, "Services"], [sellerCount, "Student sellers"], [riderCount, "Riders"]].map(([v, l]) => (
                <div key={l}>
                  <dt className="text-2xl font-bold">{Number(v).toLocaleString()}</dt>
                  <dd className="text-brand-200">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {QUICK.map((q) => (
              <Link key={q.href} href={q.href === "/products" || (member && (uitm || q.href !== "/siswapreneur")) ? q.href : member ? "/members-only" : `/register?callbackUrl=${q.href}`} className="group relative rounded-3xl bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur transition duration-200 hover:-translate-y-1 hover:bg-white/15 hover:ring-white/30 active:scale-[.98]">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${q.tone} shadow-lg transition group-hover:scale-110`}>
                  <q.icon className="h-6 w-6" />
                </span>
                {((!member && q.href !== "/products") || (member && !uitm && q.href === "/siswapreneur")) && (
                  <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium"><Lock className="h-3 w-3" /> {member ? "UiTM only" : "Sign in"}</span>
                )}
                <p className="mt-4 font-semibold">{q.title}</p>
                <p className="text-sm text-brand-200">{q.text}</p>
                <ArrowRight className="mt-3 h-4 w-4 text-brand-200 transition group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trust badges */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-6 md:grid-cols-4">
          {[
            [ShieldCheck, "Secure payments", "FPX, cards and e-wallets"],
            [BadgeCheck, "Approved listings", "Every item reviewed by admin"],
            [MapPin, "Campus pickup", "Free meet-up on campus"],
            [Ticket, "Student vouchers", "Cash and postage discounts"],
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
        <SectionHead title="Browse by category" subtitle="Innovative products and services from FSG" href="/products" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={c.slug === "services" ? (member ? "/services" : "/register?callbackUrl=/services") : `/products?category=${c.slug}`}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-center transition duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-card active:scale-[.97]"
            >
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600 transition group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white">
                <CategoryIcon name={c.icon} className="h-6 w-6" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-slate-800">{c.name}</span>
                <span className="text-xs text-slate-400">{c._count.products} {c.slug === "services" ? "services" : "items"}</span>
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
                <p className="text-sm font-semibold uppercase tracking-widest text-orange-100">Student deals</p>
                <h2 className="mt-1 text-3xl font-bold">Ends soon. Don&apos;t miss out.</h2>
              </div>
              <Countdown endsAt={dealEnds} />
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {deals.map((p) => (
                <Link key={p.id} href={`/products/${p.slug}`} className="group rounded-2xl bg-white p-3 text-slate-900 transition duration-200 hover:-translate-y-1 hover:shadow-xl">
                  <div className="relative overflow-hidden rounded-xl bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.images[0]} alt={p.title} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" />
                    <span className="absolute left-2 top-2 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                      -{discountPercent(p.price, p.compareAtPrice)}%
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-1 text-sm font-medium">{p.title}</p>
                  <p className="flex items-baseline gap-2">
                    <span className="font-bold text-rose-600">{formatMoney(p.price)}</span>
                    {p.compareAtPrice && <span className="text-xs text-slate-400 line-through">{formatMoney(p.compareAtPrice)}</span>}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">{p.stock} left in stock</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trending */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHead title="Trending on campus" subtitle="What students are buying this week" href="/products?sort=popular" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {trending.map((p) => (
            <ProductCard key={p.id} p={p} saved={saved.has(p.id)} />
          ))}
        </div>
      </section>

      {/* Services */}
      {!member && <MembersTeaser />}

      {member && services.length > 0 && (
        <section className="bg-gradient-to-b from-violet-50/70 to-transparent py-14">
          <div className="mx-auto max-w-7xl px-4">
            <SectionHead title="Book a student service" subtitle="Pick a time slot and pay the provider at your appointment" href="/services" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((s) => <ServiceCard key={s.id} s={s} />)}
            </div>
          </div>
        </section>
      )}

      {/* SiswaRunner + Siswapreneur */}
      {member && (
      <section className={`mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-6 ${uitm ? "lg:grid-cols-2" : ""}`}>
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-300"><Bike className="h-4 w-4" /> SiswaRunner</p>
          <h3 className="mt-2 text-2xl font-bold">Need a runner? Message a student rider.</h3>
          <p className="mt-2 max-w-md text-sm text-slate-300">Food runs, parcels and rides around campus. Chat on WhatsApp and agree the price directly.</p>
          <ul className="mt-6 space-y-2">
            {riders.map((r) => (
              <li key={r.id}>
                <Link href="/siswarunner" className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10 transition hover:bg-white/10">
                  <RiderAvatar rider={r} className="h-10 w-10 shrink-0 text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.name}</span>
                    <span className="block truncate text-xs text-slate-400">{r.vehicle} · {r.area}</span>
                  </span>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${r.available ? "bg-emerald-400" : "bg-slate-500"}`} aria-label={r.available ? "Available" : "Busy"} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/siswarunner" className="btn bg-emerald-500 text-white hover:bg-emerald-400">Find a rider <ArrowRight className="h-4 w-4" /></Link>
            {uitm && <Link href="/siswarunner/join" className="btn text-white ring-1 ring-white/20 hover:bg-white/10">Become a rider</Link>}
          </div>
        </div>
        {uitm && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-400 via-accent-500 to-rose-500 p-6 text-white sm:p-8">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-50"><Users className="h-4 w-4" /> Siswapreneur</p>
          <h3 className="mt-2 text-2xl font-bold">Sell without stock. Earn with your own code.</h3>
          <p className="mt-2 max-w-md text-sm text-amber-50">Get a unique code, share student products with friends and earn commission on every paid order.</p>
          <ol className="mt-6 grid grid-cols-3 gap-3 text-center text-sm">
            {["Get your code", "Share links", "Earn commission"].map((t, i) => (
              <li key={t} className="rounded-2xl bg-white/15 p-3 ring-1 ring-white/20">
                <span className="mx-auto grid h-8 w-8 place-items-center rounded-full bg-white font-bold text-accent-600">{i + 1}</span>
                <span className="mt-2 block font-medium">{t}</span>
              </li>
            ))}
          </ol>
          <Link href="/siswapreneur" className="btn mt-6 bg-white text-accent-700 hover:bg-amber-50">Join Siswapreneur <ArrowRight className="h-4 w-4" /></Link>
        </div>
        )}
      </section>
      )}

      {/* Board + faculties */}
      {uitm && (
      <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHead title="Student board" subtitle="Ads, events, lost & found and official notices" href="/board" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {posts.map((p) => <PostCard key={p.id} post={p} />)}
            {posts.length === 0 && <p className="card p-8 text-center text-slate-500">No posts yet. <Link href="/board/new" className="text-brand-600">Write the first one</Link>.</p>}
          </div>
          <div className="card p-6">
            <h3 className="flex items-center gap-2 font-semibold"><GraduationCap className="h-5 w-5 text-brand-600" /> Faculty info</h3>
            <p className="mt-1 text-sm text-slate-500">Programmes, office hours, contacts and notices.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {faculties.map((f) => (
                <Link key={f.slug} href={`/faculties/${f.slug}`} title={f.name} className="chip">{f.shortName}</Link>
              ))}
            </div>
            <Link href="/board/new" className="btn-primary mt-6 w-full"><Megaphone className="h-4 w-4" /> Post on the board</Link>
          </div>
        </div>
      </section>
      )}

      {/* New arrivals */}
      <section className={`mx-auto max-w-7xl px-4 ${uitm ? "" : "pt-14"}`}>
        <SectionHead title="Just listed" href="/products?sort=newest" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {newest.map((p) => (
            <ProductCard key={p.id} p={p} saved={saved.has(p.id)} />
          ))}
        </div>
      </section>

      {/* Top sellers */}
      <section className="mx-auto max-w-7xl px-4 pt-14">
        <SectionHead title="Student stores" subtitle="Run by FSG students" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sellers.map((s) => (
            <Link key={s.id} href={`/products?store=${s.slug}`} className="card card-hover flex items-center gap-4 p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-900 text-lg font-bold text-white">
                {s.storeName.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate font-semibold">
                  {s.storeName} <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" />
                </p>
                <p className="text-xs text-slate-500">{s._count.products} listings</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Sell CTA + newsletter */}
      <section className="mx-auto mt-14 grid max-w-7xl grid-cols-1 gap-4 px-4 lg:grid-cols-5">
        <div className="card flex flex-col justify-center p-8 lg:col-span-2">
          <Store className="h-8 w-8 text-brand-600" />
          <h3 className="mt-4 text-2xl font-bold">Got a product or skill? Sell it here.</h3>
          <p className="mt-2 text-sm text-slate-500">
            Open your student store in minutes, set your own postage, offer campus pickup or take appointments. Small commission, no monthly fee.
          </p>
          <Link href="/seller/register" className="btn-primary mt-6 self-start">Start selling</Link>
        </div>
        <div className="flex flex-col justify-center rounded-3xl bg-gradient-to-br from-brand-700 to-brand-950 p-8 text-white lg:col-span-3">
          <h3 className="text-2xl font-bold">Get student deals and vouchers first</h3>
          <p className="mb-6 mt-2 text-brand-100">New listings, flash deals and voucher codes. No spam.</p>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}

const PERKS = [
  { icon: CalendarClock, title: "Book student services", text: "Tutors, repairs, photographers and more, by appointment." },
  { icon: Bike, title: "SiswaRunner riders", text: "Message a student rider for food, parcels and rides." },
  { icon: Users, title: "Siswapreneur", text: "UiTM students and staff: earn from every friend's order." },
  { icon: Megaphone, title: "Student board", text: "UiTM only: ads, events, lost & found and notices." },
];

/** Shown to visitors instead of the members-only sections. */
function MembersTeaser() {
  return (
    <section className="mx-auto max-w-7xl px-4">
      <div className="overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-amber-50 p-6 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-md">
            <p className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white"><Lock className="h-3.5 w-3.5" /> Sign in to unlock</p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight">Unlock the campus side of FSG</h2>
            <p className="mt-2 text-slate-600">Create a free account to book student services and contact riders. UiTM students and staff who sign up with their university email can also earn as Siswapreneurs, become riders and join the student board.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/register" className="btn-primary">Create a free account</Link>
              <Link href="/login" className="btn-secondary">Sign in</Link>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
            {PERKS.map((p) => (
              <div key={p.title} className="card card-hover flex gap-3 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><p.icon className="h-5 w-5" /></span>
                <span>
                  <span className="block font-semibold">{p.title}</span>
                  <span className="block text-sm text-slate-500">{p.text}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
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
