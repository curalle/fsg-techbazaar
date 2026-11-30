"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShoppingCart, Zap } from "lucide-react";
import { discountPercent, formatMoney } from "@/lib/format";
import { useCart } from "./cart-context";
import { QtyStepper } from "./qty-stepper";

type Variant = { id: string; name: string; price: number | null; stock: number };
type P = { id: string; title: string; slug: string; image: string; price: number; compareAtPrice: number | null; stock: number };

export function BuyBox({ product, variants }: { product: P; variants: Variant[] }) {
  const { add, setDrawerOpen } = useCart();
  const router = useRouter();
  const [variantId, setVariantId] = useState<string | null>(variants.find((v) => v.stock > 0)?.id ?? variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const variant = variants.find((v) => v.id === variantId);
  const price = variant?.price ?? product.price;
  const stock = variant ? variant.stock : product.stock;
  const off = discountPercent(price, product.compareAtPrice);

  const line = {
    productId: product.id,
    variantId,
    variantName: variant?.name,
    title: product.title,
    slug: product.slug,
    image: product.image,
    price,
    maxStock: stock,
  };

  return (
    <div className="mt-6">
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-bold text-slate-900">{formatMoney(price)}</span>
        {off > 0 && (
          <>
            <span className="text-lg text-slate-400 line-through">{formatMoney(product.compareAtPrice!)}</span>
            <span className="badge bg-rose-100 text-rose-700">Save {off}%</span>
          </>
        )}
      </div>

      {variants.length > 0 && (
        <fieldset className="mt-6">
          <legend className="mb-2 text-sm font-semibold">Option: <span className="font-normal text-slate-600">{variant?.name}</span></legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={v.stock === 0}
                onClick={() => { setVariantId(v.id); setQty(1); }}
                aria-pressed={v.id === variantId}
                className={`rounded-xl border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${v.id === variantId ? "border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-100" : "border-slate-200 bg-white hover:border-slate-300"}`}
              >
                {v.name}
                {v.price !== null && v.price !== product.price && <span className="ml-1 text-xs text-slate-500">{formatMoney(v.price)}</span>}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <p className={`mt-5 text-sm font-medium ${stock === 0 ? "text-rose-600" : stock < 10 ? "text-amber-600" : "text-emerald-600"}`}>
        {stock === 0 ? "Out of stock" : stock < 10 ? `Only ${stock} left, order soon` : "In stock"}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <QtyStepper value={qty} max={Math.max(stock, 1)} onChange={setQty} />
        <button type="button" disabled={stock === 0} onClick={() => add(line, qty)} className="btn-secondary flex-1 py-3">
          <ShoppingCart className="h-4 w-4" /> Add to cart
        </button>
        <button
          type="button"
          disabled={stock === 0}
          onClick={() => { add(line, qty); setDrawerOpen(false); router.push("/cart"); }}
          className="btn-primary flex-1 py-3"
        >
          <Zap className="h-4 w-4" /> Buy now
        </button>
      </div>
    </div>
  );
}
