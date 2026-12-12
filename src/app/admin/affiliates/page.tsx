import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { payAffiliate, setAffiliateStatus } from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/action-form";
import { StatusBadge } from "@/components/status-badge";

export default async function AdminAffiliates() {
  const affiliates = await prisma.affiliate.findMany({ orderBy: { createdAt: "desc" }, include: { user: { select: { name: true, email: true } } } });
  const ids = affiliates.map((a) => a.id);
  const [earned, paid, orders] = await Promise.all([
    prisma.orderItem.groupBy({ by: ["orderId"], where: { order: { affiliateId: { in: ids }, status: "PAID" } }, _sum: { affiliateCommission: true } }),
    prisma.affiliatePayout.groupBy({ by: ["affiliateId"], where: { affiliateId: { in: ids } }, _sum: { amount: true } }),
    prisma.order.findMany({ where: { affiliateId: { in: ids }, status: "PAID" }, select: { id: true, affiliateId: true, total: true } }),
  ]);
  const byOrder = new Map(earned.map((e) => [e.orderId, e._sum.affiliateCommission ?? 0]));
  const stats = new Map<string, { orders: number; sales: number; earned: number; paid: number }>();
  for (const a of affiliates) stats.set(a.id, { orders: 0, sales: 0, earned: 0, paid: 0 });
  for (const o of orders) {
    const s = stats.get(o.affiliateId!)!;
    s.orders++;
    s.sales += o.total;
    s.earned += byOrder.get(o.id) ?? 0;
  }
  for (const p of paid) stats.get(p.affiliateId)!.paid = p._sum.amount ?? 0;
  const owed = [...stats.values()].reduce((n, s) => n + s.earned - s.paid, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card p-5"><p className="text-sm text-slate-500">Siswapreneurs</p><p className="mt-1 text-2xl font-bold">{affiliates.length}</p></div>
        <div className="card p-5"><p className="text-sm text-slate-500">Orders via codes</p><p className="mt-1 text-2xl font-bold">{orders.length}</p></div>
        <div className="card p-5"><p className="text-sm text-slate-500">Sales via codes</p><p className="mt-1 text-2xl font-bold">{formatMoney(orders.reduce((n, o) => n + o.total, 0))}</p></div>
        <div className="card p-5"><p className="text-sm text-slate-500">Balance to pay out</p><p className="mt-1 text-2xl font-bold text-accent-600">{formatMoney(owed)}</p></div>
      </div>
      <p className="text-sm text-slate-500">Commission is already deducted from the seller&apos;s share, so the platform holds it. Pay each Siswapreneur by bank transfer, then record it here.</p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {affiliates.map((a) => {
          const s = stats.get(a.id)!;
          const balance = s.earned - s.paid;
          return (
            <div key={a.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-lg font-bold">{a.code}</p>
                  <p className="text-sm">{a.user.name} <span className="text-slate-500">· {a.user.email}</span></p>
                  <p className="text-xs text-slate-500">Joined {formatDate(a.createdAt)}{a.phone ? ` · ${a.phone}` : ""}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <dl className="mt-4 grid grid-cols-4 gap-2 text-center text-sm">
                <div className="rounded-xl bg-slate-50 p-2"><dt className="text-xs text-slate-500">Clicks</dt><dd className="font-semibold">{a.clicks}</dd></div>
                <div className="rounded-xl bg-slate-50 p-2"><dt className="text-xs text-slate-500">Orders</dt><dd className="font-semibold">{s.orders}</dd></div>
                <div className="rounded-xl bg-slate-50 p-2"><dt className="text-xs text-slate-500">Earned</dt><dd className="font-semibold">{formatMoney(s.earned)}</dd></div>
                <div className="rounded-xl bg-amber-50 p-2"><dt className="text-xs text-amber-700">Balance</dt><dd className="font-semibold">{formatMoney(balance)}</dd></div>
              </dl>
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><span className="font-medium">Bank:</span> {a.bankInfo || "Not added yet"}</p>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                {balance > 0 ? (
                  <ActionForm action={payAffiliate} submitLabel="Record payout" buttonClass="btn-primary px-4 py-2" className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <input name="amount" type="number" step="0.01" min="0.01" max={balance / 100} defaultValue={(balance / 100).toFixed(2)} aria-label="Amount in RM" className="input w-28 py-2" />
                    <input name="note" placeholder="Reference (optional)" aria-label="Reference" className="input w-40 py-2" />
                  </ActionForm>
                ) : <span className="text-sm text-slate-500">Nothing to pay right now.</span>}
                <form action={setAffiliateStatus}>
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="status" value={a.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} />
                  <button className="btn-secondary px-3 py-2 text-xs">{a.status === "ACTIVE" ? "Suspend code" : "Reactivate"}</button>
                </form>
              </div>
            </div>
          );
        })}
        {affiliates.length === 0 && <p className="card col-span-full p-10 text-center text-slate-500">No Siswapreneurs yet.</p>}
      </div>
    </div>
  );
}
