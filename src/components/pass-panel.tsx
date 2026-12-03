import type { ListingPass, PassKind, PlatformSetting } from "@prisma/client";
import { AlertTriangle, CheckCircle2, Clock, Ticket } from "lucide-react";
import { buyPass } from "@/app/actions/passes";
import { cn, formatDate, formatMoney } from "@/lib/format";
import { freeUntil, monthlyFee, PASS_MONTHS, passStatus } from "@/lib/passes";
import { billplzConfigured } from "@/lib/payments/billplz";

const COPY: Record<PassKind, { what: string; hidden: string }> = {
  SERVICE: { what: "your services", hidden: "Your services are hidden from customers until you pay." },
  RIDER: { what: "your rider profile", hidden: "Your rider profile is hidden from students until you pay." },
};

const ERRORS: Record<string, string> = {
  offline: "Online payment isn't switched on yet. Please pay the admin directly and they will record it for you.",
  gateway: "We couldn't reach the payment page. Please try again in a few minutes.",
  limit: "Too many attempts. Please wait a while and try again.",
  profile: "Your profile can't take payments right now. Please contact the admin.",
  free: "There's no fee to pay right now.",
};

export type PassNotice = { paid?: string; processing?: string; cancelled?: string; error?: string };

/** Listing fee status, pay buttons (1, 3 or 6 months via Billplz) and payment history. */
export function PassPanel({
  kind, passUntil, settings, history, notice,
}: {
  kind: PassKind;
  passUntil: Date | null;
  settings: PlatformSetting;
  history: ListingPass[];
  notice: PassNotice;
}) {
  const st = passStatus(passUntil, settings);
  const fee = monthlyFee(settings, kind);
  const free = freeUntil(settings);
  const inPromo = free > new Date();
  const online = billplzConfigured();
  const soon = st.listed && st.until.getTime() - Date.now() < 7 * 864e5;

  return (
    <div className="card space-y-5 p-6">
      <div className="flex items-start gap-4">
        <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-xl", st.listed ? (soon ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-600") : "bg-rose-100 text-rose-600")}>
          {st.listed ? (soon ? <Clock className="h-6 w-6" /> : <CheckCircle2 className="h-6 w-6" />) : <AlertTriangle className="h-6 w-6" />}
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold">Monthly listing fee: {st.text}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {formatMoney(fee)} a month keeps {COPY[kind].what} listed on FSG LOKA. Customers still pay you directly, and you keep everything they pay.
            {inPromo && ` Free for everyone until ${formatDate(free)} (launch promo).`}
          </p>
          {!st.listed && <p className="mt-2 text-sm font-medium text-rose-600">{COPY[kind].hidden}</p>}
        </div>
      </div>

      {notice.paid && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Payment received, thank you. A receipt is on its way to your email.</p>}
      {notice.processing && <p role="status" className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Your payment is being confirmed. This page will update in a minute or two.</p>}
      {notice.cancelled && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">The payment wasn&apos;t completed. You can try again below.</p>}
      {notice.error && ERRORS[notice.error] && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{ERRORS[notice.error]}</p>}

      {fee > 0 && (
        <form action={buyPass} className="space-y-2">
          <input type="hidden" name="kind" value={kind} />
          <p className="text-sm font-medium">{st.listed ? "Pay ahead" : "Pay now"} (FPX online banking, cards or e-wallets)</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {PASS_MONTHS.map((m) => (
              <button key={m} name="months" value={m} disabled={!online} className={cn(m === 1 ? "btn-primary" : "btn-secondary", "justify-center")}>
                <Ticket className="h-4 w-4" /> {m} month{m > 1 ? "s" : ""} · {formatMoney(fee * m)}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            {online ? "Paying ahead adds months on top of the time you have left." : ERRORS.offline}
          </p>
        </form>
      )}

      {history.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="py-2 pr-4">Paid on</th><th className="py-2 pr-4">Period</th><th className="py-2 pr-4">Method</th><th className="py-2 text-right">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="py-2 pr-4">{formatDate(h.paidAt ?? h.createdAt)}</td>
                  <td className="py-2 pr-4">{h.startsAt && h.endsAt ? `${formatDate(h.startsAt)} to ${formatDate(h.endsAt)}` : `${h.months} month${h.months > 1 ? "s" : ""}`}</td>
                  <td className="py-2 pr-4">{h.method === "manual" ? "Paid to admin" : "Online"}</td>
                  <td className="py-2 text-right">{formatMoney(h.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
