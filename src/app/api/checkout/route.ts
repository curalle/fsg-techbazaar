import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validators";
import { CheckoutError, startCheckout } from "@/lib/orders";
import { isStripeConfigured } from "@/lib/stripe";
import { REF_COOKIE } from "@/lib/affiliate";
import { clientIp, rateLimit, TOO_MANY } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (!(await rateLimit(`checkout:${await clientIp(req.headers)}`, 15, 600))) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Your cart is empty or invalid" }, { status: 400 });
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Online payment isn't switched on yet. Please contact the seller, or try again later." }, { status: 503 });
  }
  const session = await getSession();
  const { items, deliveryMethod, voucherCode } = parsed.data;
  const affiliateCode = parsed.data.affiliateCode || (await cookies()).get(REF_COOKIE)?.value || null;
  try {
    const { url } = await startCheckout(items, session?.user ? { id: session.user.id, email: session.user.email } : null, {
      deliveryMethod,
      voucherCode,
      affiliateCode,
    });
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 409 });
    console.error("checkout failed", err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
