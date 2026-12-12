import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BellRing, Package } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Email settings", robots: { index: false } };

async function save(form: FormData) {
  "use server";
  const user = await requireUser(undefined, "/account/notifications");
  await prisma.user.update({
    where: { id: user.id },
    data: { emailAnnouncements: form.get("emailAnnouncements") === "on", emailWeekly: form.get("emailWeekly") === "on" },
  });
  redirect("/account/notifications?saved=1");
}

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const session = await requireUser(undefined, "/account/notifications");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.id }, select: { email: true, emailAnnouncements: true, emailWeekly: true } });
  const { saved } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Email settings</h1>
      <p className="mt-1 text-slate-500">We send emails to <b>{user.email}</b>.</p>

      <section className="card mt-6 flex gap-4 p-6">
        <Package className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
        <div>
          <h2 className="font-semibold">Orders, payments and bookings</h2>
          <p className="mt-1 text-sm text-slate-500">Receipts, payment reminders, shipping and delivery updates, booking requests and changes, and seller notices. These are always on because they&apos;re about things you did.</p>
        </div>
      </section>

      <form action={save} className="card mt-4 space-y-5 p-6">
        <div className="flex gap-4">
          <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <h2 className="font-semibold">News from FSG LOKA</h2>
        </div>
        <Toggle name="emailAnnouncements" defaultChecked={user.emailAnnouncements} title="Announcements" hint="Important news, events and promotions from the admin." />
        <Toggle name="emailWeekly" defaultChecked={user.emailWeekly} title="Weekly new products" hint="Every Monday morning: new products and services listed that week." />
        <div className="flex items-center gap-3">
          <button className="btn-primary">Save settings</button>
          {saved && <p className="text-sm text-emerald-700" role="status">Saved.</p>}
        </div>
      </form>
    </div>
  );
}

function Toggle({ name, defaultChecked, title, hint }: { name: string; defaultChecked: boolean; title: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand-300">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 h-4 w-4 accent-brand-600" />
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-slate-500">{hint}</span>
      </span>
    </label>
  );
}
