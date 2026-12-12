import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, MessageSquare, Phone, Pin, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { kindInfo } from "@/lib/board";
import { cn, formatMoney, timeAgo } from "@/lib/format";
import { removeOwnContent, replyToPost } from "@/app/actions/community";
import { moderatePost } from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/action-form";

type Params = { params: Promise<{ id: string }> };

const load = (id: string) =>
  prisma.post.findFirst({
    where: { id, hidden: false },
    include: {
      author: { select: { name: true } },
      faculty: { select: { name: true, slug: true, shortName: true } },
      replies: { where: { hidden: false }, orderBy: { createdAt: "asc" }, include: { author: { select: { name: true, role: true } } } },
    },
  });

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await load((await params).id);
  return p ? { title: p.title, description: p.body.slice(0, 155), openGraph: p.image ? { images: [p.image] } : undefined } : { title: "Post not found" };
}

export default async function PostPage({ params }: Params) {
  const post = await load((await params).id);
  if (!post) notFound();
  const session = await getSession();
  const me = session?.user;
  const isAdmin = me?.role === "ADMIN";
  const k = kindInfo(post.kind);

  const Remove = ({ id, type }: { id: string; type: "post" | "reply" }) => (
    <form action={removeOwnContent}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="type" value={type} />
      <button className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
    </form>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/board" className="text-sm text-slate-500 hover:text-brand-600">← Student board</Link>
      <article className="card mt-3 p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {post.pinned && <span className="flex items-center gap-1 font-medium text-brand-700"><Pin className="h-3.5 w-3.5" /> Pinned</span>}
          <span className={cn("badge", k.style)}>{k.label}</span>
          {post.faculty && <Link href={`/faculties/${post.faculty.slug}`} className="badge bg-slate-100 text-slate-700 hover:bg-slate-200">{post.faculty.shortName}</Link>}
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{post.title}</h1>
        <p className="mt-2 text-sm text-slate-500">by {post.author.name} · {timeAgo(post.createdAt)}</p>
        {post.price !== null && <p className="mt-4 text-2xl font-bold">{formatMoney(post.price)}</p>}
        {post.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.image} alt="" className="mt-5 max-h-[28rem] w-full rounded-2xl bg-slate-100 object-contain" />
        )}
        <div className="mt-5 whitespace-pre-line leading-relaxed text-slate-700">{post.body}</div>
        {post.contact && (
          <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm">
            {me ? (
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-600" /> <span className="font-medium">Contact:</span> {post.contact}</p>
            ) : (
              <Link href={`/login?callbackUrl=/board/${post.id}`} className="flex items-center gap-2 font-medium text-brand-600"><Lock className="h-4 w-4" /> Sign in to see contact details</Link>
            )}
          </div>
        )}
        {(me?.id === post.authorId || isAdmin) && (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <Remove id={post.id} type="post" />
            {isAdmin && (
              <form action={moderatePost}>
                <input type="hidden" name="id" value={post.id} />
                <input type="hidden" name="action" value={post.pinned ? "unpin" : "pin"} />
                <button className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"><Pin className="h-3.5 w-3.5" /> {post.pinned ? "Unpin" : "Pin to top"}</button>
              </form>
            )}
          </div>
        )}
      </article>

      <section className="mt-8">
        <h2 className="flex items-center gap-2 font-semibold"><MessageSquare className="h-4 w-4" /> {post.replies.length} {post.replies.length === 1 ? "reply" : "replies"}</h2>
        <ul className="mt-4 space-y-3">
          {post.replies.map((r) => (
            <li key={r.id} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{r.author.name.slice(0, 1)}</span>
                  <span className="font-medium">{r.author.name}</span>
                  {r.author.role === "ADMIN" && <span className="badge bg-brand-600 text-white">Admin</span>}
                  {r.authorId === post.authorId && <span className="badge bg-slate-100 text-slate-600">Author</span>}
                  <span className="text-xs text-slate-400">{timeAgo(r.createdAt)}</span>
                </p>
                {(me?.id === r.authorId || isAdmin) && <Remove id={r.id} type="reply" />}
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.body}</p>
            </li>
          ))}
        </ul>
        <div className="card mt-4 p-4">
          {me ? (
            <ActionForm action={replyToPost} submitLabel="Reply" pendingLabel="Sending…" reset>
              <input type="hidden" name="postId" value={post.id} />
              <textarea name="body" required rows={3} maxLength={2000} className="input" placeholder="Write a reply…" aria-label="Your reply" />
            </ActionForm>
          ) : (
            <Link href={`/login?callbackUrl=/board/${post.id}`} className="btn-secondary w-full">Sign in to reply</Link>
          )}
        </div>
      </section>
    </div>
  );
}
