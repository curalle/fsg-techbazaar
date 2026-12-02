import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Clock, Globe, Mail, MapPin, PenSquare, Phone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { telLink } from "@/lib/format";
import { getSession } from "@/lib/auth";
import { PostCard, postCardSelect } from "@/components/post-card";

type Params = { params: Promise<{ slug: string }> };
const load = (slug: string) => prisma.faculty.findUnique({ where: { slug } });

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const f = await load((await params).slug);
  return f ? { title: f.name, description: f.description.slice(0, 155) } : { title: "Faculty not found" };
}

export default async function FacultyPage({ params }: Params) {
  const f = await load((await params).slug);
  if (!f) notFound();
  // Notices and student posts live on the members-only board, so visitors see the faculty info only.
  const member = Boolean((await getSession())?.user?.member);
  const [notices, posts] = member
    ? await Promise.all([
        prisma.post.findMany({ where: { facultyId: f.id, hidden: false, kind: "NOTICE" }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 5, select: postCardSelect }),
        prisma.post.findMany({ where: { facultyId: f.id, hidden: false, kind: { not: "NOTICE" } }, orderBy: { createdAt: "desc" }, take: 8, select: postCardSelect }),
      ])
    : [[], []];
  const website = f.website && /^https?:\/\//.test(f.website) ? f.website : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link href="/faculties" className="text-sm text-slate-500 hover:text-brand-600">← All faculties</Link>
      <section className="mt-3 rounded-3xl bg-gradient-to-br from-brand-700 to-slate-900 p-6 text-white sm:p-10">
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide">{f.shortName}</span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{f.name}</h1>
        <p className="mt-3 max-w-2xl text-slate-200">{f.description}</p>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <aside className="space-y-6">
          <div className="card p-5">
            <h2 className="font-semibold">Contact</h2>
            <ul className="mt-3 space-y-3 text-sm text-slate-600">
              {f.location && <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {f.location}</li>}
              {f.officeHours && <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {f.officeHours}</li>}
              {f.phone && <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> <a href={telLink(f.phone)} className="hover:text-brand-600">{f.phone}</a></li>}
              {f.email && <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> <a href={`mailto:${f.email}`} className="break-all hover:text-brand-600">{f.email}</a></li>}
              {website && <li className="flex gap-2"><Globe className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> <a href={website} target="_blank" rel="noopener noreferrer" className="break-all hover:text-brand-600">{website.replace(/^https?:\/\//, "")}</a></li>}
            </ul>
          </div>
          {f.programmes.length > 0 && (
            <div className="card p-5">
              <h2 className="font-semibold">Programmes</h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {f.programmes.map((p) => <li key={p} className="flex gap-2"><BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {p}</li>)}
              </ul>
            </div>
          )}
        </aside>
        {!member ? (
          <div className="lg:col-span-2">
            <div className="card flex flex-col items-start gap-3 p-6">
              <h2 className="text-xl font-bold">Notices and student posts</h2>
              <p className="text-sm text-slate-600">Faculty notices and posts from {f.shortName} students are visible to signed-in, verified UiTM students and staff.</p>
              <div className="flex gap-2">
                <Link href={`/login?callbackUrl=/faculties/${f.slug}`} className="btn-primary">Sign in</Link>
                <Link href="/register" className="btn-secondary">Join with UiTM email</Link>
              </div>
            </div>
          </div>
        ) : (
        <div className="space-y-8 lg:col-span-2">
          <section>
            <h2 className="text-xl font-bold">Official notices</h2>
            <div className="mt-3 space-y-3">
              {notices.map((p) => <PostCard key={p.id} post={p} />)}
              {notices.length === 0 && <p className="card p-6 text-sm text-slate-500">No notices right now.</p>}
            </div>
          </section>
          <section>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold">From {f.shortName} students</h2>
              <Link href={`/board/new?faculty=${f.slug}`} className="btn-secondary px-4 py-2"><PenSquare className="h-4 w-4" /> Post</Link>
            </div>
            <div className="mt-3 space-y-3">
              {posts.map((p) => <PostCard key={p.id} post={p} />)}
              {posts.length === 0 && <p className="card p-6 text-sm text-slate-500">No posts yet from this faculty.</p>}
            </div>
            <Link href={`/board?faculty=${f.slug}`} className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline">See all {f.shortName} posts →</Link>
          </section>
        </div>
        )}
      </div>
    </div>
  );
}
