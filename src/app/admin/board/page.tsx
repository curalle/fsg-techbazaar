import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { kindInfo } from "@/lib/board";
import { cn, timeAgo } from "@/lib/format";
import { moderatePost } from "@/app/actions/admin";
import { flagText } from "@/lib/moderation";

const TABS = [
  { key: "visible", label: "On the board" },
  { key: "hidden", label: "Removed" },
] as const;

export default async function AdminBoard({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "hidden" ? "hidden" : "visible";
  const posts = await prisma.post.findMany({
    where: { hidden: tab === "hidden", ...(sp.q && { OR: [{ title: { contains: sp.q, mode: "insensitive" } }, { body: { contains: sp.q, mode: "insensitive" } }] }) },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: 100,
    include: { author: { select: { name: true, email: true } }, faculty: { select: { shortName: true } }, _count: { select: { replies: true } } },
  });
  const Btn = ({ id, action, label, danger }: { id: string; action: string; label: string; danger?: boolean }) => (
    <form action={moderatePost}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button className={cn("btn-secondary px-3 py-1.5 text-xs", danger && "text-rose-600")}>{label}</button>
    </form>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {TABS.map((t) => <Link key={t.key} href={`/admin/board?tab=${t.key}`} className={cn("chip", tab === t.key && "chip-active")}>{t.label}</Link>)}
        </div>
        <div className="flex gap-2">
          <form><input type="hidden" name="tab" value={tab} /><input name="q" defaultValue={sp.q} placeholder="Search posts" aria-label="Search posts" className="input py-2" /></form>
          <Link href="/board/new?kind=NOTICE" className="btn-primary px-4 py-2">Post a notice</Link>
        </div>
      </div>
      <div className="card divide-y divide-slate-100">
        {posts.map((p) => {
          const k = kindInfo(p.kind);
          return (
            <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={cn("badge", k.style)}>{k.label}</span>
                  {p.pinned && <span className="badge bg-brand-50 text-brand-700">Pinned</span>}
                  {p.faculty && <span className="badge bg-slate-100 text-slate-600">{p.faculty.shortName}</span>}
                  <span className="text-slate-400">{timeAgo(p.createdAt)} · {p._count.replies} replies</span>
                </div>
                <Link href={`/board/${p.id}`} className="mt-1 block truncate font-medium hover:text-brand-600">{p.title}</Link>
                <p className="truncate text-xs text-slate-500">{p.author.name} · {p.author.email}</p>
                {flagText(p.title, p.body).length > 0 && <p className="mt-1 text-xs font-medium text-rose-700">Check: {flagText(p.title, p.body).join(", ")}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                {tab === "visible" ? (
                  <>
                    <Btn id={p.id} action={p.pinned ? "unpin" : "pin"} label={p.pinned ? "Unpin" : "Pin"} />
                    <Btn id={p.id} action="hide" label="Remove" danger />
                  </>
                ) : (
                  <Btn id={p.id} action="unhide" label="Restore" />
                )}
              </div>
            </div>
          );
        })}
        {posts.length === 0 && <p className="p-10 text-center text-slate-500">No posts here.</p>}
      </div>
    </div>
  );
}
