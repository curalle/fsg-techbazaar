import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OrderDetail } from "@/components/order-detail";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(undefined, `/account/orders/${id}`);
  const order = await prisma.order.findFirst({ where: { id, userId: user.id }, include: { items: true } });
  if (!order) notFound();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link href="/account/orders" className="text-sm text-brand-600 hover:underline">← All orders</Link>
      <h1 className="mb-6 mt-2 text-3xl font-bold tracking-tight">Order #{order.number}</h1>
      <OrderDetail order={order} />
    </div>
  );
}
