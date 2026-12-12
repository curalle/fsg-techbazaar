import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Bike, Search, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { RiderCard } from "@/components/rider-card";
import { publicRiderWhere } from "@/lib/passes";

export const metadata: Metadata = {
  title: "SiswaRunner: student riders",
  description: "Find FSG student riders for food runs, parcels and rides around campus. Contact them directly on WhatsApp.",
};

export default async function SiswaRunnerPage({ searchParams }: { searchParams: Promise<{ q?: string; available?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim();
  const onlyAvailable = sp.available === "1";
  const where: Prisma.RiderWhereInput = {
    ...(await publicRiderWhere()),
    ...(onlyAvailable && { available: true }),
    ...(q && { OR: ["name", "area", "vehicle", "about"].map((f) => ({ [f]: { contains: q, mode: "insensitive" } })) }),
  };
  const [session, riders] = await Promise.all([
    getSession(),
    prisma.rider.findMany({ where, orderBy: [{ available: "desc" }, { createdAt: "asc" }] }),
  ]);
  const mine = session?.user ? await prisma.rider.findUnique({ where: { userId: session.user.id } }) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-brand-900 p-6 text-white sm:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide"><Bike className="h-4 w-4" /> SiswaRunner</p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Student riders, one message away</h1>
            <p className="mt-3 text-slate-300">Food runs, parcels, documents and rides around campus. Pick a rider, message them on WhatsApp and agree the price together.</p>
          </div>
          {session?.user.member ? (
            <Link href="/siswarunner/join" className="btn bg-white text-slate-900 hover:bg-brand-50">
              {mine ? "Edit my rider profile" : "Become a SiswaRunner"}
            </Link>
          ) : (
            <p className="max-w-[16rem] text-xs text-slate-300">Riders are verified UiTM students and staff.</p>
          )}
        </div>
      </section>

      <form className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} placeholder="Search by area, vehicle or name" className="input rounded-full pl-11" aria-label="Search riders" />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" name="available" value="1" defaultChecked={onlyAvailable} className="h-4 w-4 rounded accent-brand-600" /> Available now
        </label>
        <button className="btn-primary">Search</button>
      </form>

      <p className="mt-6 text-sm text-slate-500">{riders.length} rider{riders.length === 1 ? "" : "s"}</p>
      <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {riders.map((r) => <RiderCard key={r.id} rider={r} showContact={Boolean(session?.user)} />)}
        {riders.length === 0 && <p className="card col-span-full p-10 text-center text-slate-500">No riders match your search yet.</p>}
      </div>

      <p className="mt-10 flex items-start gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        Riders are fellow students approved by the FSG admin. Payment is made directly to the rider, so confirm the price before the trip and never share your password or banking PIN.
      </p>
    </div>
  );
}
