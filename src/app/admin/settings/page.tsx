import { getSettings } from "@/lib/settings";
import { prisma } from "@/lib/prisma";
import { SettingsForm } from "@/components/admin-settings-form";

export default async function AdminSettings() {
  const [s, subscribers] = await Promise.all([getSettings(), prisma.newsletterSubscriber.count()]);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <SettingsForm commissionPercent={s.commissionRate * 100} shippingFlat={s.shippingFlat / 100} freeShippingAt={s.freeShippingAt / 100} />
      <div className="card p-6 text-sm">
        <h2 className="font-semibold">Newsletter</h2>
        <p className="mt-1 text-slate-500">{subscribers} subscriber(s) collected from the landing page.</p>
      </div>
    </div>
  );
}
