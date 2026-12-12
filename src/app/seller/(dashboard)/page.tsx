import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Package, ShoppingCart, TrendingUp, Wallet } from "lucide-react";
import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { dailySeries, daysAgo } from "@/lib/analytics";
import { StatCard } from "@/components/stat-card";
import { OrdersBarChart, SalesChart } from "@/components/sales-chart";
import { StatusBadge } from "@/components/status-badge";
import { TodoStrip } from "@/components/todo-strip";
import { formatSlot } from "@/lib/booking";
import { autoPayouts } from "@/lib/payments";

export const metadata: Metadata = { title: "Seller dashboard" };

export default async function SellerOverview() {
  const { seller } = await requireSeller();
  const since = daysAgo(30);
  const prevSince = daysAgo(60);
  const paidItem = { sellerId: seller.id, order: { status: "PAID" as const } };

  const [items30, prev30, productCount, lowStock, toShip, recent, top, pendingPayout] = await Promise.all([
    prisma.orderItem.findMany({ where: { ...paidItem, order: { status: "PAID", paidAt: { gte: since } } }, select: { sellerEarning: true, unitPrice: true, quantity: true, orderId: true, order: { select: { paidAt: true } } } }),
    prisma.orderItem.aggregate({ where: { ...paidItem, order: { status: "PAID", paidAt: { gte: prevSince, lt: since } } }, _sum: { sellerEarning: true } }),
    prisma.product.count({ where: { sellerId: seller.id, status: "ACTIVE" } }),
    prisma.product.findMany({ where: { sellerId: seller.id, status: "ACTIVE", stock: { lt: 5 } }, take: 5, orderBy: { stock: "asc" } }),
    prisma.orderItem.count({ where: { sellerId: seller.id, fulfillmentStatus: "PAID" } }),
    prisma.orderItem.findMany({ where: paidItem, orderBy: { order: { paidAt: "desc" } }, take: 6, include: { order: { select: { number: true, paidAt: true, shippingName: true } } } }),
    prisma.orderItem.groupBy({ by: ["productId", "title"], where: { ...paidItem, order: { status: "PAID", paidAt: { gte: since } } }, _sum: { quantity: true, sellerEarning: true }, orderBy: { _sum: { sellerEarning: "desc" } }, take: 5 }),
    prisma.payout.aggregate({ where: { sellerId: seller.id, status: { in: ["PENDING", "FAILED"] } }, _sum: { amount: true } }),
  ]);

  const [bookingRequests, upcoming, waitingListings, rejected, affiliateSales, postage30] = await Promise.all([
    prisma.booking.count({ where: { sellerId: seller.id, status: "PENDING" } }),
    prisma.booking.findMany({ where: { sellerId: seller.id, status: "CONFIRMED", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, take: 5, include: { product: { select: { title: true } }, customer: { select: { name: true } } } }),
    prisma.product.count({ where: { sellerId: seller.id, status: "PENDING" } }),
    prisma.product.count({ where: { sellerId: seller.id, status: "REJECTED" } }),
    prisma.orderItem.aggregate({ where: { ...paidItem, affiliateCommission: { gt: 0 }, order: { status: "PAID", paidAt: { gte: since } } }, _sum: { affiliateCommission: true, quantity: true } }),
    prisma.orderItem.aggregate({ where: { ...paidItem, order: { status: "PAID", paidAt: { gte: since } } }, _sum: { shippingShare: true } }),
  ]);
  const series = dailySeries(items30.map((i) => ({ date: i.order.paidAt!, amount: i.sellerEarning, orderId: i.orderId })));
  const earnings = items30.reduce((n, i) => n + i.sellerEarning, 0);
  const gross = items30.reduce((n, i) => n + i.unitPrice * i.quantity, 0);
  const orders = new Set(items30.map((i) => i.orderId)).size;
  const prev = prev30._sum.sellerEarning ?? 0;
  const change = prev ? Math.round(((earnings - prev) / prev) * 100) : null;

  const auto = autoPayouts();
  return (
    <div className="space-y-6">
      {(auto ? !seller.payoutsEnabled : !seller.bankAccountNo) && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <AlertTriangle className="h-5 w-5" />
          <p className="flex-1">{auto ? "Connect your Stripe account so your earnings are paid out automatically after each order." : "Add your bank account so the admin can pay you after each order."}</p>
          <Link href="/seller/payouts" className="btn bg-amber-500 px-4 py-2 text-white hover:bg-amber-600">Set up payouts</Link>
        </div>
      )}
      <TodoStrip
        items={[
          { href: "/seller/orders", label: "Orders to ship", count: toShip },
          { href: "/seller/bookings", label: "Bookings to confirm", count: bookingRequests },
          { href: "/seller/bookings?tab=UPCOMING", label: "Upcoming appointments", count: upcoming.length, tone: "info" },
          { href: "/seller/products?status=PENDING", label: "Listings in review", count: waitingListings, tone: "info" },
          { href: "/seller/products?status=REJECTED", label: "Listings rejected", count: rejected },
          { href: "/seller/products", label: "Low on stock", count: lowStock.length },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Earnings (30 days)" value={formatMoney(earnings)} icon={<TrendingUp className="h-4 w-4" />}
          hint={change === null ? `Gross sales ${formatMoney(gross)}` : <span className={change >= 0 ? "text-emerald-600" : "text-rose-600"}>{change >= 0 ? "▲" : "▼"} {Math.abs(change)}% vs previous 30 days</span>} />
        <StatCard label="Orders (30 days)" value={String(orders)} icon={<ShoppingCart className="h-4 w-4" />} hint={`${toShip} waiting to ship`} />
        <StatCard label="Live listings" value={String(productCount)} icon={<Package className="h-4 w-4" />} hint={`Postage collected ${formatMoney(postage30._sum.shippingShare ?? 0)} (30d)`} />
        <StatCard label="Pending payouts" value={formatMoney(pendingPayout._sum.amount ?? 0)} icon={<Wallet className="h-4 w-4" />} hint={affiliateSales._sum.quantity ? `${affiliateSales._sum.quantity} sold via Siswapreneurs (${formatMoney(affiliateSales._sum.affiliateCommission ?? 0)} commission)` : auto ? "Held until Stripe is connected" : "The admin transfers these to your bank"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Earnings, last 30 days</h2>
            <span className="text-xs text-slate-500">Net of platform commission</span>
          </div>
          <SalesChart data={series} label="Earnings" />
        </div>
        <div className="card p-6">
          <h2 className="mb-4 font-semibold">Orders per day</h2>
          <OrdersBarChart data={series} />
          <h3 className="mb-2 mt-6 text-sm font-semibold">Top products</h3>
          <ul className="space-y-2 text-sm">
            {top.length === 0 && <li className="text-slate-500">No sales yet.</li>}
            {top.map((t) => (
              <li key={t.productId} className="flex justify-between gap-3">
                <span className="truncate">{t.title}</span>
                <span className="shrink-0 font-medium">{t._sum.quantity} sold</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between px-6 py-4">
            <h2 className="font-semibold">Recent orders</h2>
            <Link href="/seller/orders" className="text-sm font-medium text-brand-600">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-6 py-3">Order</th><th className="px-6 py-3">Item</th><th className="px-6 py-3">Date</th><th className="px-6 py-3">Status</th><th className="px-6 py-3 text-right">Earning</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((i) => (
                  <tr key={i.id}>
                    <td className="px-6 py-3 font-medium">#{i.order.number}</td>
                    <td className="max-w-[16rem] truncate px-6 py-3">{i.title} × {i.quantity}</td>
                    <td className="px-6 py-3 text-slate-500">{i.order.paidAt ? formatDate(i.order.paidAt) : "—"}</td>
                    <td className="px-6 py-3"><StatusBadge status={i.fulfillmentStatus} /></td>
                    <td className="px-6 py-3 text-right font-medium">{formatMoney(i.sellerEarning)}</td>
                  </tr>
                ))}
                {recent.length === 0 && <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">No orders yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-semibold">Upcoming appointments</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {upcoming.length === 0 && <li className="text-slate-500">No confirmed appointments coming up.</li>}
            {upcoming.map((b) => (
              <li key={b.id}>
                <p className="font-medium">{formatSlot(b.startsAt)}</p>
                <p className="truncate text-xs text-slate-500">{b.product.title} · {b.customer.name}</p>
              </li>
            ))}
          </ul>
          <h2 className="mt-6 font-semibold">Low stock</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {lowStock.length === 0 && <li className="text-slate-500">All products are well stocked.</li>}
            {lowStock.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <Link href={`/seller/products/${p.id}`} className="truncate hover:text-brand-600">{p.title}</Link>
                <span className={`badge ${p.stock === 0 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"}`}>{p.stock} left</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
