import type { Metadata } from "next";
import Link from "next/link";
import { BadgePercent, Coins, Link2, MousePointerClick, ShoppingBag, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { affiliateBalance } from "@/lib/affiliate";
import { formatDate, formatMoney } from "@/lib/format";
import { publicProduct } from "@/lib/queries";
import { joinSiswapreneur, updateSiswapreneur } from "@/app/actions/community";
import { ActionForm } from "@/components/forms/action-form";
import { ShareButton } from "@/components/share-button";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { CopyText } from "@/components/copy-text";

export const metadata: Metadata = {
  title: "Siswapreneur: share and earn",
  description: "Join FSG Siswapreneur, get your own code and earn commission when friends buy student products through your link.",
};

const STEPS = [
  { icon: BadgePercent, title: "Get your code", text: "Join free and pick a code like AISYAH10. It's yours for good." },
  { icon: Link2, title: "Share links", text: "Share any product with one tap. Your code is added to the link automatically." },
  { icon: Wallet, title: "Earn commission", text: "When a friend pays, you earn the % the seller set, usually 3 to 15%." },
];

export default async function SiswapreneurPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const sp = await searchParams;
  const session = await getSession();
  const affiliate = session?.user ? await prisma.affiliate.findUnique({ where: { userId: session.user.id } }) : null;
  if (!affiliate) return <Landing signedIn={Boolean(session?.user)} />;

  const [money, paidOrders, recent, payouts, products] = await Promise.all([
    affiliateBalance(affiliate.id),
    prisma.order.count({ where: { affiliateId: affiliate.id, status: "PAID" } }),
    prisma.order.findMany({
      where: { affiliateId: affiliate.id, status: "PAID" },
      orderBy: { paidAt: "desc" },
      take: 10,
      select: { id: true, number: true, paidAt: true, items: { select: { title: true, quantity: true, affiliateCommission: true } } },
    }),
    prisma.affiliatePayout.findMany({ where: { affiliateId: affiliate.id }, orderBy: { createdAt: "desc" } }),
    prisma.product.findMany({
      where: { ...publicProduct, affiliateRate: { gt: 0 }, seller: { status: "APPROVED", userId: { not: affiliate.userId } } },
      orderBy: [{ affiliateRate: "desc" }, { soldCount: "desc" }],
      take: 24,
      select: { id: true, title: true, slug: true, price: true, images: true, affiliateRate: true, seller: { select: { storeName: true } } },
    }),
  ]);
  const conversion = affiliate.clicks ? Math.round((paidOrders / affiliate.clicks) * 1000) / 10 : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      {sp.welcome && (
        <p className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
          Welcome to Siswapreneur! Your code is <b>{affiliate.code}</b>. Share a product below to start earning.
        </p>
      )}
      <section className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white sm:p-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-100">Your Siswapreneur code</p>
          <p className="mt-1 font-mono text-4xl font-bold tracking-wider">{affiliate.code}</p>
          <p className="mt-2 text-sm text-brand-100">Friends can type it at checkout, or use your links below.</p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          {affiliate.status !== "ACTIVE" && <StatusBadge status="SUSPENDED" label="Suspended: contact admin" />}
          <CopyText text={`/r/${affiliate.code}`} label="Copy shop link" className="bg-white text-brand-700 hover:bg-brand-50" />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Link clicks" value={affiliate.clicks.toLocaleString()} icon={<MousePointerClick className="h-5 w-5" />} />
        <StatCard label="Paid orders" value={paidOrders.toLocaleString()} hint={`${conversion}% of clicks`} icon={<ShoppingBag className="h-5 w-5" />} />
        <StatCard label="Total earned" value={formatMoney(money.earned)} icon={<Coins className="h-5 w-5" />} />
        <StatCard label="Balance to be paid" value={formatMoney(money.balance)} hint={`${formatMoney(money.paidOut)} paid so far`} icon={<Wallet className="h-5 w-5" />} />
      </div>

      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Products to share</h2>
            <p className="text-sm text-slate-500">Tap a card to share it. You earn the commission shown on every paid order.</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className="card card-hover flex gap-3 p-3">
              <Link href={`/products/${p.slug}`} className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.images[0]} alt="" className="h-20 w-20 rounded-xl bg-slate-100 object-cover" />
              </Link>
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <Link href={`/products/${p.slug}`} className="line-clamp-1 text-sm font-semibold hover:text-brand-600">{p.title}</Link>
                  <p className="text-xs text-slate-500">{p.seller.storeName} · {formatMoney(p.price)} · earn ~{formatMoney(Math.round(p.price * p.affiliateRate))}</p>
                </div>
                <ShareButton code={affiliate.code} path={`/products/${p.slug}`} rate={p.affiliateRate} compact />
              </div>
            </div>
          ))}
          {products.length === 0 && <p className="card col-span-full p-8 text-center text-slate-500">No products offer commission right now.</p>}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="card overflow-hidden lg:col-span-2">
          <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">Recent sales through your code</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">Order</th><th className="px-5 py-3">Items</th><th className="px-5 py-3 text-right">You earn</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((o) => (
                  <tr key={o.id}>
                    <td className="px-5 py-3 text-slate-500">{o.paidAt ? formatDate(o.paidAt) : "-"}</td>
                    <td className="px-5 py-3 font-mono text-xs">#{o.number}</td>
                    <td className="max-w-[16rem] truncate px-5 py-3">{o.items.map((i) => `${i.quantity}× ${i.title}`).join(", ")}</td>
                    <td className="px-5 py-3 text-right font-semibold text-emerald-700">{formatMoney(o.items.reduce((n, i) => n + i.affiliateCommission, 0))}</td>
                  </tr>
                ))}
                {recent.length === 0 && <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-500">No sales yet. Share a product to get started.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="space-y-6">
          <div className="card p-5">
            <h2 className="font-semibold">Payout details</h2>
            <p className="mt-1 text-xs text-slate-500">The admin pays your balance to this account. Only the admin can see it.</p>
            <ActionForm action={updateSiswapreneur} submitLabel="Save" className="mt-4 space-y-4" buttonClass="btn-secondary">
              <input name="phone" defaultValue={affiliate.phone ?? ""} className="input" placeholder="Phone number" aria-label="Phone number" inputMode="tel" />
              <textarea name="bankInfo" rows={2} defaultValue={affiliate.bankInfo ?? ""} className="input" placeholder="Bank name, account number and name (or DuitNow ID)" aria-label="Bank details" />
            </ActionForm>
          </div>
          <div className="card p-5">
            <h2 className="font-semibold">Payouts received</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {payouts.map((p) => (
                <li key={p.id} className="flex justify-between py-2"><span className="text-slate-500">{formatDate(p.createdAt)}</span><span className="font-medium">{formatMoney(p.amount)}</span></li>
              ))}
              {payouts.length === 0 && <li className="py-2 text-slate-500">None yet.</li>}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

function Landing({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <section className="text-center">
        <p className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700"><MousePointerClick className="h-4 w-4" /> Siswapreneur</p>
        <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">Sell for fellow students. Earn without stock.</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">Share products from FSG student sellers using your own code and earn commission on every paid order.</p>
      </section>
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <div key={s.title} className="card card-hover p-6">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-600 text-white"><s.icon className="h-5 w-5" /></span>
            <p className="mt-4 text-xs font-semibold text-brand-600">STEP {i + 1}</p>
            <h2 className="mt-1 font-semibold">{s.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{s.text}</p>
          </div>
        ))}
      </div>
      <div className="card mx-auto mt-10 max-w-lg p-6">
        {signedIn ? (
          <>
            <h2 className="text-lg font-semibold">Join Siswapreneur</h2>
            <ActionForm action={joinSiswapreneur} submitLabel="Get my code" pendingLabel="Creating…" className="mt-4 space-y-4">
              <div>
                <label className="label" htmlFor="code">Your code (optional)</label>
                <input id="code" name="code" className="input font-mono uppercase" placeholder="e.g. AISYAH10" maxLength={12} />
                <p className="mt-1 text-xs text-slate-500">4 to 12 letters or numbers. Leave empty and we&apos;ll make one.</p>
              </div>
              <div>
                <label className="label" htmlFor="phone">Phone (optional)</label>
                <input id="phone" name="phone" className="input" placeholder="012-345 6789" inputMode="tel" />
              </div>
              <div>
                <label className="label" htmlFor="bankInfo">Bank details for payouts (optional)</label>
                <textarea id="bankInfo" name="bankInfo" rows={2} className="input" placeholder="You can add this later" />
              </div>
            </ActionForm>
          </>
        ) : (
          <div className="text-center">
            <h2 className="text-lg font-semibold">Ready to start?</h2>
            <p className="mt-1 text-sm text-slate-500">Sign in or create a free account to get your code.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Link href="/login?callbackUrl=/siswapreneur" className="btn-primary">Sign in</Link>
              <Link href="/register?callbackUrl=/siswapreneur" className="btn-secondary">Create account</Link>
            </div>
          </div>
        )}
      </div>
      <p className="mx-auto mt-6 max-w-lg text-center text-xs text-slate-500">Commission is earned on paid orders, not on cancelled or unpaid ones. You can&apos;t earn on your own purchases or your own products. The admin pays out your balance by bank transfer.</p>
    </div>
  );
}
