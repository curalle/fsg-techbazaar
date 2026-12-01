import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { deleteFaculty, saveFaculty } from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/action-form";

export default async function AdminFaculties({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const sp = await searchParams;
  const faculties = await prisma.faculty.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { posts: true } } } });
  const f = faculties.find((x) => x.id === sp.edit);
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
      <section className="space-y-3 xl:col-span-2">
        {faculties.map((x) => (
          <div key={x.id} className={`card flex items-center gap-3 p-4 ${x.id === f?.id ? "ring-2 ring-brand-200" : ""}`}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-xs font-bold text-white">{x.shortName}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{x.name}</p>
              <p className="text-xs text-slate-500">{x.programmes.length} programmes · {x._count.posts} posts</p>
            </div>
            <Link href={`/admin/faculties?edit=${x.id}`} className="btn-secondary px-3 py-1.5 text-xs">Edit</Link>
            <Link href={`/faculties/${x.slug}`} className="text-xs text-slate-500 hover:text-brand-600">View</Link>
          </div>
        ))}
        {faculties.length === 0 && <p className="card p-8 text-center text-slate-500">No faculties yet.</p>}
        <p className="text-xs text-slate-500">To post an official notice for a faculty, use <Link href="/board/new?kind=NOTICE" className="text-brand-600">New post → Official notice</Link> and pick the faculty.</p>
      </section>
      <section className="card p-5 xl:col-span-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{f ? `Edit ${f.shortName}` : "Add a faculty"}</h2>
          {f && <Link href="/admin/faculties" className="text-sm text-brand-600">+ Add new instead</Link>}
        </div>
        <ActionForm key={f?.id ?? "new"} action={saveFaculty} submitLabel={f ? "Save faculty" : "Add faculty"} className="mt-4 space-y-4">
          {f && <input type="hidden" name="id" value={f.id} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" name="name" required defaultValue={f?.name} className="input" placeholder="Faculty of Computing & IT" />
            </div>
            <div>
              <label className="label" htmlFor="shortName">Short name</label>
              <input id="shortName" name="shortName" required defaultValue={f?.shortName} className="input uppercase" placeholder="FCIT" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="description">About</label>
            <textarea id="description" name="description" required rows={3} defaultValue={f?.description} className="input" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="location">Office location</label><input id="location" name="location" defaultValue={f?.location ?? ""} className="input" /></div>
            <div><label className="label" htmlFor="officeHours">Office hours</label><input id="officeHours" name="officeHours" defaultValue={f?.officeHours ?? ""} className="input" placeholder="Mon–Fri, 8:30am–5:00pm" /></div>
            <div><label className="label" htmlFor="phone">Phone</label><input id="phone" name="phone" defaultValue={f?.phone ?? ""} className="input" /></div>
            <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" defaultValue={f?.email ?? ""} className="input" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="website">Website</label><input id="website" name="website" defaultValue={f?.website ?? ""} className="input" placeholder="https://" /></div>
          </div>
          <div>
            <label className="label" htmlFor="programmes">Programmes (one per line)</label>
            <textarea id="programmes" name="programmes" rows={5} defaultValue={f?.programmes.join("\n")} className="input" />
          </div>
        </ActionForm>
        {f && (
          <form action={deleteFaculty} className="mt-6 border-t border-slate-100 pt-4">
            <input type="hidden" name="id" value={f.id} />
            <button className="text-sm text-rose-600 hover:underline">Delete this faculty</button>
            <span className="ml-2 text-xs text-slate-500">Its posts stay on the board without a faculty tag.</span>
          </form>
        )}
      </section>
    </div>
  );
}
