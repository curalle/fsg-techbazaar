import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { Stars } from "./stars";

export type ServiceCardData = {
  slug: string; title: string; brand: string; price: number; images: string[]; rating: number; reviewCount: number;
  durationMins: number | null; location: string | null;
};

export function ServiceCard({ s }: { s: ServiceCardData }) {
  return (
    <Link href={`/services/${s.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card focus-visible:ring-4 focus-visible:ring-brand-100">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.images[0]} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-brand-700 shadow-sm backdrop-blur">Service</span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{s.brand}</p>
        <p className="line-clamp-2 font-semibold text-slate-800 transition group-hover:text-brand-600">{s.title}</p>
        <Stars rating={s.rating} count={s.reviewCount} />
        <div className="mt-1 space-y-1 text-xs text-slate-500">
          {s.durationMins && <p className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {s.durationMins} min session</p>}
          {s.location && <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> <span className="truncate">{s.location}</span></p>}
        </div>
        <div className="mt-auto flex items-end justify-between pt-3">
          <p className="text-lg font-bold">{formatMoney(s.price)}</p>
          <span className="rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition group-hover:bg-brand-700">Book</span>
        </div>
      </div>
    </Link>
  );
}
