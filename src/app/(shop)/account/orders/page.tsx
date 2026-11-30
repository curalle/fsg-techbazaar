import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

export default async function MyOrdersPage() {
  const user = await requireUser(undefined, "/account/orders");
  const orders = await prisma.order.findMany({
    where: { userId: user.id, status: { not: "PENDING" } },
    orderBy: { createdAt: "desc" },
    include: { items: { take: 3 }, _count: { select: { items: true } } },
  });
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">My orders</h1>
      {orders.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-slate-500">
          You haven&apos;t placed any orders yet. <Link href="/products" className="font-medium text-brand-600">Start shopping</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/account/orders/${o.id}`} className="card flex flex-wrap items-center gap-4 p-5 transition hover:shadow-card">
                <div className="flex -space-x-3">
                  {o.items.map((i) =>
                    // eslint-disable-next-line @next/next/no-img-element
                    i.image ? <img key={i.id} src={i.image} alt="" className="h-12 w-12 rounded-lg border-2 border-white object-cover" /> : null,
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-semibold">Order #{o.number}</p>
                  <p className="text-sm text-slate-500">{formatDate(o.createdAt)} · {o._count.items} item(s)</p>
                </div>
                <span className="badge bg-slate-100 text-slate-700">{o.status}</span>
                <p className="font-semibold">{formatMoney(o.total, o.currency)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
