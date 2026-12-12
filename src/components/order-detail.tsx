import type { Order, OrderItem } from "@prisma/client";
import { formatDate, formatMoney } from "@/lib/format";
import { OrderTimeline } from "./order-timeline";

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  PAID: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-rose-100 text-rose-700",
  REFUNDED: "bg-slate-200 text-slate-700",
};

export function OrderDetail({ order }: { order: Order & { items: OrderItem[] } }) {
  const addr = order.shippingAddress as Record<string, string | null> | null;
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-6 py-4">
        <div>
          <p className="font-semibold">Order #{order.number}</p>
          <p className="text-xs text-slate-500">Placed {formatDate(order.createdAt)}</p>
        </div>
        <span className={`badge ${STATUS_STYLE[order.status]}`}>{order.status}</span>
      </div>
      <ul className="divide-y divide-slate-100">
        {order.items.map((i) => (
          <li key={i.id} className="space-y-4 px-6 py-5">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {i.image && <img src={i.image} alt="" className="h-16 w-16 rounded-lg object-cover" />}
              <div className="flex-1 text-sm">
                <p className="font-medium">{i.title}</p>
                <p className="text-slate-500">{i.variantName ? `${i.variantName} · ` : ""}Qty {i.quantity}</p>
                {i.trackingNumber && (
                  <p className="mt-1 text-xs text-slate-600">Tracking: <b>{i.carrier ?? "Courier"}</b> {i.trackingNumber}</p>
                )}
              </div>
              <p className="text-sm font-semibold">{formatMoney(i.unitPrice * i.quantity, order.currency)}</p>
            </div>
            {order.status !== "CANCELLED" && <OrderTimeline status={i.fulfillmentStatus} />}
          </li>
        ))}
      </ul>
      <div className="grid gap-6 border-t border-slate-100 px-6 py-5 text-sm sm:grid-cols-2">
        <div>
          <p className="font-semibold">{order.deliveryMethod === "PICKUP" ? "Campus pickup" : "Shipping to"}</p>
          {order.deliveryMethod === "PICKUP" ? (
            <p className="mt-1 text-slate-600">The seller will contact you to arrange a meet-up on campus.</p>
          ) : addr ? (
            <p className="mt-1 text-slate-600">
              {order.shippingName}<br />
              {[addr.line1, addr.line2].filter(Boolean).join(", ")}<br />
              {[addr.postal_code, addr.city, addr.state].filter(Boolean).join(" ")}{addr.country ? `, ${addr.country}` : ""}
              {addr.phone && <><br />{addr.phone}</>}
            </p>
          ) : (
            <p className="mt-1 text-slate-500">Collected at checkout</p>
          )}
        </div>
        <dl className="space-y-1">
          <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatMoney(order.subtotal, order.currency)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">{order.deliveryMethod === "PICKUP" ? "Pickup" : "Postage"}</dt><dd>{order.shipping ? formatMoney(order.shipping, order.currency) : "Free"}</dd></div>
          {order.shippingDiscount > 0 && <div className="flex justify-between text-emerald-700"><dt>Postage voucher</dt><dd>−{formatMoney(order.shippingDiscount, order.currency)}</dd></div>}
          {order.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Voucher</dt><dd>−{formatMoney(order.discount, order.currency)}</dd></div>}
          <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatMoney(order.total, order.currency)}</dd></div>
        </dl>
      </div>
    </div>
  );
}
