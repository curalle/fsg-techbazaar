import Link from "next/link";
import { Plus } from "lucide-react";
import type { ProductStatus } from "@prisma/client";
import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { deleteProduct } from "@/app/actions/seller";

const TABS: (ProductStatus | "ALL")[] = ["ALL", "ACTIVE", "PENDING", "DRAFT", "REJECTED"];
const TAB_LABEL: Record<string, string> = { ALL: "All", ACTIVE: "Live", PENDING: "Waiting for approval", DRAFT: "Drafts", REJECTED: "Rejected" };

export default async function SellerProducts({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; saved?: string }> }) {
  const { seller } = await requireSeller();
  const sp = await searchParams;
  const status = TABS.includes(sp.status as ProductStatus) ? (sp.status as ProductStatus) : "ALL";
  const products = await prisma.product.findMany({
    where: { sellerId: seller.id, ...(status !== "ALL" && { status }), ...(sp.q && { title: { contains: sp.q, mode: "insensitive" } }) },
    orderBy: { updatedAt: "desc" },
    include: { category: true, _count: { select: { variants: true } } },
  });

  return (
    <div className="space-y-6">
      {sp.saved && (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          {sp.saved === "draft"
            ? "Saved as a draft. Submit it when you're ready."
            : sp.saved === "review"
              ? "Submitted! The admin will review your listing, usually within a day. It appears in the shop once approved."
              : "Saved. Your listing is still live in the shop."}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link key={t} href={`/seller/products${t === "ALL" ? "" : `?status=${t}`}`}
              className={`chip ${status === t ? "chip-active" : ""}`}>
              {TAB_LABEL[t]}
            </Link>
          ))}
        </div>
        <div className="flex gap-2">
          <form><input name="q" defaultValue={sp.q} placeholder="Search products" className="input py-2" aria-label="Search products" /></form>
          <Link href="/seller/products/new?type=service" className="btn-secondary">Add service</Link>
          <Link href="/seller/products/new" className="btn-primary"><Plus className="h-4 w-4" /> Add product</Link>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Product</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Price</th>
              <th className="px-5 py-3">Stock</th><th className="px-5 py-3">Sold</th><th className="px-5 py-3">Status</th><th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.images[0]} alt="" className="h-11 w-11 rounded-lg object-cover" />
                    <div className="min-w-0">
                      <p className="max-w-xs truncate font-medium">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.type === "SERVICE" ? "Service" : p.brand}{p._count.variants ? ` · ${p._count.variants} options` : ""}
                        {p.type === "PRODUCT" && ` · ${p.shippingFee ? `${formatMoney(p.shippingFee)} postage` : "free postage"}`}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 text-slate-600">{p.category.name}</td>
                <td className="px-5 py-3 font-medium">{formatMoney(p.price)}</td>
                <td className={`px-5 py-3 ${p.type === "PRODUCT" && p.stock < 5 ? "font-semibold text-rose-600" : ""}`}>{p.type === "SERVICE" ? "—" : p.stock}</td>
                <td className="px-5 py-3">{p.soldCount}</td>
                <td className="px-5 py-3"><StatusBadge status={p.status} label={TAB_LABEL[p.status] ?? undefined} /></td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-2">
                    {p.status === "ACTIVE" && <Link href={`/${p.type === "SERVICE" ? "services" : "products"}/${p.slug}`} className="text-slate-500 hover:text-brand-600">View</Link>}
                    <Link href={`/seller/products/${p.id}`} className="font-medium text-brand-600 hover:underline">Edit</Link>
                    <form action={deleteProduct}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className="text-rose-600 hover:underline">Delete</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">No products here yet. <Link href="/seller/products/new" className="font-medium text-brand-600">Add your first product</Link></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
