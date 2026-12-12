import { NextResponse } from "next/server";
import { flushOutbox, sendPassReminders, sendPaymentReminders, sendWeeklyDigest } from "@/lib/notify";

export const maxDuration = 60;

/**
 * Runs once a day (vercel.json, 01:00 UTC = 9 AM Malaysia time):
 * payment-pending reminders, listing-fee reminders, the weekly new-products email on Mondays, then sends queued email.
 * Vercel calls it with "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const myt = new Date(Date.now() + 8 * 3600e3);
  const reminders = await sendPaymentReminders();
  const passReminders = await sendPassReminders();
  const digest = myt.getUTCDay() === 1 || new URL(req.url).searchParams.get("digest") === "force" ? await sendWeeklyDigest(new URL(req.url).searchParams.get("digest") === "force") : 0;
  const flushed = await flushOutbox(50_000);
  return NextResponse.json({ reminders, passReminders, digest, ...flushed });
}
