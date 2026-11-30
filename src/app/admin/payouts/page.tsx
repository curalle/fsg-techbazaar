import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { settlePayout } from "@/app/actions/admin";

export default async function AdminPayouts() {
  const payouts = await prisma.payout.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    include: { seller: { select: { storeName: true, payoutsEnabled: true } }, order: { select: { number: true } } },
  });
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">Seller</th><th className="px-5 py-3">Order</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Note</th><th className="px-5 py-3 text-right">Amount</th><th className="px-5 py-3" /></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {payouts.map((p) => (
            <tr key={p.id}>
              <td className="px-5 py-3 text-slate-500">{formatDate(p.createdAt)}</td>
              <td className="px-5 py-3 font-medium">{p.seller.storeName}</td>
              <td className="px-5 py-3">{p.order ? `#${p.order.number}` : "—"}</td>
              <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
              <td className="max-w-xs truncate px-5 py-3 text-xs text-slate-500" title={p.note ?? undefined}>{p.stripeTransferId ?? p.note ?? "—"}</td>
              <td className="px-5 py-3 text-right font-medium">{formatMoney(p.amount, p.currency)}</td>
              <td className="px-5 py-3">
                {p.status !== "PAID" && (
                  <div className="flex justify-end gap-2">
                    {p.seller.payoutsEnabled && (
                      <form action={settlePayout}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="mode" value="retry" /><button className="btn-primary px-3 py-1.5 text-xs">Send via Stripe</button></form>
                    )}
                    <form action={settlePayout}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="mode" value="manual" /><button className="btn-secondary px-3 py-1.5 text-xs">Mark paid</button></form>
                  </div>
                )}
              </td>
            </tr>
          ))}
          {payouts.length === 0 && <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-500">No payouts yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
