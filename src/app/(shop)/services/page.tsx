import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { publicServiceWhere } from "@/lib/passes";
import { ServiceCard } from "@/components/service-card";

export const metadata: Metadata = { title: "Student services", description: "Book tutors, repairs, photographers, barbers and more from FSG students." };

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const services = await prisma.product.findMany({
    where: { ...(await publicServiceWhere()), ...(q && { OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] }) },
    orderBy: [{ featured: "desc" }, { soldCount: "desc" }, { rating: "desc" }],
  });
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-gradient-to-br from-brand-700 to-brand-950 p-8 text-white">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-brand-200"><CalendarCheck className="h-4 w-4" /> Book an appointment</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Services by FSG students</h1>
          <p className="mt-2 max-w-xl text-brand-100">Tutoring, repairs, photoshoots, haircuts and more. Pick a time that suits you and the provider confirms it.</p>
        </div>
        <form className="w-full max-w-sm">
          <input name="q" defaultValue={q} placeholder="Search services…" aria-label="Search services" className="w-full rounded-full border-0 px-5 py-3 text-sm text-slate-800 outline-none ring-4 ring-white/10 focus:ring-white/30" />
        </form>
      </div>
      {services.length === 0 ? (
        <div className="card mt-8 p-12 text-center text-slate-500">
          No services found. <Link href="/seller/products/new?type=service" className="font-medium text-brand-600">Offer yours</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {services.map((s) => <ServiceCard key={s.id} s={s} />)}
        </div>
      )}
      <div className="card mt-10 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="font-semibold">Have a skill to share?</p>
          <p className="text-sm text-slate-500">Set your hours once and let students book you.</p>
        </div>
        <Link href="/seller/products/new?type=service" className="btn-primary">Offer a service</Link>
      </div>
    </div>
  );
}
