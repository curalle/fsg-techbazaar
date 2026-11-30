"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Lock, ShoppingBag, Trash2 } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { useCart } from "./cart-context";
import { QtyStepper } from "./qty-stepper";

export function CartView({ shippingFlat, freeShippingAt, cancelled }: { shippingFlat: number; freeShippingAt: number; cancelled: boolean }) {
  const { lines, subtotal, setQty, remove, ready } = useCart();
  const { status, data } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(cancelled ? "Payment was cancelled. Your cart is still here when you're ready." : "");
  const shipping = subtotal >= freeShippingAt ? 0 : shippingFlat;
  const toFree = freeShippingAt - subtotal;

  async function checkout() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId ?? null, quantity: l.quantity })) }),
    });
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
        <p className="mt-1 text-slate-500">Browse our latest gadgets and great deals.</p>
        <Link href="/products" className="btn-primary mt-6">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Shopping cart</h1>
      {error && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">{error}</p>}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <ul className="card divide-y divide-slate-100 lg:col-span-2">
          {lines.map((l) => (
            <li key={l.productId + (l.variantId ?? "")} className="flex gap-4 p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.image} alt="" className="h-24 w-24 rounded-xl border border-slate-100 object-cover" />
              <div className="flex flex-1 flex-col gap-1">
                <Link href={`/products/${l.slug}`} className="font-medium hover:text-brand-600">{l.title}</Link>
                {l.variantName && <p className="text-sm text-slate-500">{l.variantName}</p>}
                <p className="text-sm text-slate-500">{formatMoney(l.price)} each</p>
                <div className="mt-auto flex items-center gap-4">
                  <QtyStepper value={l.quantity} max={l.maxStock} onChange={(q) => setQty(l.productId, l.variantId, q)} />
                  <button onClick={() => remove(l.productId, l.variantId)} className="flex items-center gap-1 text-sm text-slate-500 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" /> Remove
                  </button>
                </div>
              </div>
              <p className="font-semibold">{formatMoney(l.price * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <aside className="card h-fit p-6 lg:sticky lg:top-36">
          <h2 className="text-lg font-semibold">Order summary</h2>
          {toFree > 0 && (
            <div className="mt-4">
              <p className="text-sm text-slate-600">Add <b>{formatMoney(toFree)}</b> more for free shipping</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, (subtotal / freeShippingAt) * 100)}%` }} />
              </div>
            </div>
          )}
          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Shipping</dt><dd>{shipping === 0 ? "Free" : formatMoney(shipping)}</dd></div>
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-semibold"><dt>Total</dt><dd>{formatMoney(subtotal + shipping)}</dd></div>
          </dl>
          <button onClick={checkout} disabled={busy} className="btn-primary mt-6 w-full py-3">
            <Lock className="h-4 w-4" /> {busy ? "Redirecting to secure checkout…" : "Checkout securely"}
          </button>
          <p className="mt-3 text-center text-xs text-slate-500">
            {status === "authenticated" ? `Checking out as ${data?.user.email}` : (
              <>Checking out as a guest. <Link href="/login?callbackUrl=/cart" className="font-medium text-brand-600">Sign in</Link> to track orders in your account.</>
            )}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="rounded border border-slate-200 px-1.5 py-0.5">Visa</span>
            <span className="rounded border border-slate-200 px-1.5 py-0.5">Mastercard</span>
            <span className="rounded border border-slate-200 px-1.5 py-0.5">Amex</span>
            <span className="rounded border border-slate-200 px-1.5 py-0.5">Wallets</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
