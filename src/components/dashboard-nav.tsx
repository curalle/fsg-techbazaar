"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Bike, Boxes, CalendarCheck, GraduationCap, Megaphone, Ticket, UserRoundCheck, CreditCard, LayoutDashboard, Mail, Package, Percent, Settings, ShoppingCart, Store, Users, Wallet, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  products: Package,
  orders: ShoppingCart,
  payouts: CreditCard,
  settings: Settings,
  sellers: Store,
  users: Users,
  analytics: BarChart3,
  inventory: Boxes,
  commission: Percent,
  bookings: CalendarCheck,
  vouchers: Ticket,
  riders: Bike,
  affiliates: UserRoundCheck,
  board: Megaphone,
  faculties: GraduationCap,
  mail: Mail,
  pass: Wallet,
};

export type NavItem = { href: string; label: string; icon: string; exact?: boolean; badge?: number };

export function DashboardNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:pb-3">
      {items.map((item) => {
        const Icon = ICONS[item.icon] ?? LayoutDashboard;
        const active = item.exact ? path === item.href : path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
          >
            <Icon className="h-[18px] w-[18px]" />
            <span className="flex-1">{item.label}</span>
            {!!item.badge && <span className="rounded-full bg-accent-500 px-1.5 text-[11px] font-bold text-white">{item.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
