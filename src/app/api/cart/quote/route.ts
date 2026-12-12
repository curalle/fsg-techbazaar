import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validators";
import { CheckoutError, priceCart } from "@/lib/pricing";
import { REF_COOKIE } from "@/lib/affiliate";

/** Live cart totals: postage per seller, pickup, vouchers and Siswapreneur code. */
export async function POST(req: Request) {
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  const session = await getSession();
  const affiliateCode = parsed.data.affiliateCode || (await cookies()).get(REF_COOKIE)?.value || null;
  try {
    const q = await priceCart(parsed.data.items, { ...parsed.data, affiliateCode }, session?.user ? { id: session.user.id } : null);
    return NextResponse.json({
      subtotal: q.subtotal,
      shipping: q.shipping,
      discount: q.discount,
      shippingDiscount: q.shippingDiscount,
      total: q.total,
      deliveryMethod: q.deliveryMethod,
      pickupAllowed: q.pickupAllowed,
      sellers: q.sellers,
      voucher: q.voucher ? { code: q.voucher.code, description: q.voucher.description } : null,
      voucherError: q.voucherError,
      affiliate: q.affiliate ? { code: q.affiliate.code, name: q.affiliate.user.name } : null,
      affiliateError: q.affiliateError,
    });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 409 });
    throw err;
  }
}
