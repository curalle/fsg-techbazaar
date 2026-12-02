import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BadgeCheck, CreditCard, LineChart } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { SellerRegisterForm } from "@/components/seller/register-form";
import { BRAND, TAGLINE } from "@/lib/brand";

export const metadata: Metadata = { title: "Become a seller" };

export default async function SellerRegisterPage() {
  const user = await requireUser(undefined, "/seller/register");
  const existing = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (existing) redirect(existing.status === "APPROVED" ? "/seller" : "/seller/pending");
  const { commissionRate } = await getSettings();

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-2">
      <div>
        <span className="badge bg-brand-100 text-brand-700">For sellers</span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight">Grow your business with {BRAND}</h1>
        <p className="mt-4 text-lg text-slate-600">
          Reach shoppers across Malaysia. List products in minutes and get paid automatically after every sale.
        </p>
        <ul className="mt-8 space-y-5">
          {[
            [BadgeCheck, "Verified seller badge", "Stores are reviewed by our team so buyers shop with confidence."],
            [CreditCard, "Paid to your bank", `Buyers pay by FPX, card or e-wallet through Billplz, and your share is sent to your bank account. We keep a ${Math.round(commissionRate * 100)}% commission, with no monthly fee.`],
            [LineChart, "Powerful dashboard", "Track sales, manage stock and variants, and fulfil orders in one place."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof BadgeCheck;
            return (
              <li key={t as string} className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><I className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold">{t as string}</p>
                  <p className="text-sm text-slate-500">{d as string}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="card h-fit p-8">
        <h2 className="text-xl font-bold">Open your store</h2>
        <p className="mt-1 text-sm text-slate-500">Signed in as {user.email}. We usually review applications within one business day.</p>
        <SellerRegisterForm />
      </div>
    </div>
  );
}
