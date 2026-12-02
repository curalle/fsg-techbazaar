import Link from "next/link";
import { getSession } from "@/lib/auth";
import { Logo } from "./logo";
import { BRAND, TAGLINE } from "@/lib/brand";

export async function Footer() {
  const user = (await getSession())?.user;
  const member = Boolean(user?.member);
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-slate-500">
            <span className="block font-semibold text-slate-700">{TAGLINE}</span>
            The FSG community marketplace for products and services made by FSG students and staff. Buy, sell, book and earn, with secure Stripe checkout.
          </p>
        </div>
        <FooterCol title="Shop" links={[["All products", "/products"], ["Today's deals", "/products?deals=1"], ["Track an order", "/track"], ["Faculties", "/faculties"]]} />
        {member ? (
          <>
            <FooterCol title="Earn" links={[["Start selling", "/seller/register"], ["Siswapreneur", "/siswapreneur"], ["Become a rider", "/siswarunner/join"], ["Seller dashboard", "/seller"]]} />
            <FooterCol title="Campus" links={[["Services", "/services"], ["SiswaRunner", "/siswarunner"], ["Student board", "/board"], ["My orders", "/account/orders"]]} />
          </>
        ) : user ? (
          <>
            <FooterCol title="Sell" links={[["Start selling", "/seller/register"], ["Seller dashboard", "/seller"]]} />
            <FooterCol title="Campus" links={[["Services", "/services"], ["SiswaRunner", "/siswarunner"], ["My orders", "/account/orders"]]} />
          </>
        ) : (
          <>
            <FooterCol title="Sell" links={[["Start selling", "/seller/register"], ["Seller dashboard", "/seller"]]} />
            <FooterCol title="Account" links={[["Sign in", "/login"], ["Create an account", "/register"]]} />
          </>
        )}
      </div>
      <div className="border-t border-slate-100 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} {BRAND}. Payments processed securely by Stripe.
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
