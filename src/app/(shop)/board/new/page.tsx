import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { POST_KINDS } from "@/lib/board";
import { createPost } from "@/app/actions/community";
import { ActionForm } from "@/components/forms/action-form";
import { PhotoField } from "@/components/forms/photo-field";

export const metadata: Metadata = { title: "New post", robots: { index: false } };

export default async function NewPostPage({ searchParams }: { searchParams: Promise<{ kind?: string; faculty?: string }> }) {
  const user = await requireUser(undefined, "/board/new");
  const sp = await searchParams;
  const faculties = await prisma.faculty.findMany({ orderBy: { name: "asc" }, select: { id: true, slug: true, name: true } });
  const kinds = POST_KINDS.filter((k) => !k.adminOnly || user.role === "ADMIN");
  const defaultKind = kinds.find((k) => k.kind === sp.kind)?.kind ?? "AD";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/board" className="text-sm text-slate-500 hover:text-brand-600">← Student board</Link>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">New post</h1>
      <div className="card mt-6 p-6">
        <ActionForm action={createPost} submitLabel="Post" pendingLabel="Posting…">
          <fieldset>
            <legend className="label">What kind of post?</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {kinds.map((k) => (
                <label key={k.kind} className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm transition hover:border-brand-300 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:font-semibold">
                  <input type="radio" name="kind" value={k.kind} defaultChecked={k.kind === defaultKind} className="accent-brand-600" /> {k.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label" htmlFor="title">Title</label>
            <input id="title" name="title" required minLength={5} maxLength={120} className="input" placeholder="e.g. Selling Calculus textbook, good condition" />
          </div>
          <div>
            <label className="label" htmlFor="body">Details</label>
            <textarea id="body" name="body" required minLength={10} rows={6} className="input" placeholder="Describe it, add the date and place for events, or where you lost/found the item" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="facultyId">Faculty (optional)</label>
              <select id="facultyId" name="facultyId" defaultValue={faculties.find((f) => f.slug === sp.faculty)?.id ?? ""} className="input">
                <option value="">Whole campus</option>
                {faculties.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="price">Price in RM (ads only)</label>
              <input id="price" name="price" type="number" min="0" step="0.01" className="input" placeholder="Optional" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="contact">How to contact you (optional)</label>
            <input id="contact" name="contact" maxLength={120} className="input" placeholder="e.g. WhatsApp 012-345 6789 or Telegram @username" />
            <p className="mt-1 text-xs text-slate-500">Shown to signed-in students only. Never post your IC or bank details.</p>
          </div>
          <PhotoField name="image" uploadsEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />
        </ActionForm>
      </div>
    </div>
  );
}
