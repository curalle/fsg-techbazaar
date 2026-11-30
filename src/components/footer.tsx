import Link from "next/link";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-slate-500">
            Malaysia&apos;s marketplace for genuine electronics from verified sellers. Shop with buyer protection and secure checkout.
          </p>
        </div>
        <FooterCol title="Shop" links={[["All products", "/products"], ["Today's deals", "/products?deals=1"], ["Wishlist", "/wishlist"], ["Track an order", "/track"]]} />
        <FooterCol title="Sell" links={[["Start selling", "/seller/register"], ["Seller dashboard", "/seller"], ["Payouts", "/seller/payouts"]]} />
        <FooterCol title="Support" links={[["My orders", "/account/orders"], ["Sign in", "/login"], ["Create account", "/register"]]} />
      </div>
      <div className="border-t border-slate-100 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} FSG TechBazaar. Payments processed securely by Stripe.
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm text-slate-500">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="hover:text-brand-600">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
