"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { bookService } from "@/app/actions/bookings";
import type { DaySlots } from "@/lib/booking";
import { cn } from "@/lib/format";

export function BookingWidget({ productId, days, signedIn, callbackUrl }: { productId: string; days: DaySlots[]; signedIn: boolean; callbackUrl: string }) {
  const [day, setDay] = useState(days[0]?.date ?? "");
  const [slot, setSlot] = useState("");
  const [state, action, pending] = useActionState(bookService, { error: "" });
  const current = days.find((d) => d.date === day);

  if (state.ok) {
    return (
      <div className="rounded-2xl bg-emerald-50 p-5 text-emerald-900 ring-1 ring-emerald-200">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5" /> Booking requested!</p>
        <p className="mt-1 text-sm">The provider will confirm soon and may contact you by phone. Track it in <Link href="/account/bookings" className="font-medium underline">My bookings</Link>.</p>
      </div>
    );
  }
  if (!days.length) return <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600">No free slots in the next two weeks. Please check back later.</p>;

  return (
    <form action={action} className="card space-y-4 p-5">
      <p className="font-semibold">Choose a date</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {days.map((d) => (
          <button key={d.date} type="button" onClick={() => { setDay(d.date); setSlot(""); }} aria-pressed={d.date === day}
            className={cn("shrink-0 rounded-xl border px-3 py-2 text-sm font-medium transition hover:-translate-y-0.5 hover:shadow-sm",
              d.date === day ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white hover:border-brand-300")}>
            {d.label}
            <span className={cn("block text-[11px] font-normal", d.date === day ? "text-brand-100" : "text-slate-400")}>{d.slots.length} slots</span>
          </button>
        ))}
      </div>
      <p className="font-semibold">Choose a time</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {current?.slots.map((s) => (
          <button key={s.startsAt} type="button" onClick={() => setSlot(s.startsAt)} aria-pressed={slot === s.startsAt}
            className={cn("rounded-lg border px-2 py-2 text-sm transition active:scale-95",
              slot === s.startsAt ? "border-brand-600 bg-brand-50 font-semibold text-brand-700 ring-2 ring-brand-100" : "border-slate-200 hover:border-brand-300 hover:bg-brand-50/40")}>
            {s.label}
          </button>
        ))}
      </div>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="startsAt" value={slot} />
      {signedIn ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="phone" className="label">Your phone / WhatsApp</label>
              <input id="phone" name="phone" required className="input" placeholder="012-345 6789" />
            </div>
            <div>
              <label htmlFor="note" className="label">Note <span className="font-normal text-slate-400">(optional)</span></label>
              <input id="note" name="note" className="input" placeholder="Anything the provider should know" />
            </div>
          </div>
          {state.error && <p className="text-sm text-rose-600" role="alert">{state.error}</p>}
          <button disabled={!slot || pending} className="btn-primary w-full py-3">{pending ? "Booking…" : slot ? "Request this slot" : "Pick a time first"}</button>
          <p className="text-center text-xs text-slate-500">Pay the provider at your appointment.</p>
        </>
      ) : (
        <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="btn-primary w-full py-3">Sign in to book</Link>
      )}
    </form>
  );
}
