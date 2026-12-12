import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, MapPin, Phone } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";
import { formatSlot } from "@/lib/booking";
import { StatusBadge } from "@/components/status-badge";
import { cancelMyBooking } from "@/app/actions/bookings";

export const metadata: Metadata = { title: "My bookings", robots: { index: false } };

export default async function MyBookingsPage() {
  const user = await requireUser(undefined, "/account/bookings");
  const bookings = await prisma.booking.findMany({
    where: { customerId: user.id },
    orderBy: { startsAt: "desc" },
    include: { product: { select: { title: true, slug: true, location: true, images: true } }, seller: { select: { storeName: true, phone: true } } },
  });
  const now = new Date();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">My bookings</h1>
      {bookings.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-slate-500">No bookings yet. <Link href="/services" className="font-medium text-brand-600">Browse services</Link></div>
      ) : (
        <ul className="mt-6 space-y-4">
          {bookings.map((b) => (
            <li key={b.id} className="card flex flex-wrap items-center gap-4 p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.product.images[0]} alt="" className="h-16 w-16 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <Link href={`/services/${b.product.slug}`} className="font-semibold hover:text-brand-600">{b.product.title}</Link>
                <p className="text-sm text-slate-500">{b.seller.storeName}</p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> {formatSlot(b.startsAt)}</span>
                  {b.product.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {b.product.location}</span>}
                  {b.status === "CONFIRMED" && b.seller.phone && <a href={`tel:${b.seller.phone}`} className="flex items-center gap-1 text-brand-600"><Phone className="h-3.5 w-3.5" /> {b.seller.phone}</a>}
                </div>
              </div>
              <div className="text-right">
                <StatusBadge status={b.status === "CONFIRMED" ? "ACTIVE" : b.status === "DECLINED" ? "REJECTED" : b.status === "COMPLETED" ? "DELIVERED" : b.status} label={b.status.charAt(0) + b.status.slice(1).toLowerCase()} />
                <p className="mt-1 text-sm font-semibold">{formatMoney(b.price)}</p>
                {["PENDING", "CONFIRMED"].includes(b.status) && b.startsAt > now && (
                  <form action={cancelMyBooking} className="mt-1"><input type="hidden" name="id" value={b.id} /><button className="text-xs text-rose-600 hover:underline">Cancel</button></form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
