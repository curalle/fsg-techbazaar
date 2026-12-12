import { CheckCircle2, CreditCard } from "lucide-react";
import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { getSettings } from "@/lib/settings";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { ConnectStripeButton } from "@/components/seller/connect-stripe-button";
import { BankDetailsForm } from "@/components/seller/bank-details-form";
import { autoPayouts } from "@/lib/payments";

export default async function PayoutsPage({ searchParams }: { searchParams: Promise<{ connected?: string }> }) {
  let { seller } = await requireSeller();
  const sp = await searchParams;

  // Coming back from Stripe onboarding: refresh capability status straight away.
  if (sp.connected && seller.stripeAccountId && isStripeConfigured()) {
    try {
      const acct = await getStripe().accounts.retrieve(seller.stripeAccountId);
      seller = await prisma.seller.update({ where: { id: seller.id }, data: { payoutsEnabled: Boolean(acct.charges_enabled && acct.payouts_enabled) } });
    } catch {}
  }

  const [settings, paid, pending, failed, history] = await Promise.all([
    getSettings(),
    prisma.payout.aggregate({ where: { sellerId: seller.id, status: "PAID" }, _sum: { amount: true } }),
    prisma.payout.aggregate({ where: { sellerId: seller.id, status: "PENDING" }, _sum: { amount: true } }),
    prisma.payout.aggregate({ where: { sellerId: seller.id, status: "FAILED" }, _sum: { amount: true } }),
    prisma.payout.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: "desc" }, take: 50, include: { order: { select: { number: true } } } }),
  ]);

  const auto = autoPayouts();
  const hasBank = Boolean(seller.bankAccountNo);
  return (
    <div className="space-y-6">
      {!auto ? (
        <div className="card space-y-4 p-6">
          <div className="flex items-start gap-4">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${hasBank ? "bg-emerald-100 text-emerald-600" : "bg-brand-50 text-brand-600"}`}>
              {hasBank ? <CheckCircle2 className="h-6 w-6" /> : <CreditCard className="h-6 w-6" />}
            </span>
            <div>
              <h2 className="font-semibold">{hasBank ? "Your bank account is set" : "Add your bank account to get paid"}</h2>
              <p className="text-sm text-slate-500">
                Buyers pay through Billplz. After each paid order, the admin transfers your share to this account. The platform commission is {Math.round(settings.commissionRate * 100)}%.
              </p>
            </div>
          </div>
          <BankDetailsForm bank={{ bankName: seller.bankName ?? "", bankAccountName: seller.bankAccountName ?? "", bankAccountNo: seller.bankAccountNo ?? "" }} />
        </div>
      ) : (
      <div className="card flex flex-wrap items-center gap-5 p-6">
        <span className={`grid h-12 w-12 place-items-center rounded-xl ${seller.payoutsEnabled ? "bg-emerald-100 text-emerald-600" : "bg-brand-50 text-brand-600"}`}>
          {seller.payoutsEnabled ? <CheckCircle2 className="h-6 w-6" /> : <CreditCard className="h-6 w-6" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{seller.payoutsEnabled ? "Stripe payouts are active" : "Connect Stripe to get paid"}</h2>
          <p className="text-sm text-slate-500">
            {seller.payoutsEnabled
              ? `Your share of every order is transferred automatically. The platform commission is ${Math.round(settings.commissionRate * 100)}%.`
              : "We use Stripe Connect to send your earnings to your bank account. Setup takes about 5 minutes."}
          </p>
          {seller.stripeAccountId && <p className="mt-1 font-mono text-xs text-slate-400">{seller.stripeAccountId}</p>}
        </div>
        <ConnectStripeButton connected={seller.payoutsEnabled} started={Boolean(seller.stripeAccountId)} />
      </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Paid out" value={formatMoney(paid._sum.amount ?? 0)} hint={auto ? "Transferred to your Stripe account" : "Transferred to your bank"} />
        <StatCard label="Pending" value={formatMoney(pending._sum.amount ?? 0)} hint={auto ? "Waiting for Stripe setup or manual payout" : "The admin will transfer these soon"} />
        <StatCard label="Failed" value={formatMoney(failed._sum.amount ?? 0)} hint="Our team will retry these" />
      </div>

      <div className="card overflow-x-auto">
        <div className="px-6 py-4"><h2 className="font-semibold">Payout history</h2></div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-6 py-3">Date</th><th className="px-6 py-3">Order</th><th className="px-6 py-3">Status</th><th className="px-6 py-3">Reference</th><th className="px-6 py-3 text-right">Amount</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {history.map((p) => (
              <tr key={p.id}>
                <td className="px-6 py-3">{formatDate(p.createdAt)}</td>
                <td className="px-6 py-3">{p.order ? `#${p.order.number}` : "—"}</td>
                <td className="px-6 py-3"><StatusBadge status={p.status} /></td>
                <td className="max-w-xs truncate px-6 py-3 text-xs text-slate-500" title={p.note ?? undefined}>{p.stripeTransferId ?? p.note ?? "—"}</td>
                <td className="px-6 py-3 text-right font-medium">{formatMoney(p.amount, p.currency)}</td>
              </tr>
            ))}
            {history.length === 0 && <tr><td colSpan={5} className="px-6 py-10 text-center text-slate-500">No payouts yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
