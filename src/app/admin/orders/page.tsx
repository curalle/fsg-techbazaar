import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const n = Number(q);
  const orders = await prisma.order.findMany({
    where: q ? { OR: [...(n ? [{ number: n }] : []), { email: { contains: q, mode: "insensitive" as const } }] } : { status: { not: "PENDING" } },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: { select: { commission: true, seller: { select: { storeName: true } } } } },
  });
  return (
    <div className="space-y-6">
      <form className="max-w-sm"><input name="q" defaultValue={q} placeholder="Search order # or email" className="input" aria-label="Search orders" /></form>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Sellers</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Total</th><th className="px-5 py-3 text-right">Commission</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="px-5 py-3 font-medium">#{o.number}</td>
                <td className="px-5 py-3">{o.shippingName ?? "Guest"}<p className="text-xs text-slate-500">{o.email}</p></td>
                <td className="max-w-[14rem] truncate px-5 py-3 text-slate-600">{[...new Set(o.items.map((i) => i.seller.storeName))].join(", ")}</td>
                <td className="px-5 py-3 text-slate-500">{formatDate(o.createdAt)}</td>
                <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                <td className="px-5 py-3 text-right font-medium">{formatMoney(o.total, o.currency)}</td>
                <td className="px-5 py-3 text-right text-emerald-700">{formatMoney(o.items.reduce((n, i) => n + i.commission, 0), o.currency)}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
