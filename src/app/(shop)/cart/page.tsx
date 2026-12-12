import type { Metadata } from "next";
import { cookies } from "next/headers";
import { CartView } from "@/components/cart-view";
import { REF_COOKIE } from "@/lib/affiliate";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const sp = await searchParams;
  const ref = (await cookies()).get(REF_COOKIE)?.value ?? "";
  return <CartView cancelled={sp.cancelled === "1"} initialAffiliate={ref} />;
}
