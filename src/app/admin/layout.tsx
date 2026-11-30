import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["ADMIN"], "/admin");
  const [sellers, products, payouts] = await Promise.all([
    prisma.seller.count({ where: { status: "PENDING" } }),
    prisma.product.count({ where: { status: "PENDING" } }),
    prisma.payout.count({ where: { status: { in: ["PENDING", "FAILED"] } } }),
  ]);
  return (
    <DashboardShell
      area="Admin"
      title="Platform admin"
      user={user}
      nav={[
        { href: "/admin", label: "Overview", icon: "analytics", exact: true },
        { href: "/admin/sellers", label: "Sellers", icon: "sellers", badge: sellers },
        { href: "/admin/products", label: "Product moderation", icon: "products", badge: products },
        { href: "/admin/orders", label: "Orders", icon: "orders" },
        { href: "/admin/payouts", label: "Payouts", icon: "payouts", badge: payouts },
        { href: "/admin/settings", label: "Commission & fees", icon: "commission" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
