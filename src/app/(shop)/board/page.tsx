import type { Metadata } from "next";
import Link from "next/link";
import type { PostKind, Prisma } from "@prisma/client";
import { Megaphone, PenSquare, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { POST_KINDS } from "@/lib/board";
import { cn } from "@/lib/format";
import { PostCard, postCardSelect } from "@/components/post-card";

export const metadata: Metadata = {
  title: "Student board",
  description: "Ads, discussions, events, lost & found and official notices from the FSG student community.",
};

const PAGE = 20;

export default async function BoardPage({ searchParams }: { searchParams: Promise<{ kind?: string; faculty?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const kind = POST_KINDS.some((k) => k.kind === sp.kind) ? (sp.kind as PostKind) : undefined;
  const q = sp.q?.trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const faculties = await prisma.faculty.findMany({ orderBy: { shortName: "asc" }, select: { id: true, slug: true, shortName: true } });
  const faculty = faculties.find((f) => f.slug === sp.faculty);

  const where: Prisma.PostWhereInput = {
    hidden: false,
    ...(kind && { kind }),
    ...(faculty && { facultyId: faculty.id }),
    ...(q && { OR: [{ title: { contains: q, mode: "insensitive" } }, { body: { contains: q, mode: "insensitive" } }] }),
  };
  const [posts, total] = await Promise.all([
    prisma.post.findMany({ where, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], skip: (page - 1) * PAGE, take: PAGE, select: postCardSelect }),
    prisma.post.count({ where }),
  ]);
  const pages = Math.ceil(total / PAGE);
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { kind: sp.kind, faculty: sp.faculty, q: sp.q, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return `/board${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-brand-600"><Megaphone className="h-4 w-4" /> Student board</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">What&apos;s happening at FSG</h1>
          <p className="mt-1 text-slate-600">Advertise, ask questions, share events and find lost items.</p>
        </div>
        <Link href="/board/new" className="btn-primary"><PenSquare className="h-4 w-4" /> New post</Link>
      </div>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
        <Link href={href({ kind: undefined, page: undefined })} className={cn("chip", !kind && "chip-active")}>All</Link>
        {POST_KINDS.map((k) => (
          <Link key={k.kind} href={href({ kind: k.kind, page: undefined })} className={cn("chip", kind === k.kind && "chip-active")}>{k.plural}</Link>
        ))}
      </div>

      <form className="mt-4 flex flex-col gap-2 sm:flex-row">
        {kind && <input type="hidden" name="kind" value={kind} />}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} placeholder="Search posts" aria-label="Search posts" className="input rounded-full pl-11" />
        </div>
        <select name="faculty" defaultValue={faculty?.slug ?? ""} aria-label="Faculty" className="input rounded-full sm:w-48">
          <option value="">All faculties</option>
          {faculties.map((f) => <option key={f.id} value={f.slug}>{f.shortName}</option>)}
        </select>
        <button className="btn-secondary">Filter</button>
      </form>

      <div className="mt-6 space-y-3">
        {posts.map((p) => <PostCard key={p.id} post={p} />)}
        {posts.length === 0 && (
          <div className="card p-10 text-center text-slate-500">
            Nothing here yet. <Link href="/board/new" className="font-medium text-brand-600">Start the first post</Link>.
          </div>
        )}
      </div>

      {pages > 1 && (
        <nav className="mt-8 flex justify-center gap-2" aria-label="Pages">
          {page > 1 && <Link href={href({ page: String(page - 1) })} className="btn-secondary">Newer</Link>}
          {page < pages && <Link href={href({ page: String(page + 1) })} className="btn-secondary">Older</Link>}
        </nav>
      )}
    </div>
  );
}
