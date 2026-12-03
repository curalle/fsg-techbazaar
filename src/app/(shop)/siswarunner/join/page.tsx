import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveRider, toggleRiderAvailable } from "@/app/actions/community";
import { ActionForm } from "@/components/forms/action-form";
import { PhotoField } from "@/components/forms/photo-field";
import { StatusBadge } from "@/components/status-badge";
import { PassPanel, type PassNotice } from "@/components/pass-panel";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Become a SiswaRunner", robots: { index: false } };

export default async function JoinRiderPage({ searchParams }: { searchParams: Promise<PassNotice> }) {
  const user = await requireUser(undefined, "/siswarunner/join");
  const [rider, settings, history] = await Promise.all([
    prisma.rider.findUnique({ where: { userId: user.id } }),
    getSettings(),
    prisma.listingPass.findMany({ where: { userId: user.id, kind: "RIDER", status: "PAID" }, orderBy: { paidAt: "desc" }, take: 12 }),
  ]);
  const uploadsEnabled = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/siswarunner" className="text-sm text-slate-500 hover:text-brand-600">← All riders</Link>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{rider ? "My rider profile" : "Become a SiswaRunner"}</h1>
      <p className="mt-2 text-slate-600">Earn by delivering food, parcels and giving rides around campus. Students contact you directly and pay you directly. Listing costs {formatMoney(settings.riderFeeMonthly)} a month, and you keep everything students pay you.</p>

      {rider && (
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2 text-sm">
            Status: <StatusBadge status={rider.status} label={rider.status === "PENDING" ? "Waiting for admin approval" : undefined} />
          </div>
          {rider.status === "APPROVED" && (
            <form action={toggleRiderAvailable}>
              <button className={rider.available ? "btn-secondary" : "btn-primary"}>{rider.available ? "Set as not available" : "Set as available"}</button>
            </form>
          )}
        </div>
      )}

      {rider && rider.status !== "SUSPENDED" && (
        <div className="mt-6">
          <PassPanel kind="RIDER" passUntil={rider.passUntil} settings={settings} history={history} notice={await searchParams} />
        </div>
      )}

      <div className="card mt-6 p-6">
        <ActionForm action={saveRider} submitLabel={rider ? "Save profile" : "Submit for approval"}>
          <PhotoField name="photo" initial={rider?.photo} uploadsEnabled={uploadsEnabled} label="Profile photo (optional)" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="name">Name shown to students</label>
              <input id="name" name="name" required defaultValue={rider?.name ?? user.name} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="phone">Phone number</label>
              <input id="phone" name="phone" required defaultValue={rider?.phone} className="input" placeholder="012-345 6789" inputMode="tel" />
            </div>
            <div>
              <label className="label" htmlFor="whatsapp">WhatsApp (if different)</label>
              <input id="whatsapp" name="whatsapp" defaultValue={rider?.whatsapp ?? ""} className="input" placeholder="Same as phone" inputMode="tel" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="area">Areas you cover</label>
              <input id="area" name="area" required defaultValue={rider?.area} className="input" placeholder="e.g. Main campus, hostels and Taman Sri Muda" />
            </div>
            <div>
              <label className="label" htmlFor="vehicle">Vehicle</label>
              <input id="vehicle" name="vehicle" required defaultValue={rider?.vehicle} className="input" placeholder="e.g. Motorcycle" />
            </div>
            <div>
              <label className="label" htmlFor="rates">Rates</label>
              <input id="rates" name="rates" required defaultValue={rider?.rates} className="input" placeholder="e.g. RM3 within campus" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="about">About you (optional)</label>
              <textarea id="about" name="about" rows={3} defaultValue={rider?.about ?? ""} className="input" placeholder="Hours you're free, what you deliver, anything students should know" />
            </div>
          </div>
          <p className="text-xs text-slate-500">Your phone number is shown only to signed-in students.</p>
        </ActionForm>
      </div>
    </div>
  );
}
