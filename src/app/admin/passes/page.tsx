import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { formatDate, formatMoney } from "@/lib/format";
import { freeUntil, PASS_LABEL, passStatus } from "@/lib/passes";
import { billplzConfigured } from "@/lib/payments/billplz";
import { recordManualPass, updateListingFees } from "@/app/actions/passes";
import { ActionForm } from "@/components/forms/action-form";
import { StatCard } from "@/components/stat-card";

export const metadata: Metadata = { title: "Listing fees" };

const myDate = (d: Date) => new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10);

export default async function AdminPasses() {
  const settings = await getSettings();
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 8 * 3600e3);
  const [payments, thisMonth, allTime, sellers, riders] = await Promise.all([
    prisma.listingPass.findMany({ where: { status: "PAID" }, orderBy: { paidAt: "desc" }, take: 50, include: { user: { select: { name: true, email: true } } } }),
    prisma.listingPass.aggregate({ where: { status: "PAID", paidAt: { gte: monthStart } }, _sum: { amount: true } }),
    prisma.listingPass.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
    prisma.seller.findMany({
      where: { status: "APPROVED", products: { some: { type: "SERVICE", status: { in: ["ACTIVE", "PENDING"] } } } },
      select: { id: true, storeName: true, servicePassUntil: true, user: { select: { email: true } } },
      orderBy: { storeName: "asc" },
    }),
    prisma.rider.findMany({ where: { status: "APPROVED" }, select: { id: true, name: true, passUntil: true, user: { select: { email: true } } }, orderBy: { name: "asc" } }),
  ]);
  const people = [
    ...sellers.map((s) => ({ id: s.id, kind: "SERVICE" as const, name: s.storeName, email: s.user.email, st: passStatus(s.servicePassUntil, settings) })),
    ...riders.map((r) => ({ id: r.id, kind: "RIDER" as const, name: r.name, email: r.user.email, st: passStatus(r.passUntil, settings) })),
  ].sort((a, b) => a.st.until.getTime() - b.st.until.getTime());
  const hidden = people.filter((p) => !p.st.listed).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Collected this month" value={formatMoney(thisMonth._sum.amount ?? 0)} hint="Services and SiswaRunner fees" />
        <StatCard label="Collected all time" value={formatMoney(allTime._sum.amount ?? 0)} hint="Since fees started" />
        <StatCard label="Hidden for non-payment" value={String(hidden)} hint={`${people.length} service sellers and riders in total`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-semibold">Monthly fees</h2>
          <p className="mt-1 text-sm text-slate-500">
            Service sellers and SiswaRunner riders pay a flat monthly fee instead of a commission, because their customers pay them directly.
            Unpaid services and riders are hidden. {billplzConfigured() ? "Online payment (Billplz) is on." : "Billplz isn't set up yet, so only payments you record below work."}
          </p>
          <ActionForm action={updateListingFees} submitLabel="Save fees" className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="serviceFee" className="label">Services, per month (RM)</label>
                <input id="serviceFee" name="serviceFee" type="number" min={0} step={0.5} defaultValue={settings.serviceFeeMonthly / 100} className="input" />
              </div>
              <div>
                <label htmlFor="riderFee" className="label">SiswaRunner, per month (RM)</label>
                <input id="riderFee" name="riderFee" type="number" min={0} step={0.5} defaultValue={settings.riderFeeMonthly / 100} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="freeUntil" className="label">Free for everyone until</label>
                <input id="freeUntil" name="freeUntil" type="date" required defaultValue={myDate(freeUntil(settings))} className="input" />
                <p className="mt-1 text-xs text-slate-500">Launch promo. Fees start on this date (Malaysia time).</p>
              </div>
            </div>
          </ActionForm>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold">Record a cash or bank payment</h2>
          <p className="mt-1 text-sm text-slate-500">For sellers or riders who paid you directly. Their listing is extended straight away and they get a receipt by email.</p>
          <ActionForm action={recordManualPass} submitLabel="Record payment" reset className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="email" className="label">Member&apos;s email</label>
                <input id="email" name="email" type="email" required className="input" list="pass-people" />
                <datalist id="pass-people">{people.map((p) => <option key={`${p.kind}${p.id}`} value={p.email}>{p.name}</option>)}</datalist>
              </div>
              <div>
                <label htmlFor="kind" className="label">For</label>
                <select id="kind" name="kind" className="input">
                  <option value="SERVICE">Services</option>
                  <option value="RIDER">SiswaRunner</option>
                </select>
              </div>
              <div>
                <label htmlFor="months" className="label">Months</label>
                <input id="months" name="months" type="number" min={1} max={12} defaultValue={1} required className="input" />
              </div>
              <div>
                <label htmlFor="amount" className="label">Amount received (RM)</label>
                <input id="amount" name="amount" type="number" min={0} step={0.5} required className="input" />
              </div>
              <div>
                <label htmlFor="note" className="label">Note (optional)</label>
                <input id="note" name="note" maxLength={200} className="input" placeholder="e.g. Cash at FSG office" />
              </div>
            </div>
          </ActionForm>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <div className="px-6 py-4"><h2 className="font-semibold">Service sellers and riders</h2></div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-6 py-3">Name</th><th className="px-6 py-3">Type</th><th className="px-6 py-3">Email</th><th className="px-6 py-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {people.map((p) => (
              <tr key={`${p.kind}${p.id}`}>
                <td className="px-6 py-3 font-medium">{p.name}</td>
                <td className="px-6 py-3">{p.kind === "SERVICE" ? "Services" : "SiswaRunner"}</td>
                <td className="px-6 py-3 text-slate-500">{p.email}</td>
                <td className={`px-6 py-3 ${p.st.listed ? "" : "font-medium text-rose-600"}`}>{p.st.text}</td>
              </tr>
            ))}
            {people.length === 0 && <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">No approved service sellers or riders yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card overflow-x-auto">
        <div className="px-6 py-4"><h2 className="font-semibold">Recent payments</h2></div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-6 py-3">Paid on</th><th className="px-6 py-3">Member</th><th className="px-6 py-3">For</th><th className="px-6 py-3">Period</th><th className="px-6 py-3">Method</th><th className="px-6 py-3 text-right">Amount</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((x) => (
              <tr key={x.id}>
                <td className="px-6 py-3">{formatDate(x.paidAt ?? x.createdAt)}</td>
                <td className="px-6 py-3"><span className="font-medium">{x.user.name}</span><br /><span className="text-xs text-slate-500">{x.user.email}</span></td>
                <td className="px-6 py-3">{PASS_LABEL[x.kind]}</td>
                <td className="px-6 py-3">{x.startsAt && x.endsAt ? `${formatDate(x.startsAt)} to ${formatDate(x.endsAt)}` : `${x.months} mo`}</td>
                <td className="px-6 py-3">{x.method === "manual" ? `Recorded${x.note ? `: ${x.note}` : ""}` : "Billplz"}</td>
                <td className="px-6 py-3 text-right">{formatMoney(x.amount)}</td>
              </tr>
            ))}
            {payments.length === 0 && <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">No payments yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
