import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validators";
import { CheckoutError, startCheckout } from "@/lib/orders";
import { isStripeConfigured } from "@/lib/stripe";

export async function POST(req: Request) {
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Your cart is empty or invalid" }, { status: 400 });
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Payments are not configured yet. Add STRIPE_SECRET_KEY to .env" }, { status: 503 });
  }
  const session = await getSession();
  try {
    const { url } = await startCheckout(
      parsed.data.items,
      session?.user ? { id: session.user.id, email: session.user.email } : null,
    );
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 409 });
    console.error("checkout failed", err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
