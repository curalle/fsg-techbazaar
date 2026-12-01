import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, seller } = await requireSeller();
  const [toShip, requests] = await Promise.all([
    prisma.orderItem.count({ where: { sellerId: seller.id, fulfillmentStatus: "PAID" } }),
    prisma.booking.count({ where: { sellerId: seller.id, status: "PENDING" } }),
  ]);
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
        { href: "/seller/settings", label: "Store settings", icon: "settings" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
