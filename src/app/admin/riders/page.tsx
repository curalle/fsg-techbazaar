import Link from "next/link";
import type { RiderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDate, waLink } from "@/lib/format";
import { setRiderStatus } from "@/app/actions/admin";
import { StatusBadge } from "@/components/status-badge";
import { RiderAvatar } from "@/components/rider-card";
import { getSettings } from "@/lib/settings";
import { passStatus } from "@/lib/passes";

const TABS: (RiderStatus | "ALL")[] = ["PENDING", "APPROVED", "SUSPENDED", "ALL"];

export default async function AdminRiders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.includes(sp.status as RiderStatus) ? (sp.status as RiderStatus | "ALL") : "ALL";
  const settings = await getSettings();
  const riders = await prisma.rider.findMany({
    where: tab === "ALL" ? {} : { status: tab },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { select: { email: true } } },
  });
  const Action = ({ id, status, label, className }: { id: string; status: RiderStatus; label: string; className: string }) => (
    <form action={setRiderStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={className}>{label}</button>
    </form>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/riders?status=${t}`} className={`chip ${tab === t ? "chip-active" : ""}`}>
            {t === "PENDING" ? "Waiting for approval" : t.charAt(0) + t.slice(1).toLowerCase()}
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {riders.map((r) => (
          <div key={r.id} className="card flex flex-col p-5">
            <div className="flex gap-3">
              <RiderAvatar rider={r} className="h-14 w-14 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{r.name}</p>
                <p className="truncate text-xs text-slate-500">{r.user.email}</p>
                <div className="mt-1"><StatusBadge status={r.status} /></div>
              </div>
            </div>
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Phone</dt><dd><a href={waLink(r.whatsapp || r.phone)} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">{r.phone}</a></dd></div>
              <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Area</dt><dd>{r.area}</dd></div>
              <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Vehicle</dt><dd>{r.vehicle}</dd></div>
              <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Rates</dt><dd>{r.rates}</dd></div>
              <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Joined</dt><dd>{formatDate(r.createdAt)}</dd></div>
              <div className="flex gap-2"><dt className="w-16 shrink-0 text-slate-500">Fee</dt><dd className={passStatus(r.passUntil, settings).listed ? "" : "font-medium text-rose-600"}>{passStatus(r.passUntil, settings).text}</dd></div>
            </dl>
            {r.about && <p className="mt-3 text-sm text-slate-500">{r.about}</p>}
            <div className="mt-auto flex justify-end gap-2 pt-4">
              {r.status !== "APPROVED" && <Action id={r.id} status="APPROVED" label="Approve" className="btn-primary px-3 py-1.5 text-xs" />}
              {r.status !== "SUSPENDED" && <Action id={r.id} status="SUSPENDED" label={r.status === "PENDING" ? "Reject" : "Suspend"} className="btn-secondary px-3 py-1.5 text-xs text-rose-600" />}
            </div>
          </div>
        ))}
        {riders.length === 0 && <p className="card col-span-full p-10 text-center text-slate-500">No riders in this view.</p>}
      </div>
    </div>
  );
}
