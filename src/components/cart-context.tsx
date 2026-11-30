"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartLine = {
  productId: string;
  variantId?: string | null;
  variantName?: string | null;
  title: string;
  slug: string;
  image: string;
  price: number;
  quantity: number;
  maxStock: number;
};

type CartState = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (line: Omit<CartLine, "quantity">, qty?: number) => void;
  setQty: (productId: string, variantId: string | null | undefined, qty: number) => void;
  remove: (productId: string, variantId?: string | null) => void;
  clear: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
};

const CartContext = createContext<CartState | null>(null);
const KEY = "fsg-cart-v1";
const same = (a: { productId: string; variantId?: string | null }, id: string, v?: string | null) =>
  a.productId === id && (a.variantId ?? null) === (v ?? null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, ready]);

  const add = useCallback<CartState["add"]>((line, qty = 1) => {
    setLines((prev) => {
      const existing = prev.find((l) => same(l, line.productId, line.variantId));
      if (existing) {
        return prev.map((l) =>
          same(l, line.productId, line.variantId) ? { ...l, quantity: Math.min(l.quantity + qty, l.maxStock, 20) } : l,
        );
      }
      return [...prev, { ...line, quantity: Math.min(qty, line.maxStock, 20) }];
    });
    setDrawerOpen(true);
  }, []);

  const setQty = useCallback<CartState["setQty"]>((id, v, qty) => {
    setLines((prev) =>
      prev.map((l) => (same(l, id, v) ? { ...l, quantity: Math.max(1, Math.min(qty, l.maxStock, 20)) } : l)),
    );
  }, []);

  const remove = useCallback<CartState["remove"]>((id, v) => setLines((prev) => prev.filter((l) => !same(l, id, v))), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartState>(
    () => ({
      lines,
      ready,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: lines.reduce((n, l) => n + l.quantity * l.price, 0),
      add,
      setQty,
      remove,
      clear,
      drawerOpen,
      setDrawerOpen,
    }),
    [lines, ready, add, setQty, remove, clear, drawerOpen],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
