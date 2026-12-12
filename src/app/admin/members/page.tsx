import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { mailEnabled } from "@/lib/mail";
import { verifyMember } from "@/app/actions/admin";
import { StatusBadge } from "@/components/status-badge";

const TABS = [
  { key: "unverified", label: "Waiting for verification" },
  { key: "all", label: "All members" },
  { key: "STUDENT", label: "Students" },
  { key: "STAFF", label: "Staff" },
] as const;

export default async function AdminMembers({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "all";
  const q = sp.q?.trim();
  const where: Prisma.UserWhereInput = {
    ...(tab === "unverified" && { emailVerified: null }),
    ...((tab === "STUDENT" || tab === "STAFF") && { memberType: tab }),
    ...(q && { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { memberNo: { contains: q.toUpperCase() } }] }),
  };
  const [users, unverified] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { seller: { select: { storeName: true } } } }),
    prisma.user.count({ where: { emailVerified: null } }),
  ]);
  return (
    <div className="space-y-6">
      {!mailEnabled() && (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          Verification emails are not set up yet, so new members can&apos;t verify themselves. Add the SMTP settings in Vercel (see README), or verify members here after checking their student/staff number.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link key={t.key} href={`/admin/members?tab=${t.key}`} className={`chip ${tab === t.key ? "chip-active" : ""}`}>
              {t.label}{t.key === "unverified" && unverified > 0 ? ` (${unverified})` : ""}
            </Link>
          ))}
        </div>
        <form><input type="hidden" name="tab" value={tab} /><input name="q" defaultValue={q} placeholder="Name, email or number" aria-label="Search members" className="input py-2" /></form>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-5 py-3">Member</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Number</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3">Email</th><th className="px-5 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-5 py-3"><p className="font-medium">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></td>
                <td className="px-5 py-3">{u.memberType ? (u.memberType === "STUDENT" ? "Student" : "Staff") : <span className="text-slate-400">-</span>}</td>
                <td className="px-5 py-3 font-mono text-xs">{u.memberNo ?? "-"}</td>
                <td className="px-5 py-3">{u.role.charAt(0) + u.role.slice(1).toLowerCase()}{u.seller && <span className="block text-xs text-slate-500">{u.seller.storeName}</span>}</td>
                <td className="px-5 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                <td className="px-5 py-3">{u.emailVerified ? <StatusBadge status="ACTIVE" label="Verified" /> : <StatusBadge status="PENDING" label="Not verified" />}</td>
                <td className="px-5 py-3 text-right">
                  {!u.emailVerified && (
                    <form action={verifyMember}>
                      <input type="hidden" name="id" value={u.id} />
                      <button className="btn-secondary px-3 py-1.5 text-xs">Mark verified</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">No members in this view.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
