import { prisma } from "@/lib/prisma";
import { mailEnabled } from "@/lib/mail";
import { formatDate } from "@/lib/format";
import { ActionForm } from "@/components/forms/action-form";
import { createAnnouncement, flushEmailsNow, hideAnnouncement } from "@/app/actions/admin";

const AUDIENCE = { ALL: "Everyone", MEMBERS: "UiTM students and staff", SELLERS: "Sellers" } as const;

export default async function AdminAnnouncements() {
  const dayAgo = new Date(Date.now() - 86400e3);
  const [list, pending, sent24, failed, optedIn] = await Promise.all([
    prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.emailOutbox.count({ where: { sentAt: null, attempts: { lt: 5 } } }),
    prisma.emailOutbox.count({ where: { sentAt: { gt: dayAgo } } }),
    prisma.emailOutbox.count({ where: { sentAt: null, attempts: { gte: 5 } } }),
    prisma.user.count({ where: { emailAnnouncements: true, emailVerified: { not: null } } }),
  ]);
  const smtp = mailEnabled();
  return (
    <div className="space-y-6">
      {!smtp && (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          Email isn&apos;t set up yet, so nothing is sent. Add the SMTP settings in Vercel (see the README), then redeploy. Queued emails will go out after that.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Waiting to send" value={pending} />
        <Stat label="Sent in last 24 hours" value={sent24} />
        <Stat label="Failed (gave up)" value={failed} />
        <Stat label="Accounts getting announcements" value={optedIn} />
      </div>
      {pending > 0 && smtp && (
        <form action={flushEmailsNow}><button className="btn-secondary">Send waiting emails now</button></form>
      )}

      <section className="card p-6">
        <h2 className="text-lg font-semibold">New announcement</h2>
        <p className="mt-1 text-sm text-slate-500">Shown as a banner on the homepage, and emailed to people who haven&apos;t turned announcements off. Each email has an unsubscribe link.</p>
        <ActionForm action={createAnnouncement} submitLabel="Publish" pendingLabel="Publishing…" reset className="mt-4 space-y-4">
          <div><label className="label" htmlFor="a-title">Title</label><input id="a-title" name="title" required maxLength={120} className="input" placeholder="e.g. FSG Carnival sale this Friday" /></div>
          <div><label className="label" htmlFor="a-body">Message</label><textarea id="a-body" name="body" required rows={5} maxLength={4000} className="input" /></div>
          <div><label className="label" htmlFor="a-link">Button link (optional)</label><input id="a-link" name="link" className="input" placeholder="/products?deals=1 or https://…" /></div>
          <div>
            <label className="label" htmlFor="a-aud">Who gets it</label>
            <select id="a-aud" name="audience" className="input" defaultValue="ALL">
              {Object.entries(AUDIENCE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="email" defaultChecked className="h-4 w-4 accent-brand-600" /> Email it</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showOnSite" defaultChecked className="h-4 w-4 accent-brand-600" /> Show it on the homepage</label>
        </ActionForm>
      </section>

      <section className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">Title</th><th className="px-5 py-3">Audience</th><th className="px-5 py-3">Emails</th><th className="px-5 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((a) => (
              <tr key={a.id}>
                <td className="px-5 py-3 text-slate-500">{formatDate(a.createdAt)}</td>
                <td className="px-5 py-3 font-medium">{a.title}</td>
                <td className="px-5 py-3">{AUDIENCE[a.audience]}</td>
                <td className="px-5 py-3">{a.recipients}</td>
                <td className="px-5 py-3 text-right">
                  {a.showOnSite && <form action={hideAnnouncement}><input type="hidden" name="id" value={a.id} /><button className="btn-secondary px-3 py-1.5 text-xs">Hide from site</button></form>}
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">No announcements yet.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
