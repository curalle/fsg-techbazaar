import Link from "next/link";
import { MessageSquare, Pin } from "lucide-react";
import type { PostKind } from "@prisma/client";
import { kindInfo } from "@/lib/board";
import { cn, formatMoney, timeAgo } from "@/lib/format";

export type PostCardData = {
  id: string; kind: PostKind; title: string; body: string; image: string | null; price: number | null; pinned: boolean; createdAt: Date;
  author: { name: string }; faculty: { shortName: string } | null; _count: { replies: number };
};

export function PostCard({ post }: { post: PostCardData }) {
  const k = kindInfo(post.kind);
  return (
    <Link href={`/board/${post.id}`} className={cn("card card-hover group flex gap-4 p-4", post.pinned && "border-brand-200 bg-brand-50/40")}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {post.pinned && <Pin className="h-3.5 w-3.5 text-brand-600" aria-label="Pinned" />}
          <span className={cn("badge", k.style)}>{k.label}</span>
          {post.faculty && <span className="badge bg-slate-100 text-slate-700">{post.faculty.shortName}</span>}
          {post.price !== null && <span className="font-semibold text-slate-900">{formatMoney(post.price)}</span>}
        </div>
        <h3 className="mt-2 line-clamp-2 font-semibold text-slate-900 transition group-hover:text-brand-700">{post.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{post.body}</p>
        <p className="mt-3 flex items-center gap-3 text-xs text-slate-400">
          <span>{post.author.name}</span>
          <span>{timeAgo(post.createdAt)}</span>
          <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> {post._count.replies}</span>
        </p>
      </div>
      {post.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover sm:h-24 sm:w-24" />
      )}
    </Link>
  );
}

export const postCardSelect = {
  id: true, kind: true, title: true, body: true, image: true, price: true, pinned: true, createdAt: true,
  author: { select: { name: true } }, faculty: { select: { shortName: true } }, _count: { select: { replies: { where: { hidden: false } } } },
} as const;
