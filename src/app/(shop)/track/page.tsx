import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { OrderDetail } from "@/components/order-detail";

export const metadata: Metadata = { title: "Track your order" };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ order?: string; email?: string }> }) {
  const { order: num, email } = await searchParams;
  const n = Number(num);
  const order =
    n && email
      ? await prisma.order.findFirst({ where: { number: n, email: { equals: email.trim(), mode: "insensitive" } }, include: { items: true } })
      : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Track your order</h1>
      <p className="mt-1 text-slate-500">Enter the order number from your confirmation email.</p>
      <form className="card mt-6 grid gap-4 p-6 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
        <div>
          <label htmlFor="order" className="label">Order number</label>
          <input id="order" name="order" required inputMode="numeric" defaultValue={num} className="input" placeholder="e.g. 1024" />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required defaultValue={email} className="input" placeholder="you@example.com" />
        </div>
        <button className="btn-primary">Track</button>
      </form>
      <div className="mt-8">
        {num && email && !order && <p className="card p-6 text-center text-slate-500">No order matches that number and email.</p>}
        {order && <OrderDetail order={order} />}
      </div>
    </div>
  );
}
