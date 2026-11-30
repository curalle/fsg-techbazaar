import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { APP_URL, getStripe, isStripeConfigured } from "@/lib/stripe";

/** Creates (or resumes) Stripe Connect Express onboarding for the signed-in seller. */
export async function POST() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const seller = await prisma.seller.findUnique({ where: { userId: session.user.id } });
  if (!seller || seller.status !== "APPROVED") return NextResponse.json({ error: "Seller account not approved" }, { status: 403 });
  if (!isStripeConfigured()) return NextResponse.json({ error: "Stripe is not configured" }, { status: 503 });

  const stripe = getStripe();
  let accountId = seller.stripeAccountId;
  if (!accountId) {
    const account = await stripe.accounts.create({
      type: "express",
      email: session.user.email,
      business_profile: { name: seller.storeName },
      capabilities: { transfers: { requested: true }, card_payments: { requested: true } },
      metadata: { sellerId: seller.id },
    });
    accountId = account.id;
    await prisma.seller.update({ where: { id: seller.id }, data: { stripeAccountId: accountId } });
  }

  const link = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${APP_URL}/seller/payouts?refresh=1`,
    return_url: `${APP_URL}/seller/payouts?connected=1`,
    type: "account_onboarding",
  });
  return NextResponse.json({ url: link.url });
}
