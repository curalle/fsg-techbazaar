import { NextResponse } from "next/server";
import { applyUnsubscribe, checkUnsubscribeToken, type MailList } from "@/lib/notify";

/** One-click unsubscribe (RFC 8058): mail apps POST to the List-Unsubscribe URL. */
export async function POST(req: Request) {
  const u = new URL(req.url);
  const e = u.searchParams.get("e") ?? "";
  const l = u.searchParams.get("l") ?? "";
  if (!checkUnsubscribeToken(e, l, u.searchParams.get("t") ?? "")) return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  await applyUnsubscribe(e, l as MailList | "all");
  return NextResponse.json({ ok: true });
}
