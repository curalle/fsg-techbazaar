"use client";

import { ShoppingCart } from "lucide-react";
import { useCart, type CartLine } from "./cart-context";

export function QuickAdd({ line }: { line: Omit<CartLine, "quantity"> }) {
  const { add } = useCart();
  return (
    <button
      type="button"
      disabled={line.maxStock === 0}
      onClick={() => add(line)}
      aria-label={`Add ${line.title} to cart`}
      className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
    >
      <ShoppingCart className="h-4 w-4" />
    </button>
  );
}
