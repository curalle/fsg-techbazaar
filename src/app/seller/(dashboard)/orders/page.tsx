import Link from "next/link";
import type { FulfillmentStatus } from "@prisma/client";
import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { updateFulfillment } from "@/app/actions/seller";

const TABS: { key: FulfillmentStatus | "ALL"; label: string }[] = [
  { key: "PAID", label: "To ship" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "ALL", label: "All" },
];

export default async function SellerOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { seller } = await requireSeller();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.status)?.key ?? "PAID";
  const [items, counts] = await Promise.all([
    prisma.orderItem.findMany({
      where: { sellerId: seller.id, order: { status: { in: ["PAID", "REFUNDED"] } }, ...(tab !== "ALL" && { fulfillmentStatus: tab }) },
      orderBy: { order: { paidAt: "desc" } },
      include: { order: true },
      take: 100,
    }),
    prisma.orderItem.groupBy({ by: ["fulfillmentStatus"], where: { sellerId: seller.id, order: { status: "PAID" } }, _count: true }),
  ]);
  const countOf = (k: string) => counts.find((c) => c.fulfillmentStatus === k)?._count ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={`/seller/orders?status=${t.key}`}
            className={`chip ${tab === t.key ? "chip-active" : ""}`}>
            {t.label}{t.key !== "ALL" && <span className="ml-1.5 opacity-70">{countOf(t.key)}</span>}
          </Link>
        ))}
      </div>

      <ul className="space-y-4">
        {items.length === 0 && <li className="card p-12 text-center text-slate-500">No orders in this view.</li>}
        {items.map((i) => {
          const addr = i.order.shippingAddress as Record<string, string | null> | null;
          return (
            <li key={i.id} className="card p-5">
              <div className="flex flex-wrap items-start gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image && <img src={i.image} alt="" className="h-16 w-16 rounded-lg object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">Order #{i.order.number}</p>
                    <StatusBadge status={i.order.status === "REFUNDED" ? "REFUNDED" : i.fulfillmentStatus} label={i.fulfillmentStatus === "PAID" ? "To ship" : undefined} />
                    <span className="text-xs text-slate-500">{i.order.paidAt && formatDate(i.order.paidAt)}</span>
                  </div>
                  <p className="mt-1 text-sm">{i.title}{i.variantName && ` · ${i.variantName}`} × {i.quantity}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {i.order.deliveryMethod === "PICKUP" ? (
                      <span className="badge mr-1 bg-violet-100 text-violet-800">Campus pickup</span>
                    ) : (
                      <span className="badge mr-1 bg-sky-100 text-sky-800">Postage</span>
                    )}
                    {i.order.shippingName ?? i.order.email}
                    {addr && i.order.deliveryMethod !== "PICKUP" && ` · ${[addr.line1, addr.line2, addr.postal_code, addr.city, addr.state].filter(Boolean).join(", ")}`}
                    {addr?.phone && <> · <a href={`tel:${addr.phone}`} className="font-medium text-brand-600">{addr.phone}</a></>}
                  </p>
                  {i.trackingNumber && <p className="mt-1 text-xs text-slate-600">Tracking: {i.carrier} {i.trackingNumber}</p>}
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">{formatMoney(i.sellerEarning)}</p>
                  <p className="text-xs text-slate-500">
                    {formatMoney(i.unitPrice * i.quantity)} − {formatMoney(i.commission)} fee
                    {i.affiliateCommission > 0 && <> − {formatMoney(i.affiliateCommission)} Siswapreneur</>}
                    {i.shippingShare > 0 && <> + {formatMoney(i.shippingShare)} postage</>}
                  </p>
                </div>
              </div>
              {i.order.status === "PAID" && i.fulfillmentStatus === "PAID" && i.order.deliveryMethod === "PICKUP" && (
                <form action={updateFulfillment} className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <input type="hidden" name="itemId" value={i.id} />
                  <input type="hidden" name="action" value="deliver" />
                  <p className="text-sm text-slate-600">Arrange a meet-up on campus with the buyer ({i.order.email}).</p>
                  <button className="btn-primary">Mark as collected</button>
                </form>
              )}
              {i.order.status === "PAID" && i.fulfillmentStatus === "PAID" && i.order.deliveryMethod !== "PICKUP" && (
                <form action={updateFulfillment} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_1.5fr_auto]">
                  <input type="hidden" name="itemId" value={i.id} />
                  <input type="hidden" name="action" value="ship" />
                  <select name="carrier" className="input py-2" aria-label="Courier">
                    {["J&T Express", "Pos Laju", "DHL eCommerce", "Ninja Van", "GDex", "City-Link"].map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <input name="trackingNumber" required placeholder="Tracking number" className="input py-2" aria-label="Tracking number" />
                  <button className="btn-primary">Mark as shipped</button>
                </form>
              )}
              {i.order.status === "PAID" && i.fulfillmentStatus === "SHIPPED" && (
                <form action={updateFulfillment} className="mt-4 flex justify-end border-t border-slate-100 pt-4">
                  <input type="hidden" name="itemId" value={i.id} />
                  <input type="hidden" name="action" value="deliver" />
                  <button className="btn-secondary">Mark as delivered</button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
