import Link from "next/link";
import type { SellerStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { setSellerStatus } from "@/app/actions/admin";

const TABS: (SellerStatus | "ALL")[] = ["PENDING", "APPROVED", "SUSPENDED", "REJECTED", "ALL"];

export default async function AdminSellers({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.includes(sp.status as SellerStatus) ? (sp.status as SellerStatus | "ALL") : "ALL";
  const sellers = await prisma.seller.findMany({
    where: tab === "ALL" ? {} : { status: tab },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { select: { name: true, email: true } }, _count: { select: { products: true, orderItems: true } } },
  });

  const Action = ({ id, status, label, className }: { id: string; status: SellerStatus; label: string; className: string }) => (
    <form action={setSellerStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={className}>{label}</button>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/sellers?status=${t}`} className={`rounded-full px-3 py-1.5 text-sm font-medium ${tab === t ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {t.charAt(0) + t.slice(1).toLowerCase()}
          </Link>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-5 py-3">Store</th><th className="px-5 py-3">Owner</th><th className="px-5 py-3">Applied</th><th className="px-5 py-3">Products</th><th className="px-5 py-3">Stripe</th><th className="px-5 py-3">Status</th><th className="px-5 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sellers.map((s) => (
              <tr key={s.id}>
                <td className="px-5 py-3">
                  <p className="font-medium">{s.storeName}</p>
                  {s.description && <p className="max-w-xs truncate text-xs text-slate-500">{s.description}</p>}
                </td>
                <td className="px-5 py-3"><p>{s.user.name}</p><p className="text-xs text-slate-500">{s.user.email}</p></td>
                <td className="px-5 py-3 text-slate-500">{formatDate(s.createdAt)}</td>
                <td className="px-5 py-3">{s._count.products}</td>
                <td className="px-5 py-3">{s.payoutsEnabled ? <StatusBadge status="ACTIVE" label="Connected" /> : <StatusBadge status="DRAFT" label="Not set up" />}</td>
                <td className="px-5 py-3"><StatusBadge status={s.status} /></td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-2">
                    {s.status !== "APPROVED" && <Action id={s.id} status="APPROVED" label="Approve" className="btn-primary px-3 py-1.5 text-xs" />}
                    {s.status === "PENDING" && <Action id={s.id} status="REJECTED" label="Reject" className="btn-secondary px-3 py-1.5 text-xs" />}
                    {s.status === "APPROVED" && <Action id={s.id} status="SUSPENDED" label="Suspend" className="btn-secondary px-3 py-1.5 text-xs text-rose-600" />}
                  </div>
                </td>
              </tr>
            ))}
            {sellers.length === 0 && <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">No sellers in this view.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
