"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { BadgePercent, Lock, MapPin, ShoppingBag, Trash2, Truck, UserRoundCheck, X } from "lucide-react";
import { cn, formatMoney } from "@/lib/format";
import { useCart } from "./cart-context";
import { QtyStepper } from "./qty-stepper";

type Quote = {
  subtotal: number;
  shipping: number;
  discount: number;
  shippingDiscount: number;
  total: number;
  deliveryMethod: "DELIVERY" | "PICKUP";
  pickupAllowed: boolean;
  sellers: { sellerId: string; storeName: string; shipping: number }[];
  voucher: { code: string; description: string | null } | null;
  voucherError: string | null;
  affiliate: { code: string; name: string } | null;
  affiliateError: string | null;
};

export function CartView({ cancelled, initialAffiliate }: { cancelled: boolean; initialAffiliate: string }) {
  const { lines, subtotal, setQty, remove, ready } = useCart();
  const { status, data } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(cancelled ? "Payment was cancelled. Your cart is still here when you're ready." : "");
  const [delivery, setDelivery] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherCode, setVoucherCode] = useState<string | null>(null);
  const [affInput, setAffInput] = useState(initialAffiliate);
  const [affCode, setAffCode] = useState<string | null>(initialAffiliate || null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [buyer, setBuyer] = useState({ name: "", email: "", phone: "", line1: "", line2: "", postal_code: "", city: "", state: "" });
  const signedIn = status === "authenticated";

  // Prefill the name, and remember details on this device for next time.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("fsg-buyer") || "null");
      if (saved) setBuyer((b) => ({ ...b, ...saved }));
    } catch {}
  }, []);
  useEffect(() => {
    if (data?.user.name) setBuyer((b) => (b.name ? b : { ...b, name: data.user.name }));
  }, [data?.user.name]);

  const items = useMemo(() => lines.map((l) => ({ productId: l.productId, variantId: l.variantId ?? null, quantity: l.quantity })), [lines]);
  const payload = useMemo(() => ({ items, deliveryMethod: delivery, voucherCode, affiliateCode: affCode }), [items, delivery, voucherCode, affCode]);

  useEffect(() => {
    if (!ready || items.length === 0) return;
    let cancelledReq = false;
    setQuoting(true);
    fetch("/api/cart/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (cancelledReq) return;
        if (r.ok) {
          setQuote(body);
          if (body.deliveryMethod !== delivery) setDelivery(body.deliveryMethod);
        } else setError(body.error ?? "Could not update your cart");
      })
      .finally(() => !cancelledReq && setQuoting(false));
    return () => {
      cancelledReq = true;
    };
  }, [payload, ready, items.length, delivery]);

  async function checkout(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      localStorage.setItem("fsg-buyer", JSON.stringify(buyer));
    } catch {}
    const res = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, buyer: signedIn ? { ...buyer, email: "" } : buyer }) });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.url) {
      window.location.href = body.url;
      return;
    }
    setError(body.error ?? "Checkout failed. Please try again.");
    setBusy(false);
  }

  if (!ready) return <div className="mx-auto max-w-7xl px-4 py-24 text-center text-slate-400">Loading your cart…</div>;

  if (lines.length === 0) {
    return (
      <div className="mx-auto grid max-w-7xl place-items-center px-4 py-24 text-center">
        <ShoppingBag className="h-14 w-14 text-slate-300" />
        <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
        <p className="mt-1 text-slate-500">Find something made or sold by fellow FSG students.</p>
        <Link href="/products" className="btn-primary mt-6">Start shopping</Link>
      </div>
    );
  }

  const q = quote;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Shopping cart</h1>
      {error && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">{error}</p>}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <ul className="card divide-y divide-slate-100">
            {lines.map((l) => (
              <li key={l.productId + (l.variantId ?? "")} className="flex gap-3 p-4 sm:gap-4 sm:p-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.image} alt="" className="h-20 w-20 shrink-0 rounded-xl border border-slate-100 object-cover sm:h-24 sm:w-24" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link href={`/products/${l.slug}`} className="font-medium hover:text-brand-600">{l.title}</Link>
                  {l.variantName && <p className="text-sm text-slate-500">{l.variantName}</p>}
                  <p className="text-sm text-slate-500">{formatMoney(l.price)} each</p>
                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
                    <QtyStepper value={l.quantity} max={l.maxStock} onChange={(n) => setQty(l.productId, l.variantId, n)} />
                    <button onClick={() => remove(l.productId, l.variantId)} className="flex items-center gap-1 text-sm text-slate-500 transition hover:text-rose-600">
                      <Trash2 className="h-4 w-4" /> Remove
                    </button>
                  </div>
                </div>
                <p className="shrink-0 font-semibold">{formatMoney(l.price * l.quantity)}</p>
              </li>
            ))}
          </ul>

          <section className="card p-5">
            <h2 className="font-semibold">How do you want to receive it?</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <DeliveryOption active={delivery === "DELIVERY"} onClick={() => setDelivery("DELIVERY")} icon={<Truck className="h-5 w-5" />}
                title="Postage / delivery" hint={q ? (q.shipping ? `${formatMoney(q.shipping)} set by the seller(s)` : "Free postage") : "Postage set by each seller"} />
              <DeliveryOption active={delivery === "PICKUP"} disabled={q ? !q.pickupAllowed : false} onClick={() => setDelivery("PICKUP")} icon={<MapPin className="h-5 w-5" />}
                title="Campus pickup (free)" hint={q && !q.pickupAllowed ? "Not available for every item in your cart" : "Meet the seller on campus. They'll contact you."} />
            </div>
            {q && delivery === "DELIVERY" && q.sellers.length > 1 && (
              <ul className="mt-3 space-y-1 text-xs text-slate-500">
                {q.sellers.map((s) => <li key={s.sellerId}>{s.storeName}: {s.shipping ? formatMoney(s.shipping) : "free"} postage</li>)}
              </ul>
            )}
          </section>

          <form id="buyer-details" onSubmit={checkout} className="card p-5">
            <h2 className="font-semibold">{delivery === "DELIVERY" ? "Contact and postage address" : "Contact details"}</h2>
            <p className="mt-1 text-xs text-slate-500">
              {delivery === "DELIVERY" ? "The seller posts your order here." : "The seller uses your phone number to arrange the campus meet-up."} Only the seller and admin can see this.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Full name" value={buyer.name} onChange={(v) => setBuyer({ ...buyer, name: v })} autoComplete="name" required />
              <Field label="Phone number" value={buyer.phone} onChange={(v) => setBuyer({ ...buyer, phone: v })} autoComplete="tel" type="tel" placeholder="e.g. 0123456789" required />
              {!signedIn && <Field className="sm:col-span-2" label="Email (for your receipt)" value={buyer.email} onChange={(v) => setBuyer({ ...buyer, email: v })} autoComplete="email" type="email" required />}
              {delivery === "DELIVERY" && (
                <>
                  <Field className="sm:col-span-2" label="Address line 1" value={buyer.line1} onChange={(v) => setBuyer({ ...buyer, line1: v })} autoComplete="address-line1" required />
                  <Field className="sm:col-span-2" label="Address line 2 (optional)" value={buyer.line2} onChange={(v) => setBuyer({ ...buyer, line2: v })} autoComplete="address-line2" />
                  <Field label="Postcode" value={buyer.postal_code} onChange={(v) => setBuyer({ ...buyer, postal_code: v })} autoComplete="postal-code" inputMode="numeric" required />
                  <Field label="City" value={buyer.city} onChange={(v) => setBuyer({ ...buyer, city: v })} autoComplete="address-level2" required />
                  <label className="sm:col-span-2">
                    <span className="label">State</span>
                    <select required value={buyer.state} onChange={(e) => setBuyer({ ...buyer, state: e.target.value })} className="input" autoComplete="address-level1">
                      <option value="">Choose a state</option>
                      {STATES.map((st) => <option key={st}>{st}</option>)}
                    </select>
                  </label>
                </>
              )}
            </div>
          </form>
        </div>

        <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-36">
          <h2 className="text-lg font-semibold">Order summary</h2>

          <CodeField
            label="Voucher"
            icon={<BadgePercent className="h-4 w-4" />}
            placeholder="e.g. WELCOME5"
            value={voucherInput}
            onChange={setVoucherInput}
            applied={q?.voucher ? `${q.voucher.code}${q.voucher.description ? `: ${q.voucher.description}` : ""}` : null}
            error={voucherCode ? q?.voucherError : null}
            onApply={() => setVoucherCode(voucherInput.trim().toUpperCase() || null)}
            onClear={() => { setVoucherCode(null); setVoucherInput(""); }}
            note={status !== "authenticated" ? "Sign in to use vouchers." : undefined}
          />
          <CodeField
            label="Siswapreneur code"
            icon={<UserRoundCheck className="h-4 w-4" />}
            placeholder="Code from a friend"
            value={affInput}
            onChange={setAffInput}
            applied={q?.affiliate ? `${q.affiliate.code}: supporting ${q.affiliate.name}` : null}
            error={affCode ? q?.affiliateError : null}
            onApply={() => setAffCode(affInput.trim().toUpperCase() || null)}
            onClear={() => { setAffCode(null); setAffInput(""); }}
          />

          <dl className={cn("space-y-2 text-sm transition-opacity", quoting && "opacity-60")}>
            <Row label="Subtotal" value={formatMoney(q?.subtotal ?? subtotal)} />
            <Row label={delivery === "PICKUP" ? "Campus pickup" : "Postage"} value={q ? (q.shipping ? formatMoney(q.shipping) : "Free") : "…"} />
            {!!q?.discount && <Row label="Voucher" value={`−${formatMoney(q.discount)}`} accent />}
            {!!q?.shippingDiscount && <Row label="Postage voucher" value={`−${formatMoney(q.shippingDiscount)}`} accent />}
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{q ? formatMoney(q.total) : "…"}</dd>
            </div>
          </dl>
          <button type="submit" form="buyer-details" disabled={busy || !q} className="btn-primary w-full py-3">
            <Lock className="h-4 w-4" /> {busy ? "Redirecting to secure payment…" : "Pay securely"}
          </button>
          <p className="text-center text-xs text-slate-500">FPX online banking, cards and e-wallets through Billplz.</p>
          <p className="text-center text-xs text-slate-500">
            {status === "authenticated" ? `Checking out as ${data?.user.email}` : (
              <>Checking out as a guest. <Link href="/login?callbackUrl=/cart" className="font-medium text-brand-600">Sign in</Link> to use vouchers and track orders.</>
            )}
          </p>
        </aside>
      </div>
    </div>
  );
}

const STATES = ["Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis", "Pulau Pinang", "Sabah", "Sarawak", "Selangor", "Terengganu", "W.P. Kuala Lumpur", "W.P. Labuan", "W.P. Putrajaya"];

function Field({ label, value, onChange, className, ...rest }: { label: string; value: string; onChange: (v: string) => void; className?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <label className={className}>
      <span className="label">{label}</span>
      <input {...rest} value={value} onChange={(e) => onChange(e.target.value)} className="input" />
    </label>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-slate-500">{label}</dt>
      <dd className={accent ? "font-medium text-emerald-600" : ""}>{value}</dd>
    </div>
  );
}

function DeliveryOption(props: { active: boolean; disabled?: boolean; onClick: () => void; icon: React.ReactNode; title: string; hint: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      aria-pressed={props.active}
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-card disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none",
        props.active ? "border-brand-600 bg-brand-50 ring-2 ring-brand-100" : "border-slate-200 bg-white",
      )}
    >
      <span className={cn("mt-0.5", props.active ? "text-brand-600" : "text-slate-400")}>{props.icon}</span>
      <span>
        <span className="block text-sm font-semibold">{props.title}</span>
        <span className="block text-xs text-slate-500">{props.hint}</span>
      </span>
    </button>
  );
}

function CodeField(props: {
  label: string; icon: React.ReactNode; placeholder: string; value: string; onChange: (v: string) => void;
  applied: string | null; error?: string | null; onApply: () => void; onClear: () => void; note?: string;
}) {
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">{props.icon}{props.label}</p>
      {props.applied ? (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <span className="truncate">{props.applied}</span>
          <button onClick={props.onClear} aria-label={`Remove ${props.label}`} className="rounded-full p-1 hover:bg-emerald-100"><X className="h-4 w-4" /></button>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); props.onApply(); }} className="flex gap-2">
          <input value={props.value} onChange={(e) => props.onChange(e.target.value.toUpperCase())} placeholder={props.placeholder} aria-label={props.label} className="input py-2 uppercase placeholder:normal-case" />
          <button className="btn-secondary px-4 py-2">Apply</button>
        </form>
      )}
      {props.error && <p className="mt-1 text-xs text-rose-600">{props.error}</p>}
      {props.note && !props.applied && <p className="mt-1 text-xs text-slate-500">{props.note}</p>}
    </div>
  );
}
