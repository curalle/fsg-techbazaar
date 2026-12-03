import type { Metadata } from "next";
import Link from "next/link";
import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { PassPanel, type PassNotice } from "@/components/pass-panel";

export const metadata: Metadata = { title: "Services listing fee", robots: { index: false } };

export default async function ListingFeePage({ searchParams }: { searchParams: Promise<PassNotice> }) {
  const { user, seller } = await requireSeller();
  const [settings, history, services] = await Promise.all([
    getSettings(),
    prisma.listingPass.findMany({ where: { userId: user.id, kind: "SERVICE", status: "PAID" }, orderBy: { paidAt: "desc" }, take: 24 }),
    prisma.product.count({ where: { sellerId: seller.id, type: "SERVICE", status: { in: ["ACTIVE", "PENDING"] } } }),
  ]);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PassPanel kind="SERVICE" passUntil={seller.servicePassUntil} settings={settings} history={history} notice={await searchParams} />
      <div className="card p-6 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">How it works</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>The fee is only for services (appointments). Product sales keep the usual commission instead.</li>
          <li>While the fee is unpaid, your services are hidden and can&apos;t be booked. Your products stay on sale.</li>
          <li>We email you 3 days before it runs out.</li>
        </ul>
        {services === 0 && (
          <p className="mt-3">You have no services yet, so there&apos;s nothing to pay. <Link href="/seller/products/new?type=service" className="text-brand-600 hover:underline">Add a service</Link></p>
        )}
      </div>
    </div>
  );
}
