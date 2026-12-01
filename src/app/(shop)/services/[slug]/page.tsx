import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, CalendarClock, Clock, MapPin, Store } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { publicService } from "@/lib/queries";
import { formatDate, formatMoney } from "@/lib/format";
import { hoursSummary, openSlots } from "@/lib/booking";
import { Gallery } from "@/components/gallery";
import { Stars } from "@/components/stars";
import { BookingWidget } from "@/components/booking-widget";
import { ShareButton } from "@/components/share-button";

type Params = { params: Promise<{ slug: string }> };

const load = (slug: string) =>
  prisma.product.findFirst({
    where: { slug, ...publicService },
    include: { availability: true, seller: true, reviews: { orderBy: { createdAt: "desc" }, take: 10, include: { user: { select: { name: true } } } } },
  });

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const s = await load((await params).slug);
  return s ? { title: s.title, description: s.description.slice(0, 155), openGraph: { images: s.images.slice(0, 1) } } : { title: "Service not found" };
}

export default async function ServicePage({ params }: Params) {
  const s = await load((await params).slug);
  if (!s) notFound();
  const [session, days, affiliate] = await Promise.all([
    getSession(),
    openSlots(s.id),
    getSession().then((ss) => (ss?.user ? prisma.affiliate.findUnique({ where: { userId: ss.user.id } }) : null)),
  ]);
  const own = session?.user.id === s.seller.userId;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-6 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-600">Home</Link> / <Link href="/services" className="hover:text-brand-600">Services</Link> / <span className="text-slate-800">{s.title}</span>
      </nav>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <Gallery images={s.images} title={s.title} />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">{s.brand}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{s.title}</h1>
          <div className="mt-2 flex items-center gap-3 text-sm text-slate-500">
            <Stars rating={s.rating} size={16} /> <span>{s.reviewCount} reviews</span>
          </div>
          <p className="mt-4 text-3xl font-bold">{formatMoney(s.price)} <span className="text-base font-normal text-slate-500">per session</span></p>
          <ul className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
            <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-brand-600" /> {s.durationMins} minutes</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand-600" /> {s.location}</li>
            <li className="flex items-start gap-2 sm:col-span-2"><CalendarClock className="mt-0.5 h-4 w-4 text-brand-600" /> {hoursSummary(s.availability).join(" · ")}</li>
          </ul>
          <div className="mt-6">
            {own ? (
              <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600">This is your service. Manage bookings in your <Link href="/seller/bookings" className="font-medium text-brand-600">seller dashboard</Link>.</p>
            ) : (
              <BookingWidget productId={s.id} days={days} signedIn={Boolean(session?.user)} callbackUrl={`/services/${s.slug}`} />
            )}
          </div>
          {affiliate?.status === "ACTIVE" && s.affiliateRate > 0 && (
            <div className="mt-4"><ShareButton code={affiliate.code} path={`/services/${s.slug}`} rate={s.affiliateRate} /></div>
          )}
          <div className="card mt-6 flex items-center gap-4 p-4">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-slate-900 text-lg font-bold text-white">{s.seller.storeName.slice(0, 1)}</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 font-semibold">{s.seller.storeName} <BadgeCheck className="h-4 w-4 text-brand-600" /></p>
              <p className="text-xs text-slate-500">On FSG since {formatDate(s.seller.createdAt)}</p>
            </div>
            <Link href={`/products?store=${s.seller.slug}`} className="btn-secondary px-4 py-2"><Store className="h-4 w-4" /> Store</Link>
          </div>
        </div>
      </div>
      <section className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold">About this service</h2>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600">{s.description}</p>
        </div>
        <div>
          <h2 className="text-xl font-bold">Reviews</h2>
          <ul className="mt-3 space-y-3">
            {s.reviews.length === 0 && <li className="text-sm text-slate-500">No reviews yet.</li>}
            {s.reviews.map((r) => (
              <li key={r.id} className="card p-4">
                <div className="flex items-center justify-between"><p className="text-sm font-semibold">{r.user.name}</p><Stars rating={r.rating} /></div>
                <p className="mt-1 text-sm text-slate-600">{r.comment}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
