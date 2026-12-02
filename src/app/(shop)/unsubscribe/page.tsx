import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MailX } from "lucide-react";
import { applyUnsubscribe, checkUnsubscribeToken, type MailList } from "@/lib/notify";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

const NAMES: Record<string, string> = { news: "announcements", weekly: "the weekly new-products email", all: "all announcements and weekly emails" };

type SP = { e?: string; l?: string; t?: string; done?: string };

async function unsubscribe(form: FormData) {
  "use server";
  const e = String(form.get("e") ?? "");
  const l = String(form.get("l") ?? "");
  const t = String(form.get("t") ?? "");
  if (!checkUnsubscribeToken(e, l, t)) redirect("/unsubscribe");
  await applyUnsubscribe(e, l as MailList | "all");
  redirect(`/unsubscribe?e=${encodeURIComponent(e)}&l=${l}&t=${t}&done=1`);
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<SP> }) {
  const { e = "", l = "", t = "", done } = await searchParams;
  const valid = checkUnsubscribeToken(e, l, t);
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-600"><MailX className="h-7 w-7" /></span>
        {!valid ? (
          <>
            <h1 className="mt-4 text-2xl font-bold">This link isn&apos;t valid</h1>
            <p className="mt-2 text-sm text-slate-600">Sign in and open your email settings to change what we send you.</p>
          </>
        ) : done ? (
          <>
            <h1 className="mt-4 text-2xl font-bold">You&apos;re unsubscribed</h1>
            <p className="mt-2 text-sm text-slate-600"><b>{e}</b> won&apos;t get {NAMES[l]} any more. You&apos;ll still get emails about your own orders and bookings.</p>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-2xl font-bold">Unsubscribe?</h1>
            <p className="mt-2 text-sm text-slate-600">Stop sending {NAMES[l]} to <b>{e}</b>. Emails about your own orders and bookings will still arrive.</p>
            <form action={unsubscribe} className="mt-6">
              <input type="hidden" name="e" value={e} /><input type="hidden" name="l" value={l} /><input type="hidden" name="t" value={t} />
              <button className="btn-primary">Unsubscribe</button>
            </form>
          </>
        )}
        <Link href="/account/notifications" className="mt-4 block text-sm font-medium text-brand-600">Email settings</Link>
      </div>
    </div>
  );
}
