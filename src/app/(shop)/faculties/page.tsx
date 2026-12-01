import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GraduationCap, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Faculties", description: "Faculty information, programmes, contacts and official notices at FSG." };

export default async function FacultiesPage() {
  const faculties = await prisma.faculty.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { posts: { where: { hidden: false } } } } },
  });
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-brand-600"><GraduationCap className="h-4 w-4" /> Faculty info</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">Faculties at FSG</h1>
      <p className="mt-1 text-slate-600">Programmes, office hours, contacts and the latest notices from each faculty.</p>
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {faculties.map((f) => (
          <Link key={f.id} href={`/faculties/${f.slug}`} className="card card-hover group flex flex-col p-6">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600 text-sm font-bold text-white">{f.shortName}</span>
            <h2 className="mt-4 font-semibold text-slate-900 group-hover:text-brand-700">{f.name}</h2>
            <p className="mt-1 line-clamp-3 text-sm text-slate-500">{f.description}</p>
            {f.location && <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" /> {f.location}</p>}
            <p className="mt-auto flex items-center justify-between pt-5 text-sm">
              <span className="text-slate-500">{f.programmes.length} programmes · {f._count.posts} posts</span>
              <ArrowRight className="h-4 w-4 text-brand-600 transition group-hover:translate-x-1" />
            </p>
          </Link>
        ))}
        {faculties.length === 0 && <p className="card col-span-full p-10 text-center text-slate-500">Faculty information is coming soon.</p>}
      </div>
    </div>
  );
}
