import Link from "next/link";
import { Logo } from "./logo";
import { DashboardNav, type NavItem } from "./dashboard-nav";

export function DashboardShell({
  area,
  nav,
  title,
  user,
  children,
}: {
  area: string;
  nav: NavItem[];
  title: string;
  user: { name: string; email: string };
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="relative border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4 lg:py-6">
          <Logo href={nav[0].href} suffix={area} />
        </div>
        <DashboardNav items={nav} />
        <div className="hidden border-t border-slate-100 px-5 py-4 text-sm lg:absolute lg:bottom-0 lg:block lg:w-[259px]">
          <p className="truncate font-medium">{user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <Link href="/" className="mt-3 inline-block text-xs font-medium text-brand-600 hover:underline">← Back to store</Link>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 hidden border-b border-slate-200 bg-white/80 px-8 py-4 backdrop-blur lg:block">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
