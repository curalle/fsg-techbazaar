import Link from "next/link";
import type { ProductStatus } from "@prisma/client";
import { Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { moderateProduct } from "@/app/actions/admin";

const TABS: (ProductStatus | "ALL")[] = ["PENDING", "ACTIVE", "REJECTED", "ALL"];

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.includes(sp.status as ProductStatus) ? (sp.status as ProductStatus | "ALL") : "PENDING";
  const products = await prisma.product.findMany({
    where: { ...(tab === "ALL" ? { status: { not: "DRAFT" } } : { status: tab }), ...(sp.q && { title: { contains: sp.q, mode: "insensitive" } }) },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { seller: { select: { storeName: true } }, category: { select: { name: true } } },
  });

  const Btn = ({ id, action, label, className }: { id: string; action: string; label: React.ReactNode; className: string }) => (
    <form action={moderateProduct}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button className={className}>{label}</button>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link key={t} href={`/admin/products?status=${t}`} className={`rounded-full px-3 py-1.5 text-sm font-medium ${tab === t ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
              {t === "PENDING" ? "Awaiting review" : t.charAt(0) + t.slice(1).toLowerCase()}
            </Link>
          ))}
        </div>
        <form><input type="hidden" name="status" value={tab} /><input name="q" defaultValue={sp.q} placeholder="Search" className="input py-2" aria-label="Search products" /></form>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {products.map((p) => (
          <div key={p.id} className="card flex flex-col overflow-hidden">
            <div className="flex gap-4 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[0]} alt="" className="h-20 w-20 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium">{p.title}</p>
                <p className="mt-1 text-xs text-slate-500">{p.seller.storeName} · {p.category.name}</p>
                <p className="mt-1 text-sm font-semibold">{formatMoney(p.price)} <span className="text-xs font-normal text-slate-500">· {p.stock} in stock</span></p>
              </div>
            </div>
            <p className="line-clamp-3 px-4 text-xs text-slate-500">{p.description}</p>
            <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
              <StatusBadge status={p.status} />
              <div className="flex gap-2">
                {p.status !== "ACTIVE" && <Btn id={p.id} action="approve" label="Approve" className="btn-primary px-3 py-1.5 text-xs" />}
                {p.status !== "REJECTED" && <Btn id={p.id} action="reject" label="Reject" className="btn-secondary px-3 py-1.5 text-xs text-rose-600" />}
                {p.status === "ACTIVE" && (
                  <Btn id={p.id} action={p.featured ? "unfeature" : "feature"} className="btn-secondary px-3 py-1.5 text-xs"
                    label={<><Star className={`h-3.5 w-3.5 ${p.featured ? "fill-amber-400 text-amber-400" : ""}`} /> {p.featured ? "Featured" : "Feature"}</>} />
                )}
              </div>
            </div>
          </div>
        ))}
        {products.length === 0 && <p className="card col-span-full p-12 text-center text-slate-500">Nothing to review. 🎉</p>}
      </div>
    </div>
  );
}
