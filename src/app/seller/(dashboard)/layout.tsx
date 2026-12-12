import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { getSettings } from "@/lib/settings";
import { passStatus } from "@/lib/passes";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, seller } = await requireSeller();
  const [toShip, requests, settings, services] = await Promise.all([
    prisma.orderItem.count({ where: { sellerId: seller.id, fulfillmentStatus: "PAID" } }),
    prisma.booking.count({ where: { sellerId: seller.id, status: "PENDING" } }),
    getSettings(),
    prisma.product.count({ where: { sellerId: seller.id, type: "SERVICE", status: { in: ["ACTIVE", "PENDING"] } } }),
  ]);
  const pass = passStatus(seller.servicePassUntil, settings);
  const feeDue = services > 0 && !pass.listed;
  return (
    <DashboardShell
      area="Seller"
      title={seller.storeName}
      user={user}
      nav={[
        { href: "/seller", label: "Overview", icon: "dashboard", exact: true },
        { href: "/seller/products", label: "Listings", icon: "products" },
        { href: "/seller/orders", label: "Orders", icon: "orders", badge: toShip },
        { href: "/seller/bookings", label: "Bookings", icon: "bookings", badge: requests },
        { href: "/seller/payouts", label: "Earnings & payouts", icon: "payouts" },
        { href: "/seller/listing-fee", label: "Services listing fee", icon: "pass", badge: feeDue ? 1 : 0 },
        { href: "/seller/settings", label: "Store settings", icon: "settings" },
      ]}
    >
      {feeDue && (
        <p role="alert" className="mb-6 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200">
          Your services are hidden because the monthly listing fee is unpaid. <Link href="/seller/listing-fee" className="font-semibold underline">Pay the fee</Link> to show them again.
        </p>
      )}
      {children}
    </DashboardShell>
  );
}
