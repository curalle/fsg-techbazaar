import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["ADMIN"], "/admin");
  const [sellers, products, payouts, riders, unverified] = await Promise.all([
    prisma.seller.count({ where: { status: "PENDING" } }),
    prisma.product.count({ where: { status: "PENDING" } }),
    prisma.payout.count({ where: { status: { in: ["PENDING", "FAILED"] } } }),
    prisma.rider.count({ where: { status: "PENDING" } }),
    prisma.user.count({ where: { emailVerified: null } }),
  ]);
  return (
    <DashboardShell
      area="Admin"
      title="Platform admin"
      user={user}
      nav={[
        { href: "/admin", label: "Overview", icon: "analytics", exact: true },
        { href: "/admin/members", label: "Members", icon: "users", badge: unverified },
        { href: "/admin/sellers", label: "Sellers", icon: "sellers", badge: sellers },
        { href: "/admin/products", label: "Listing approvals", icon: "products", badge: products },
        { href: "/admin/orders", label: "Orders", icon: "orders" },
        { href: "/admin/payouts", label: "Seller payouts", icon: "payouts", badge: payouts },
        { href: "/admin/vouchers", label: "Vouchers", icon: "vouchers" },
        { href: "/admin/affiliates", label: "Siswapreneurs", icon: "affiliates" },
        { href: "/admin/riders", label: "SiswaRunners", icon: "riders", badge: riders },
        { href: "/admin/passes", label: "Listing fees", icon: "pass" },
        { href: "/admin/announcements", label: "Announcements & email", icon: "mail" },
        { href: "/admin/board", label: "Student board", icon: "board" },
        { href: "/admin/faculties", label: "Faculties", icon: "faculties" },
        { href: "/admin/settings", label: "Commission", icon: "commission" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
