"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "./cart-context";

export function CartButton() {
  const { count, setDrawerOpen, ready } = useCart();
  return (
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      className="relative grid h-10 w-10 place-items-center rounded-full text-slate-700 hover:bg-slate-100"
      aria-label={`Open cart, ${count} items`}
    >
      <ShoppingBag className="h-5 w-5" />
      {ready && count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
          {count}
        </span>
      )}
    </button>
  );
}
