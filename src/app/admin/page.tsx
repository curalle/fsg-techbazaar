import Link from "next/link";
import { CalendarCheck, DollarSign, Megaphone, Percent, ShoppingCart, Store, Ticket, UserRoundCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";
import { dailySeries, daysAgo } from "@/lib/analytics";
import { getSettings } from "@/lib/settings";
import { StatCard } from "@/components/stat-card";
import { SalesChart } from "@/components/sales-chart";
import { TodoStrip } from "@/components/todo-strip";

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
  const [pendingListings, pendingRiders, heldPayouts, voucher30, affiliate30, affEarned, affPaid, bookings30, posts7, activeVouchers, affiliates] = await Promise.all([
    prisma.product.count({ where: { status: "PENDING" } }),
    prisma.rider.count({ where: { status: "PENDING" } }),
    prisma.payout.count({ where: { status: { in: ["PENDING", "FAILED"] } } }),
    prisma.order.aggregate({ where: { status: "PAID", paidAt: { gte: since }, voucherId: { not: null } }, _sum: { discount: true, shippingDiscount: true }, _count: true }),
    prisma.order.aggregate({ where: { status: "PAID", paidAt: { gte: since }, affiliateId: { not: null } }, _sum: { total: true }, _count: true }),
    prisma.orderItem.aggregate({ where: { order: { status: "PAID", affiliateId: { not: null } } }, _sum: { affiliateCommission: true } }),
    prisma.affiliatePayout.aggregate({ _sum: { amount: true } }),
    prisma.booking.groupBy({ by: ["status"], where: { createdAt: { gte: since } }, _count: true }),
    prisma.post.count({ where: { hidden: false, createdAt: { gte: daysAgo(7) } } }),
    prisma.voucher.count({ where: { active: true } }),
    prisma.affiliate.count({ where: { status: "ACTIVE" } }),
  ]);
  const voucherCost = (voucher30._sum.discount ?? 0) + (voucher30._sum.shippingDiscount ?? 0);
  const affiliateOwed = (affEarned._sum.affiliateCommission ?? 0) - (affPaid._sum.amount ?? 0);
  const bookingTotal = bookings30.reduce((n, b) => n + b._count, 0);
  const bookingsDone = bookings30.find((b) => b.status === "COMPLETED")?._count ?? 0;
  const sellerNames = await prisma.seller.findMany({ where: { id: { in: topSellers.map((s) => s.sellerId) } }, select: { id: true, storeName: true } });
  const gmv = items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);
  const revenue = items.reduce((n, i) => n + i.commission, 0);
  const series = dailySeries(items.map((i) => ({ date: i.order.paidAt!, amount: i.commission, orderId: i.orderId })));
  const approved = sellers.find((s) => s.status === "APPROVED")?._count ?? 0;
  const pending = sellers.find((s) => s.status === "PENDING")?._count ?? 0;

  return (
    <div className="space-y-6">
      <TodoStrip
        items={[
          { href: "/admin/products?status=PENDING", label: "Listings to approve", count: pendingListings },
          { href: "/admin/sellers?status=PENDING", label: "Sellers to approve", count: pending },
          { href: "/admin/riders?status=PENDING", label: "Riders to approve", count: pendingRiders },
          { href: "/admin/payouts", label: "Seller payouts held", count: heldPayouts },
          { href: "/admin/affiliates", label: "Owed to Siswapreneurs", count: affiliateOwed, display: formatMoney(affiliateOwed), tone: "info" },
          { href: "/admin/board", label: "Board posts this week", count: posts7, tone: "info" },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Platform revenue (30d)" value={formatMoney(revenue)} icon={<Percent className="h-4 w-4" />} hint={`All time ${formatMoney(gmvAll._sum.commission ?? 0)}`} />
        <StatCard label="GMV (30d)" value={formatMoney(gmv)} icon={<DollarSign className="h-4 w-4" />} hint={`Commission rate ${Math.round(settings.commissionRate * 100)}%`} />
        <StatCard label="Paid orders (30d)" value={String(orders)} icon={<ShoppingCart className="h-4 w-4" />} hint={orders ? `Avg. ${formatMoney(Math.round(gmv / orders))} per order` : undefined} />
        <StatCard label="Active sellers" value={String(approved)} icon={<Store className="h-4 w-4" />} hint={<><Link href="/admin/sellers?status=PENDING" className="font-medium text-brand-600">{pending} awaiting approval</Link> · {customers} customers</>} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Voucher cost (30d)" value={formatMoney(voucherCost)} icon={<Ticket className="h-4 w-4" />} hint={<><Link href="/admin/vouchers" className="font-medium text-brand-600">{activeVouchers} active vouchers</Link> · used {voucher30._count}×</>} />
        <StatCard label="Siswapreneur sales (30d)" value={formatMoney(affiliate30._sum.total ?? 0)} icon={<UserRoundCheck className="h-4 w-4" />} hint={`${affiliate30._count} orders · ${affiliates} active codes`} />
        <StatCard label="Service bookings (30d)" value={String(bookingTotal)} icon={<CalendarCheck className="h-4 w-4" />} hint={`${bookingsDone} completed`} />
        <StatCard label="Net revenue (30d)" value={formatMoney(revenue - voucherCost)} icon={<Megaphone className="h-4 w-4" />} hint="Commission minus vouchers" />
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
