import { createHmac, timingSafeEqual } from "crypto";
import { after } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { mailEnabled, sendMail } from "./mail";
import { BRAND, TAGLINE } from "./brand";
import { BASE_URL } from "./url";
import { formatDate, formatMoney } from "./format";
import { getSettings } from "./settings";
import { listedUntil, monthlyFee, PASS_LABEL, publicServiceWhere } from "./passes";

/*
 * Email notifications.
 * - Transactional (orders, payments, bookings, listings, payouts) always go out.
 * - Marketing (announcements, weekly new products) respect the user's preferences
 *   and carry a one-click unsubscribe link (PDPA right to opt out of direct marketing).
 * Everything goes through the EmailOutbox table, so a slow or failing SMTP server
 * never breaks a page, and failed sends are retried by the daily cron.
 */

export type MailList = "news" | "weekly";

// ---------- HTML helpers ----------

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`);

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${esc(abs(href))}" style="display:inline-block;background:#1d53f1;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600">${esc(label)}</a></p>`;

function layout(opts: { heading: string; bodyHtml: string; cta?: { href: string; label: string }; footerHtml?: string }) {
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9">
<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px 16px;color:#0f172a">
  <table role="presentation" style="margin:0 0 16px;border-collapse:collapse"><tr><td style="padding:0 8px 0 0"><img src="${BASE_URL}/brand/logo-mark-96.png" width="36" height="36" alt="" style="display:block;border:0"></td><td style="line-height:1"><div style="font-size:11px;line-height:1;font-weight:700;letter-spacing:.2em;color:#64748b">FSG</div><div style="font-size:22px;line-height:1;font-weight:900;letter-spacing:.02em;color:#1d53f1;margin-top:-1px">LOKA</div></td></tr></table>
  <div style="background:#fff;border-radius:16px;padding:24px;border:1px solid #e2e8f0">
    <h1 style="margin:0 0 12px;font-size:20px">${esc(opts.heading)}</h1>
    ${opts.bodyHtml}
    ${opts.cta ? button(opts.cta.href, opts.cta.label) : ""}
  </div>
  <p style="margin:16px 4px 0;font-size:12px;color:#64748b">${esc(BRAND)} · ${esc(TAGLINE)}<br>${opts.footerHtml ?? "You're getting this because of activity on your account."}</p>
</div></body></html>`;
}

const p = (html: string) => `<p style="margin:0 0 12px;line-height:1.5">${html}</p>`;
const firstName = (name?: string | null) => esc((name || "there").split(" ")[0]);

// ---------- Unsubscribe tokens ----------

function unsubSecret() {
  return process.env.NEXTAUTH_SECRET || "dev-secret";
}

export function unsubscribeToken(email: string, list: MailList | "all") {
  return createHmac("sha256", unsubSecret()).update(`${email.toLowerCase()}:${list}`).digest("base64url").slice(0, 32);
}

export function checkUnsubscribeToken(email: string, list: string, token: string) {
  if (list !== "news" && list !== "weekly" && list !== "all") return false;
  const a = Buffer.from(unsubscribeToken(email, list));
  const b = Buffer.from(token || "");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function unsubscribeUrl(email: string, list: MailList | "all") {
  return `${BASE_URL}/unsubscribe?e=${encodeURIComponent(email)}&l=${list}&t=${unsubscribeToken(email, list)}`;
}

/** Applies an unsubscribe to both user accounts and newsletter sign-ups. */
export async function applyUnsubscribe(email: string, list: MailList | "all") {
  const e = email.toLowerCase();
  const data = list === "news" ? { emailAnnouncements: false } : list === "weekly" ? { emailWeekly: false } : { emailAnnouncements: false, emailWeekly: false };
  await prisma.user.updateMany({ where: { email: e }, data });
  if (list !== "news") await prisma.newsletterSubscriber.deleteMany({ where: { email: e } });
}

function marketingExtras(email: string, list: MailList) {
  const url = unsubscribeUrl(email, list);
  return {
    // Mail apps POST to this address for one-click unsubscribe (RFC 8058); people clicking the footer link get the page.
    headers: { "List-Unsubscribe": `<${url.replace("/unsubscribe?", "/api/unsubscribe?")}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    footerHtml: `You're getting this because you have a ${esc(BRAND)} account or signed up for updates. <a href="${esc(url)}" style="color:#64748b">Unsubscribe</a> or <a href="${esc(abs("/account/notifications"))}" style="color:#64748b">change email settings</a>.`,
    footerText: `Unsubscribe: ${url}`,
  };
}

// ---------- Outbox ----------

type Mail = { to: string; subject: string; text: string; html: string; headers?: Record<string, string>; kind?: "transactional" | "marketing" };

export async function enqueue(mails: Mail | Mail[]) {
  const list = (Array.isArray(mails) ? mails : [mails]).filter((m) => m.to && m.to.includes("@"));
  if (!list.length) return 0;
  await prisma.emailOutbox.createMany({
    data: list.map((m) => ({ to: m.to, subject: m.subject.slice(0, 200), text: m.text, html: m.html, headers: (m.headers ?? undefined) as Prisma.InputJsonValue | undefined, kind: m.kind ?? "transactional" })),
  });
  flushSoon();
  return list.length;
}

/** Sends queued emails until the time budget runs out. Safe to run in parallel (rows are claimed). */
export async function flushOutbox(budgetMs = 8000) {
  if (!mailEnabled()) return { sent: 0, failed: 0, skipped: "SMTP not set up" };
  const stopAt = Date.now() + budgetMs;
  let sent = 0;
  let failed = 0;
  while (Date.now() < stopAt) {
    const batch = await prisma.emailOutbox.findMany({
      where: { sentAt: null, attempts: { lt: 5 }, OR: [{ lockedUntil: null }, { lockedUntil: { lt: new Date() } }] },
      orderBy: [{ kind: "desc" }, { createdAt: "asc" }], // "transactional" sorts before "marketing" when descending
      take: 10,
    });
    if (!batch.length) break;
    for (const m of batch) {
      if (Date.now() >= stopAt) break;
      const claimed = await prisma.emailOutbox.updateMany({
        where: { id: m.id, sentAt: null, OR: [{ lockedUntil: null }, { lockedUntil: { lt: new Date() } }] },
        data: { lockedUntil: new Date(Date.now() + 120_000), attempts: { increment: 1 } },
      });
      if (!claimed.count) continue;
      try {
        await sendMail(m.to, m.subject, m.text, m.html, { headers: (m.headers as Record<string, string> | null) ?? undefined, throwOnError: true });
        await prisma.emailOutbox.update({ where: { id: m.id }, data: { sentAt: new Date(), lockedUntil: null, error: null } });
        sent++;
      } catch (e) {
        // Back off before the next attempt.
        await prisma.emailOutbox.update({ where: { id: m.id }, data: { lockedUntil: new Date(Date.now() + 15 * 60_000), error: (e as Error).message.slice(0, 300) } });
        failed++;
      }
    }
  }
  return { sent, failed };
}

/** Flush right after the current response, without delaying it. No-op outside a request (scripts). */
export function flushSoon() {
  try {
    after(() => flushOutbox(8000).catch((e) => console.error("outbox flush failed", e)));
  } catch {
    /* not in a request scope */
  }
}

/** Runs a notification without ever failing the action that triggered it. */
export async function safely(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    console.error("notification failed", e);
  }
}

// ---------- Transactional emails ----------

const orderLink = (o: { number: number; email: string }) => `/track?order=${o.number}&email=${encodeURIComponent(o.email)}`;

function itemsTable(items: { title: string; variantName: string | null; quantity: number; unitPrice: number }[], currency: string) {
  return `<table style="width:100%;border-collapse:collapse;margin:8px 0 12px;font-size:14px">${items
    .map((i) => `<tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9">${esc(i.title)}${i.variantName ? ` <span style="color:#64748b">(${esc(i.variantName)})</span>` : ""} × ${i.quantity}</td><td style="padding:6px 0;border-bottom:1px solid #f1f5f9;text-align:right">${esc(formatMoney(i.unitPrice * i.quantity, currency))}</td></tr>`)
    .join("")}</table>`;
}

/** Buyer receipt + "new order" to each seller. Called once when an order becomes PAID. */
export async function notifyOrderPaid(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: { include: { seller: { include: { user: { select: { email: true, name: true } } } } } }, user: { select: { name: true } } } });
  if (!order) return;
  const pickup = order.deliveryMethod === "PICKUP";
  const mails: Mail[] = [];
  if (order.email) {
    const body =
      p(`Hi ${firstName(order.shippingName || order.user?.name)}, thank you! We've received your payment for order <b>#${order.number}</b>.`) +
      itemsTable(order.items, order.currency) +
      p(`<b>Total paid: ${esc(formatMoney(order.total, order.currency))}</b>`) +
      p(pickup ? "This is a <b>campus pickup</b> order. The seller will contact you to arrange the meet-up." : "The seller will post your order and we'll email you the tracking number when it ships.");
    mails.push({
      to: order.email,
      subject: `Order #${order.number} confirmed`,
      text: `Thank you! Order #${order.number} is paid (${formatMoney(order.total, order.currency)}). ${pickup ? "The seller will contact you to arrange campus pickup." : "We'll email you when it ships."}\nTrack it: ${abs(orderLink(order))}`,
      html: layout({ heading: `Order #${order.number} confirmed`, bodyHtml: body, cta: { href: orderLink(order), label: "Track your order" } }),
    });
  }
  const bySeller = new Map<string, typeof order.items>();
  for (const i of order.items) bySeller.set(i.sellerId, [...(bySeller.get(i.sellerId) ?? []), i]);
  for (const items of bySeller.values()) {
    const s = items[0].seller;
    const earn = items.reduce((n, i) => n + i.sellerEarning, 0);
    mails.push({
      to: s.user.email,
      subject: `New order #${order.number} to ${pickup ? "hand over" : "ship"}`,
      text: `You have a new paid order #${order.number} on ${BRAND}. Your earnings: ${formatMoney(earn, order.currency)}. Open your orders: ${abs("/seller/orders")}`,
      html: layout({
        heading: `New order #${order.number}`,
        bodyHtml:
          p(`Hi ${firstName(s.user.name)}, someone just bought from <b>${esc(s.storeName)}</b>.`) +
          itemsTable(items, order.currency) +
          p(`Your earnings: <b>${esc(formatMoney(earn, order.currency))}</b>`) +
          p(pickup ? "The buyer chose <b>campus pickup</b>. Contact them to arrange the meet-up." : "Please post it soon and add the tracking number in your dashboard."),
        cta: { href: "/seller/orders", label: "Open my orders" },
      }),
    });
  }
  await enqueue(mails);
}

export async function notifyItemShipped(itemId: string) {
  const item = await prisma.orderItem.findUnique({ where: { id: itemId }, include: { order: true, seller: { select: { storeName: true } } } });
  if (!item?.order.email) return;
  const o = item.order;
  const tracking = item.trackingNumber ? `${item.carrier ? `${item.carrier} ` : ""}${item.trackingNumber}` : null;
  await enqueue({
    to: o.email,
    subject: `Order #${o.number} has shipped`,
    text: `${item.title} from ${item.seller.storeName} is on its way.${tracking ? ` Tracking: ${tracking}.` : ""}\nTrack it: ${abs(orderLink(o))}`,
    html: layout({
      heading: "Your order is on its way",
      bodyHtml: p(`<b>${esc(item.title)}</b> from ${esc(item.seller.storeName)} (order #${o.number}) has been posted.`) + (tracking ? p(`Tracking number: <b>${esc(tracking)}</b>`) : ""),
      cta: { href: orderLink(o), label: "Track your order" },
    }),
  });
}

export async function notifyItemDelivered(itemId: string) {
  const item = await prisma.orderItem.findUnique({ where: { id: itemId }, include: { order: true, product: { select: { slug: true } } } });
  if (!item?.order.email) return;
  const o = item.order;
  await enqueue({
    to: o.email,
    subject: `Order #${o.number}: ${item.title} delivered`,
    text: `${item.title} (order #${o.number}) is marked as delivered. Enjoy! Leave a review: ${abs(`/products/${item.product.slug}#reviews`)}`,
    html: layout({
      heading: "Delivered",
      bodyHtml: p(`<b>${esc(item.title)}</b> from order #${o.number} is marked as delivered. We hope you love it!`) + p("A quick review helps fellow students and the seller."),
      cta: { href: `/products/${item.product.slug}#reviews`, label: "Leave a review" },
    }),
  });
}

/** "You haven't finished paying" reminder, sent once per pending order. */
export async function sendPaymentReminders() {
  const now = Date.now();
  const orders = await prisma.order.findMany({
    where: { status: "PENDING", remindedAt: null, paymentUrl: { not: null }, email: { not: "" }, createdAt: { lt: new Date(now - 3600e3), gt: new Date(now - 72 * 3600e3) } },
    include: { items: true },
    take: 200,
  });
  for (const o of orders) {
    // Skip if the same buyer has since paid for another order (they likely retried).
    const paidSince = await prisma.order.count({ where: { email: o.email, status: "PAID", createdAt: { gt: o.createdAt } } });
    await prisma.order.update({ where: { id: o.id }, data: { remindedAt: new Date() } });
    if (paidSince) continue;
    await enqueue({
      to: o.email,
      subject: `Payment pending for order #${o.number}`,
      text: `Your order #${o.number} (${formatMoney(o.total, o.currency)}) is waiting for payment. Pay here: ${o.paymentUrl}\nIf you've changed your mind, just ignore this email.`,
      html: layout({
        heading: "Your order is waiting for payment",
        bodyHtml: p(`You started order <b>#${o.number}</b> but the payment didn't go through yet.`) + itemsTable(o.items, o.currency) + p(`<b>Total: ${esc(formatMoney(o.total, o.currency))}</b>`) + p("Items aren't reserved until you pay. If you've changed your mind, just ignore this email."),
        cta: { href: o.paymentUrl!, label: "Complete payment" },
      }),
    });
  }
  return orders.length;
}

export async function notifyBooking(bookingId: string, event: "requested" | "confirmed" | "declined" | "completed" | "cancelled_by_seller" | "cancelled_by_customer") {
  const b = await prisma.booking.findUnique({ where: { id: bookingId }, include: { product: { select: { title: true, slug: true } }, customer: { select: { name: true, email: true } }, seller: { include: { user: { select: { name: true, email: true } } } } } });
  if (!b) return;
  const when = new Intl.DateTimeFormat("en-MY", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Kuala_Lumpur" }).format(b.startsAt);
  const what = `<b>${esc(b.product.title)}</b> on <b>${esc(when)}</b>`;
  const toSeller = event === "requested" || event === "cancelled_by_customer";
  const copy = {
    requested: ["New booking request", `${esc(b.customer.name)} wants to book ${what}. Please confirm or decline it.`, "/seller/bookings", "Review the request"],
    confirmed: ["Booking confirmed", `${esc(b.seller.storeName)} confirmed your booking for ${what}.`, "/account/bookings", "View my bookings"],
    declined: ["Booking declined", `Sorry, ${esc(b.seller.storeName)} can't take your booking for ${what}. Please pick another time.`, `/services/${b.product.slug}`, "Choose another time"],
    completed: ["Thanks for booking", `Your session for ${what} is marked as completed.`, `/services/${b.product.slug}`, "Leave a review"],
    cancelled_by_seller: ["Booking cancelled", `${esc(b.seller.storeName)} cancelled your booking for ${what}.`, "/account/bookings", "View my bookings"],
    cancelled_by_customer: ["Booking cancelled", `${esc(b.customer.name)} cancelled their booking for ${what}.`, "/seller/bookings", "Open bookings"],
  }[event];
  const to = toSeller ? b.seller.user.email : b.customer.email;
  const name = toSeller ? b.seller.user.name : b.customer.name;
  await enqueue({
    to,
    subject: `${copy[0]}: ${b.product.title}`,
    text: `${copy[1].replace(/<[^>]+>/g, "")}\n${abs(copy[2])}`,
    html: layout({ heading: copy[0], bodyHtml: p(`Hi ${firstName(name)},`) + p(copy[1]), cta: { href: copy[2], label: copy[3] } }),
  });
}

export async function notifyListingReviewed(productId: string, approved: boolean) {
  const prod = await prisma.product.findUnique({ where: { id: productId }, include: { seller: { include: { user: { select: { email: true, name: true } } } } } });
  if (!prod) return;
  await enqueue({
    to: prod.seller.user.email,
    subject: approved ? `Your listing is live: ${prod.title}` : `Your listing needs changes: ${prod.title}`,
    text: approved ? `"${prod.title}" was approved and is now live on ${BRAND}.` : `"${prod.title}" wasn't approved. Please check our listing rules, edit it and resubmit: ${abs(`/seller/products/${prod.id}`)}`,
    html: layout({
      heading: approved ? "Your listing is live" : "Your listing needs changes",
      bodyHtml: p(`Hi ${firstName(prod.seller.user.name)},`) + p(approved ? `<b>${esc(prod.title)}</b> was approved and buyers can see it now.` : `<b>${esc(prod.title)}</b> wasn't approved. Please make sure it follows the listing rules (no restricted items, clear photos and description), then edit and resubmit it.`),
      cta: approved ? { href: `/products/${prod.slug}`, label: "See your listing" } : { href: `/seller/products/${prod.id}`, label: "Edit listing" },
    }),
  });
}

export async function notifySellerStatus(sellerId: string, status: string) {
  if (status !== "APPROVED" && status !== "REJECTED" && status !== "SUSPENDED") return;
  const s = await prisma.seller.findUnique({ where: { id: sellerId }, include: { user: { select: { email: true, name: true } } } });
  if (!s) return;
  const copy = {
    APPROVED: ["Your store is approved", `<b>${esc(s.storeName)}</b> is approved. You can now add products and services. Each new listing is checked by the admin before it goes live.`, "/seller", "Open seller dashboard"],
    REJECTED: ["Store application not approved", `Sorry, <b>${esc(s.storeName)}</b> wasn't approved. Reply to this email or contact the admin if you'd like to know more.`, "/", `Back to ${BRAND}`],
    SUSPENDED: ["Your store is suspended", `<b>${esc(s.storeName)}</b> has been suspended and your listings are hidden. Please contact the admin.`, "/", `Back to ${BRAND}`],
  }[status];
  await enqueue({ to: s.user.email, subject: copy[0], text: copy[1].replace(/<[^>]+>/g, ""), html: layout({ heading: copy[0], bodyHtml: p(`Hi ${firstName(s.user.name)},`) + p(copy[1]), cta: { href: copy[2], label: copy[3] } }) });
}

export async function notifyPayoutSent(payoutId: string) {
  const po = await prisma.payout.findUnique({ where: { id: payoutId }, include: { order: { select: { number: true } }, seller: { include: { user: { select: { email: true, name: true } } } } } });
  if (!po) return;
  const amount = formatMoney(po.amount, po.currency);
  await enqueue({
    to: po.seller.user.email,
    subject: `Payout sent: ${amount}`,
    text: `We've sent ${amount}${po.order ? ` for order #${po.order.number}` : ""} to your bank account${po.seller.bankName ? ` (${po.seller.bankName})` : ""}. It may take 1 to 2 working days to appear.`,
    html: layout({
      heading: "Payout sent",
      bodyHtml: p(`Hi ${firstName(po.seller.user.name)}, we've sent <b>${esc(amount)}</b>${po.order ? ` for order #${po.order.number}` : ""} to your bank account${po.seller.bankName ? ` (${esc(po.seller.bankName)})` : ""}.`) + p("It may take 1 to 2 working days to appear."),
      cta: { href: "/seller/payouts", label: "View payouts" },
    }),
  });
}

// ---------- Monthly listing fees (services and SiswaRunner) ----------

const PASS_PAGE = { SERVICE: "/seller/listing-fee", RIDER: "/siswarunner/join" } as const;
const PASS_WHAT = { SERVICE: "Your services", RIDER: "Your SiswaRunner profile" } as const;

export async function notifyPassPaid(passId: string) {
  const pass = await prisma.listingPass.findUnique({ where: { id: passId }, include: { user: { select: { email: true, name: true } } } });
  if (!pass || pass.status !== "PAID" || !pass.endsAt) return;
  const months = `${pass.months} month${pass.months > 1 ? "s" : ""}`;
  const until = formatDate(pass.endsAt);
  await enqueue({
    to: pass.user.email,
    subject: `Receipt: ${PASS_LABEL[pass.kind]} (${months})`,
    text: `Thanks! We received ${formatMoney(pass.amount)} for ${months} of the ${PASS_LABEL[pass.kind]}. ${PASS_WHAT[pass.kind]} will stay listed until ${until}.`,
    html: layout({
      heading: "Payment received",
      bodyHtml: p(`Hi ${firstName(pass.user.name)}, thanks! We received <b>${esc(formatMoney(pass.amount))}</b> for ${months} of the ${esc(PASS_LABEL[pass.kind])}.`) + p(`${esc(PASS_WHAT[pass.kind])} will stay listed until <b>${esc(until)}</b>.`),
      cta: { href: PASS_PAGE[pass.kind], label: "View my listing fee" },
    }),
  });
}

/**
 * Daily: tells service sellers and riders 3 days before their listing is hidden, and on the day it is.
 * Each person falls in each one-day window once, so nobody gets the same email twice.
 */
export async function sendPassReminders(now = new Date()) {
  const s = await getSettings();
  const day = 864e5;
  const [sellers, riders] = await Promise.all([
    prisma.seller.findMany({
      where: { status: "APPROVED", products: { some: { type: "SERVICE", status: { in: ["ACTIVE", "PENDING"] } } } },
      select: { servicePassUntil: true, user: { select: { email: true, name: true } } },
    }),
    prisma.rider.findMany({ where: { status: "APPROVED" }, select: { passUntil: true, user: { select: { email: true, name: true } } } }),
  ]);
  const people = [
    ...sellers.map((x) => ({ kind: "SERVICE" as const, until: listedUntil(x.servicePassUntil, s), user: x.user })),
    ...riders.map((x) => ({ kind: "RIDER" as const, until: listedUntil(x.passUntil, s), user: x.user })),
  ];
  const mails = [];
  for (const x of people) {
    const left = x.until.getTime() - now.getTime();
    const soon = left >= 2 * day && left < 3 * day;
    const hidden = left < 0 && left >= -day;
    if (!soon && !hidden) continue;
    const fee = formatMoney(monthlyFee(s, x.kind));
    const what = x.kind === "SERVICE" ? { name: "Your services", are: "are", it: "them" } : { name: "Your SiswaRunner profile", are: "is", it: "it" };
    const subject = soon ? `${PASS_LABEL[x.kind]} due on ${formatDate(x.until)}` : `${what.name} ${what.are} now hidden`;
    const line = soon
      ? `${what.name} will be hidden from ${BRAND} on ${formatDate(x.until)} unless you pay the ${PASS_LABEL[x.kind]} (${fee} a month).`
      : `${what.name} ${what.are} hidden from ${BRAND} because the ${PASS_LABEL[x.kind]} (${fee} a month) is due. Pay it to show ${what.it} again straight away.`;
    mails.push({
      to: x.user.email,
      subject,
      text: `${line}\nPay here: ${BASE_URL}${PASS_PAGE[x.kind]}`,
      html: layout({ heading: subject, bodyHtml: p(`Hi ${firstName(x.user.name)},`) + p(esc(line)), cta: { href: PASS_PAGE[x.kind], label: "Pay listing fee" } }),
    });
  }
  await enqueue(mails);
  return mails.length;
}

// ---------- Marketing emails ----------

async function marketingRecipients(list: MailList, audience: "ALL" | "MEMBERS" | "SELLERS" = "ALL") {
  const pref = list === "news" ? { emailAnnouncements: true } : { emailWeekly: true };
  const where: Prisma.UserWhereInput = {
    ...pref,
    emailVerified: { not: null },
    ...(audience === "MEMBERS" ? { OR: [{ memberType: { not: null } }, { role: "ADMIN" }] } : {}),
    ...(audience === "SELLERS" ? { seller: { status: "APPROVED" } } : {}),
  };
  const users = await prisma.user.findMany({ where, select: { email: true, name: true } });
  const out = new Map(users.map((u) => [u.email.toLowerCase(), u.name as string | null]));
  if (audience === "ALL") {
    // Newsletter sign-ups who don't have an account (or whose account didn't opt out).
    const optedOut = new Set((await prisma.user.findMany({ where: { NOT: pref }, select: { email: true } })).map((u) => u.email.toLowerCase()));
    for (const s of await prisma.newsletterSubscriber.findMany({ select: { email: true } })) {
      const e = s.email.toLowerCase();
      if (!out.has(e) && !optedOut.has(e)) out.set(e, null);
    }
  }
  return [...out.entries()].map(([email, name]) => ({ email, name }));
}

export async function sendAnnouncement(announcementId: string) {
  const a = await prisma.announcement.findUnique({ where: { id: announcementId } });
  if (!a) return 0;
  const people = await marketingRecipients("news", a.audience);
  const bodyHtml = a.body.split(/\n{2,}/).map((para) => p(esc(para).replace(/\n/g, "<br>"))).join("");
  const mails = people.map(({ email, name }) => {
    const x = marketingExtras(email, "news");
    return {
      to: email,
      kind: "marketing" as const,
      headers: x.headers,
      subject: a.title,
      text: `${a.title}\n\n${a.body}${a.link ? `\n\n${abs(a.link)}` : ""}\n\n${x.footerText}`,
      html: layout({ heading: a.title, bodyHtml: (name ? p(`Hi ${firstName(name)},`) : "") + bodyHtml, cta: a.link ? { href: a.link, label: "Find out more" } : undefined, footerHtml: x.footerHtml }),
    };
  });
  await enqueue(mails);
  await prisma.announcement.update({ where: { id: a.id }, data: { recipients: mails.length } });
  return mails.length;
}

/** Weekly roundup of listings approved in the last 7 days. Returns the number of emails queued. */
export async function sendWeeklyDigest(force = false) {
  const settings = await prisma.platformSetting.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });
  if (!force && settings.lastDigestAt && Date.now() - settings.lastDigestAt.getTime() < 6 * 86400e3) return 0;
  const since = new Date(Date.now() - 7 * 86400e3);
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE", seller: { status: "APPROVED" }, createdAt: { gt: since }, OR: [{ type: "PRODUCT" }, await publicServiceWhere()] },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: 8,
    include: { seller: { select: { storeName: true } } },
  });
  await prisma.platformSetting.update({ where: { id: "default" }, data: { lastDigestAt: new Date() } });
  if (!products.length) return 0;
  const grid = products
    .map((pr) => {
      const img = pr.images[0];
      return `<tr><td style="padding:8px 0;border-bottom:1px solid #f1f5f9;width:72px">${img ? `<img src="${esc(abs(img))}" alt="" width="64" height="64" style="border-radius:10px;object-fit:cover;display:block">` : ""}</td>
<td style="padding:8px 12px;border-bottom:1px solid #f1f5f9"><a href="${esc(abs(`/${pr.type === "SERVICE" ? "services" : "products"}/${pr.slug}`))}" style="color:#0f172a;font-weight:600;text-decoration:none">${esc(pr.title)}</a><br><span style="color:#64748b;font-size:13px">${esc(pr.seller.storeName)}</span></td>
<td style="padding:8px 0;border-bottom:1px solid #f1f5f9;text-align:right;font-weight:600;white-space:nowrap">${esc(formatMoney(pr.price))}</td></tr>`;
    })
    .join("");
  const people = await marketingRecipients("weekly");
  const mails = people.map(({ email, name }) => {
    const x = marketingExtras(email, "weekly");
    return {
      to: email,
      kind: "marketing" as const,
      headers: x.headers,
      subject: `New this week on ${BRAND}`,
      text: `New this week on ${BRAND}:\n${products.map((pr) => `- ${pr.title} (${formatMoney(pr.price)}): ${abs(`/${pr.type === "SERVICE" ? "services" : "products"}/${pr.slug}`)}`).join("\n")}\n\n${x.footerText}`,
      html: layout({
        heading: "New this week",
        bodyHtml: (name ? p(`Hi ${firstName(name)}, here's what fellow FSG students and staff listed this week.`) : p("Here's what fellow FSG students and staff listed this week.")) + `<table style="width:100%;border-collapse:collapse">${grid}</table>`,
        cta: { href: "/products?sort=newest", label: "See everything new" },
        footerHtml: x.footerHtml,
      }),
    };
  });
  return enqueue(mails);
}
