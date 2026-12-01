import Link from "next/link";
import type { Voucher } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";
import { saveVoucher, toggleVoucher } from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/action-form";
import { StatusBadge } from "@/components/status-badge";

const day = (d: Date | null) => (d ? new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10) : "");
const describe = (v: Voucher) =>
  `${v.kind === "PERCENT" ? `${v.value}%` : formatMoney(v.value)} off ${v.type === "SHIPPING" ? "postage" : "the order"}` +
  (v.kind === "PERCENT" && v.maxDiscount ? ` (max ${formatMoney(v.maxDiscount)})` : "");

function state(v: Voucher) {
  const now = new Date();
  if (!v.active) return { s: "DRAFT", l: "Off" };
  if (v.expiresAt && v.expiresAt < now) return { s: "CANCELLED", l: "Expired" };
  if (v.startsAt && v.startsAt > now) return { s: "PENDING", l: "Scheduled" };
  if (v.usageLimit !== null && v.usedCount >= v.usageLimit) return { s: "REFUNDED", l: "Used up" };
  return { s: "ACTIVE", l: "Running" };
}

export default async function AdminVouchers({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const sp = await searchParams;
  const vouchers = await prisma.voucher.findMany({ orderBy: [{ active: "desc" }, { createdAt: "desc" }] });
  const totals = await prisma.order.groupBy({ by: ["voucherId"], where: { status: "PAID", voucherId: { not: null } }, _sum: { discount: true, shippingDiscount: true } });
  const given = new Map(totals.map((t) => [t.voucherId, (t._sum.discount ?? 0) + (t._sum.shippingDiscount ?? 0)]));
  const editing = vouchers.find((v) => v.id === sp.edit);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
      <section className="card overflow-hidden xl:col-span-3">
        <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">Vouchers</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="px-5 py-3">Code</th><th className="px-5 py-3">Gives</th><th className="px-5 py-3">Used</th><th className="px-5 py-3">Cost to platform</th><th className="px-5 py-3">Status</th><th className="px-5 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vouchers.map((v) => {
                const st = state(v);
                return (
                  <tr key={v.id} className={v.id === editing?.id ? "bg-brand-50/50" : undefined}>
                    <td className="px-5 py-3">
                      <p className="font-mono font-semibold">{v.code}</p>
                      <p className="text-xs text-slate-500">{v.type === "SHIPPING" ? "Postage voucher" : "Cash voucher"}{v.minSpend ? ` · min ${formatMoney(v.minSpend)}` : ""}</p>
                    </td>
                    <td className="px-5 py-3">
                      {describe(v)}
                      <p className="text-xs text-slate-500">{v.expiresAt ? `Until ${formatDate(v.expiresAt)}` : "No end date"}</p>
                    </td>
                    <td className="px-5 py-3 tabular-nums">{v.usedCount}{v.usageLimit !== null && ` / ${v.usageLimit}`}</td>
                    <td className="px-5 py-3 tabular-nums">{formatMoney(given.get(v.id) ?? 0)}</td>
                    <td className="px-5 py-3"><StatusBadge status={st.s} label={st.l} /></td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Link href={`/admin/vouchers?edit=${v.id}`} className="btn-secondary px-3 py-1.5 text-xs">Edit</Link>
                        <form action={toggleVoucher}>
                          <input type="hidden" name="id" value={v.id} />
                          <button className="btn-secondary px-3 py-1.5 text-xs">{v.active ? "Turn off" : "Turn on"}</button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {vouchers.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-500">No vouchers yet. Create one on the right.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-5 xl:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{editing ? `Edit ${editing.code}` : "New voucher"}</h2>
          {editing && <Link href="/admin/vouchers" className="text-sm text-brand-600">+ New instead</Link>}
        </div>
        <p className="mt-1 text-xs text-slate-500">Vouchers are paid for by the platform, so sellers still get their full share. Buyers must be signed in to use one.</p>
        <ActionForm key={editing?.id ?? "new"} action={saveVoucher} submitLabel={editing ? "Save voucher" : "Create voucher"} className="mt-4 space-y-4">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="code">Code</label>
              <input id="code" name="code" required defaultValue={editing?.code} className="input font-mono uppercase" placeholder="e.g. RAYA10" />
            </div>
            <div>
              <label className="label" htmlFor="type">Voucher type</label>
              <select id="type" name="type" defaultValue={editing?.type ?? "CASH"} className="input">
                <option value="CASH">Cash (off the items)</option>
                <option value="SHIPPING">Postage (off delivery)</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="kind">Discount</label>
              <select id="kind" name="kind" defaultValue={editing?.kind ?? "FIXED"} className="input">
                <option value="FIXED">Fixed amount (RM)</option>
                <option value="PERCENT">Percentage (%)</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="value">Value (RM or %)</label>
              <input id="value" name="value" type="number" step="0.01" min="0" required defaultValue={editing ? (editing.kind === "PERCENT" ? editing.value : editing.value / 100) : ""} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="maxDiscount">Max discount, RM (for %)</label>
              <input id="maxDiscount" name="maxDiscount" type="number" step="0.01" min="0" defaultValue={editing?.maxDiscount ? editing.maxDiscount / 100 : ""} className="input" placeholder="No cap" />
            </div>
            <div>
              <label className="label" htmlFor="minSpend">Minimum spend, RM</label>
              <input id="minSpend" name="minSpend" type="number" step="0.01" min="0" defaultValue={editing ? editing.minSpend / 100 : ""} className="input" placeholder="0" />
            </div>
            <div>
              <label className="label" htmlFor="usageLimit">Total uses allowed</label>
              <input id="usageLimit" name="usageLimit" type="number" min="1" defaultValue={editing?.usageLimit ?? ""} className="input" placeholder="Unlimited" />
            </div>
            <div>
              <label className="label" htmlFor="perUserLimit">Uses per student</label>
              <input id="perUserLimit" name="perUserLimit" type="number" min="1" defaultValue={editing?.perUserLimit ?? 1} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="startsAt">Starts (optional)</label>
              <input id="startsAt" name="startsAt" type="date" defaultValue={day(editing?.startsAt ?? null)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="expiresAt">Ends (optional)</label>
              <input id="expiresAt" name="expiresAt" type="date" defaultValue={day(editing?.expiresAt ?? null)} className="input" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="description">Note for buyers (optional)</label>
              <input id="description" name="description" defaultValue={editing?.description ?? ""} className="input" placeholder="e.g. RM5 off for new students" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={editing?.active ?? true} className="h-4 w-4 accent-brand-600" /> Voucher is on</label>
        </ActionForm>
      </section>
    </div>
  );
}
