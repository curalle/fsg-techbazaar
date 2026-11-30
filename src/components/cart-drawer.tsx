"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useEffect } from "react";
import { formatMoney } from "@/lib/format";
import { useCart } from "./cart-context";
import { QtyStepper } from "./qty-stepper";

export function CartDrawer() {
  const { lines, subtotal, drawerOpen, setDrawerOpen, setQty, remove } = useCart();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setDrawerOpen]);

  return (
    <div className={`fixed inset-0 z-50 overflow-hidden ${drawerOpen ? "" : "pointer-events-none invisible delay-300"}`} aria-hidden={!drawerOpen}>
      <div
        onClick={() => setDrawerOpen(false)}
        className={`absolute inset-0 bg-slate-900/40 transition-opacity ${drawerOpen ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform ${drawerOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold">Your cart</h2>
          <button onClick={() => setDrawerOpen(false)} aria-label="Close cart" className="rounded-full p-2 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-slate-500">
            <p>Your cart is empty.</p>
            <Link href="/products" onClick={() => setDrawerOpen(false)} className="font-medium text-brand-600 hover:underline">
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
              {lines.map((l) => (
                <li key={l.productId + (l.variantId ?? "")} className="flex gap-4 py-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.image} alt="" className="h-20 w-20 rounded-lg border border-slate-100 object-cover" />
                  <div className="flex flex-1 flex-col">
                    <Link href={`/products/${l.slug}`} onClick={() => setDrawerOpen(false)} className="line-clamp-2 text-sm font-medium hover:text-brand-600">
                      {l.title}
                    </Link>
                    {l.variantName && <p className="text-xs text-slate-500">{l.variantName}</p>}
                    <div className="mt-auto flex items-center justify-between">
                      <QtyStepper value={l.quantity} max={l.maxStock} onChange={(q) => setQty(l.productId, l.variantId, q)} />
                      <p className="text-sm font-semibold">{formatMoney(l.price * l.quantity)}</p>
                    </div>
                  </div>
                  <button onClick={() => remove(l.productId, l.variantId)} aria-label={`Remove ${l.title}`} className="self-start text-slate-400 hover:text-rose-500">
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-200 p-5">
              <div className="mb-4 flex justify-between text-base font-semibold">
                <span>Subtotal</span>
                <span>{formatMoney(subtotal)}</span>
              </div>
              <Link
                href="/cart"
                onClick={() => setDrawerOpen(false)}
                className="block rounded-full bg-brand-600 py-3 text-center font-semibold text-white hover:bg-brand-700"
              >
                View cart & checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
