import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, seller } = await requireSeller();
  const toShip = await prisma.orderItem.count({ where: { sellerId: seller.id, fulfillmentStatus: "PAID" } });
  return (
    <DashboardShell
      area="Seller"
      title={seller.storeName}
      user={user}
      nav={[
        { href: "/seller", label: "Overview", icon: "dashboard", exact: true },
        { href: "/seller/products", label: "Products", icon: "products" },
        { href: "/seller/orders", label: "Orders", icon: "orders", badge: toShip },
        { href: "/seller/payouts", label: "Earnings & payouts", icon: "payouts" },
        { href: "/seller/settings", label: "Store settings", icon: "settings" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
