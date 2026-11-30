import Link from "next/link";
import { DollarSign, Percent, ShoppingCart, Store } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";
import { dailySeries, daysAgo } from "@/lib/analytics";
import { getSettings } from "@/lib/settings";
import { StatCard } from "@/components/stat-card";
import { SalesChart } from "@/components/sales-chart";

export default async function AdminOverview() {
  await requireUser(["ADMIN"], "/admin");
  const since = daysAgo(30);
  const [items, orders, gmvAll, sellers, customers, settings, topSellers] = await Promise.all([
    prisma.orderItem.findMany({ where: { order: { status: "PAID", paidAt: { gte: since } } }, select: { commission: true, unitPrice: true, quantity: true, orderId: true, order: { select: { paidAt: true } } } }),
    prisma.order.count({ where: { status: "PAID", paidAt: { gte: since } } }),
    prisma.orderItem.aggregate({ where: { order: { status: "PAID" } }, _sum: { commission: true, sellerEarning: true } }),
    prisma.seller.groupBy({ by: ["status"], _count: true }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    getSettings(),
    prisma.orderItem.groupBy({ by: ["sellerId"], where: { order: { status: "PAID", paidAt: { gte: since } } }, _sum: { commission: true, sellerEarning: true }, orderBy: { _sum: { sellerEarning: "desc" } }, take: 5 }),
  ]);
  const sellerNames = await prisma.seller.findMany({ where: { id: { in: topSellers.map((s) => s.sellerId) } }, select: { id: true, storeName: true } });
  const gmv = items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);
  const revenue = items.reduce((n, i) => n + i.commission, 0);
  const series = dailySeries(items.map((i) => ({ date: i.order.paidAt!, amount: i.commission, orderId: i.orderId })));
  const approved = sellers.find((s) => s.status === "APPROVED")?._count ?? 0;
  const pending = sellers.find((s) => s.status === "PENDING")?._count ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Platform revenue (30d)" value={formatMoney(revenue)} icon={<Percent className="h-4 w-4" />} hint={`All time ${formatMoney(gmvAll._sum.commission ?? 0)}`} />
        <StatCard label="GMV (30d)" value={formatMoney(gmv)} icon={<DollarSign className="h-4 w-4" />} hint={`Commission rate ${Math.round(settings.commissionRate * 100)}%`} />
        <StatCard label="Paid orders (30d)" value={String(orders)} icon={<ShoppingCart className="h-4 w-4" />} hint={orders ? `Avg. ${formatMoney(Math.round(gmv / orders))} per order` : undefined} />
        <StatCard label="Active sellers" value={String(approved)} icon={<Store className="h-4 w-4" />} hint={<><Link href="/admin/sellers?status=PENDING" className="font-medium text-brand-600">{pending} awaiting approval</Link> · {customers} customers</>} />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-6 xl:col-span-2">
          <h2 className="mb-4 font-semibold">Commission revenue, last 30 days</h2>
          <SalesChart data={series} label="Commission" />
        </div>
        <div className="card p-6">
          <h2 className="font-semibold">Top sellers (30d)</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {topSellers.map((s) => (
              <li key={s.sellerId} className="flex items-center justify-between gap-3">
                <span className="truncate">{sellerNames.find((n) => n.id === s.sellerId)?.storeName}</span>
                <span className="text-right">
                  <span className="block font-medium">{formatMoney((s._sum.sellerEarning ?? 0) + (s._sum.commission ?? 0))}</span>
                  <span className="text-xs text-slate-500">{formatMoney(s._sum.commission ?? 0)} fees</span>
                </span>
              </li>
            ))}
            {topSellers.length === 0 && <li className="text-slate-500">No sales yet.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
