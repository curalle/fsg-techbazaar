import Link from "next/link";
import type { BookingStatus } from "@prisma/client";
import { MessageCircle, Phone } from "lucide-react";
import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";
import { formatSlot } from "@/lib/booking";
import { StatusBadge } from "@/components/status-badge";
import { updateBooking } from "@/app/actions/bookings";

const TABS: { key: BookingStatus | "UPCOMING" | "ALL"; label: string }[] = [
  { key: "PENDING", label: "Requests" },
  { key: "UPCOMING", label: "Upcoming" },
  { key: "COMPLETED", label: "Completed" },
  { key: "ALL", label: "All" },
];

const wa = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "60")}`;

export default async function SellerBookings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { seller } = await requireSeller();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "PENDING";
  const now = new Date();
  const where =
    tab === "ALL" ? {} : tab === "UPCOMING" ? { status: "CONFIRMED" as const, startsAt: { gte: now } } : { status: tab as BookingStatus };
  const [bookings, pendingCount] = await Promise.all([
    prisma.booking.findMany({
      where: { sellerId: seller.id, ...where },
      orderBy: { startsAt: tab === "COMPLETED" || tab === "ALL" ? "desc" : "asc" },
      include: { product: { select: { title: true } }, customer: { select: { name: true, email: true } } },
      take: 100,
    }),
    prisma.booking.count({ where: { sellerId: seller.id, status: "PENDING" } }),
  ]);

  const Act = ({ id, action, label, primary }: { id: string; action: string; label: string; primary?: boolean }) => (
    <form action={updateBooking}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="action" value={action} />
      <button className={primary ? "btn-primary px-3 py-1.5 text-xs" : "btn-secondary px-3 py-1.5 text-xs"}>{label}</button>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link key={t.key} href={`/seller/bookings?tab=${t.key}`} className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${tab === t.key ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300"}`}>
              {t.label}{t.key === "PENDING" && pendingCount > 0 && <span className="ml-1.5 rounded-full bg-accent-500 px-1.5 text-[11px] text-white">{pendingCount}</span>}
            </Link>
          ))}
        </div>
        <Link href="/seller/products/new?type=service" className="btn-secondary">Add a service</Link>
      </div>
      <ul className="space-y-3">
        {bookings.length === 0 && <li className="card p-12 text-center text-slate-500">No bookings here.</li>}
        {bookings.map((b) => (
          <li key={b.id} className="card flex flex-wrap items-center gap-4 p-5">
            <div className="w-36 shrink-0">
              <p className="text-sm font-semibold">{formatSlot(b.startsAt)}</p>
              <StatusBadge status={b.status === "CONFIRMED" ? "ACTIVE" : b.status === "DECLINED" ? "REJECTED" : b.status === "COMPLETED" ? "DELIVERED" : b.status} label={b.status.charAt(0) + b.status.slice(1).toLowerCase()} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{b.product.title}</p>
              <p className="text-sm text-slate-500">{b.customer.name} · {formatMoney(b.price)}</p>
              {b.note && <p className="mt-1 text-xs italic text-slate-500">“{b.note}”</p>}
              <div className="mt-1 flex gap-3 text-xs">
                <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-brand-600 hover:underline"><Phone className="h-3.5 w-3.5" /> {b.phone}</a>
                <a href={wa(b.phone)} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-emerald-600 hover:underline"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>
              </div>
            </div>
            <div className="flex gap-2">
              {b.status === "PENDING" && <><Act id={b.id} action="decline" label="Decline" /><Act id={b.id} action="confirm" label="Confirm" primary /></>}
              {b.status === "CONFIRMED" && <><Act id={b.id} action="cancel" label="Cancel" /><Act id={b.id} action="complete" label="Mark done" primary /></>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
