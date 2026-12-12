import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validators";
import { CheckoutError, startCheckout } from "@/lib/orders";
import { getGateway } from "@/lib/payments";
import { REF_COOKIE } from "@/lib/affiliate";
import { clientIp, rateLimit, TOO_MANY } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (!(await rateLimit(`checkout:${await clientIp(req.headers)}`, 15, 600))) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const msg = issue?.path[0] === "buyer" ? issue.message : "Your cart is empty or invalid";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  const gateway = getGateway();
  if (!gateway.isConfigured()) {
    return NextResponse.json({ error: "Online payment isn't switched on yet. Please contact the seller, or try again later." }, { status: 503 });
  }
  const session = await getSession();
  const { items, deliveryMethod, voucherCode, buyer } = parsed.data;
  if (gateway.id === "billplz") {
    if (!buyer) return NextResponse.json({ error: "Please fill in your contact details" }, { status: 400 });
    if (!session?.user && !buyer.email) return NextResponse.json({ error: "Enter your email so we can send your receipt" }, { status: 400 });
  }
  const affiliateCode = parsed.data.affiliateCode || (await cookies()).get(REF_COOKIE)?.value || null;
  try {
    const { url } = await startCheckout(items, session?.user ? { id: session.user.id, email: session.user.email } : null, {
      deliveryMethod,
      voucherCode,
      affiliateCode,
      buyer,
    });
    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 409 });
    console.error("checkout failed", err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
