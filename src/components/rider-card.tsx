import Link from "next/link";
import { Bike, Lock, MapPin, MessageCircle, Phone, Wallet } from "lucide-react";
import type { Rider } from "@prisma/client";
import { cn, telLink, waLink } from "@/lib/format";

export function RiderAvatar({ rider, className }: { rider: Pick<Rider, "name" | "photo">; className?: string }) {
  return rider.photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={rider.photo} alt={rider.name} className={cn("rounded-2xl object-cover", className)} />
  ) : (
    <span className={cn("grid place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 font-bold text-white", className)}>
      {rider.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
    </span>
  );
}

export function RiderCard({ rider, showContact }: { rider: Rider; showContact: boolean }) {
  const wa = rider.whatsapp || rider.phone;
  return (
    <article className="card card-hover flex flex-col p-5">
      <div className="flex items-start gap-4">
        <RiderAvatar rider={rider} className="h-16 w-16 shrink-0 text-lg" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold">{rider.name}</h3>
          <span className={cn("mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium", rider.available ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600")}>
            <span className={cn("h-1.5 w-1.5 rounded-full", rider.available ? "bg-emerald-500" : "bg-slate-400")} />
            {rider.available ? "Available" : "Not taking jobs now"}
          </span>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-sm text-slate-600">
        <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {rider.area}</li>
        <li className="flex gap-2"><Bike className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {rider.vehicle}</li>
        <li className="flex gap-2"><Wallet className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {rider.rates}</li>
      </ul>
      {rider.about && <p className="mt-3 line-clamp-3 text-sm text-slate-500">{rider.about}</p>}
      <div className="mt-auto pt-5">
        {showContact ? (
          <div className="grid grid-cols-2 gap-2">
            <a href={waLink(wa, `Hi ${rider.name.split(" ")[0]}, I found you on FSG SiswaRunner.`)} target="_blank" rel="noopener noreferrer" className="btn bg-emerald-600 px-3 text-white hover:bg-emerald-700">
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
            <a href={telLink(rider.phone)} className="btn-secondary px-3"><Phone className="h-4 w-4" /> Call</a>
            <p className="col-span-2 text-center text-xs text-slate-400">{rider.phone}</p>
          </div>
        ) : (
          <Link href="/login?callbackUrl=/siswarunner" className="btn-secondary w-full"><Lock className="h-4 w-4" /> Sign in to see contact</Link>
        )}
      </div>
    </article>
  );
}
