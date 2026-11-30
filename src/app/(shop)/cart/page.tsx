import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const [s, sp] = await Promise.all([getSettings(), searchParams]);
  return <CartView shippingFlat={s.shippingFlat} freeShippingAt={s.freeShippingAt} cancelled={sp.cancelled === "1"} />;
}
