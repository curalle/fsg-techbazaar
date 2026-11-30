import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock, XCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function PendingPage() {
  const user = await requireUser(undefined, "/seller/pending");
  const seller = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (!seller) redirect("/seller/register");
  if (seller.status === "APPROVED") redirect("/seller");
  const rejected = seller.status === "REJECTED" || seller.status === "SUSPENDED";
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      {rejected ? <XCircle className="mx-auto h-14 w-14 text-rose-500" /> : <Clock className="mx-auto h-14 w-14 text-amber-500" />}
      <h1 className="mt-4 text-2xl font-bold">{rejected ? `${seller.storeName} is ${seller.status.toLowerCase()}` : "Your store is under review"}</h1>
      <p className="mt-2 text-slate-500">
        {rejected
          ? "Please contact support if you think this is a mistake."
          : `Thanks for applying, ${user.name.split(" ")[0]}. We'll email ${user.email} as soon as ${seller.storeName} is approved.`}
      </p>
      <Link href="/" className="btn-secondary mt-6">Back to the store</Link>
    </div>
  );
}
