import type { PassKind, PlatformSetting, Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { getSettings } from "./settings";

/*
 * Monthly listing fees ("passes") for service sellers and SiswaRunner riders.
 * No money for services or rider trips goes through the site (customers pay the seller
 * or rider directly), so instead of a commission they pay a flat monthly fee via Billplz.
 * - Everyone is free until PlatformSetting.listingFreeUntil (the launch promo).
 * - After that, a seller's services and a rider's profile are public only while their pass is active.
 * - Paying adds whole months on top of whatever is left (or on top of the free period).
 */

/** Launch promo: the first 3 months after going live (1 Dec 2026) are free. Admin can change it in settings. */
export const DEFAULT_FREE_UNTIL = new Date("2027-03-01T00:00:00+08:00");
export const PASS_MONTHS = [1, 3, 6] as const;
export const PASS_LABEL: Record<PassKind, string> = { SERVICE: "Services listing fee", RIDER: "SiswaRunner fee" };

type FeeSettings = Pick<PlatformSetting, "serviceFeeMonthly" | "riderFeeMonthly" | "listingFreeUntil">;

export const freeUntil = (s: FeeSettings) => s.listingFreeUntil ?? DEFAULT_FREE_UNTIL;
export const monthlyFee = (s: FeeSettings, kind: PassKind) => (kind === "SERVICE" ? s.serviceFeeMonthly : s.riderFeeMonthly);

/** When the listing stops being public: the later of the paid pass and the free period. */
export function listedUntil(passUntil: Date | null | undefined, s: FeeSettings) {
  const free = freeUntil(s);
  return passUntil && passUntil > free ? passUntil : free;
}

export const isListed = (passUntil: Date | null | undefined, s: FeeSettings, now = new Date()) => listedUntil(passUntil, s) > now;

export function addMonths(d: Date, months: number) {
  const out = new Date(d);
  out.setMonth(out.getMonth() + months);
  return out;
}

/** Services shown to the public: approved, active, and the seller's fee is paid (or still in the free period). */
export async function publicServiceWhere(now = new Date()): Promise<Prisma.ProductWhereInput> {
  const s = await getSettings();
  const free = now < freeUntil(s);
  return { status: "ACTIVE", type: "SERVICE", seller: { status: "APPROVED", ...(!free && { servicePassUntil: { gt: now } }) } };
}

/** Riders shown on SiswaRunner: approved and the fee is paid (or still in the free period). */
export async function publicRiderWhere(now = new Date()): Promise<Prisma.RiderWhereInput> {
  const s = await getSettings();
  const free = now < freeUntil(s);
  return { status: "APPROVED", ...(!free && { passUntil: { gt: now } }) };
}

async function currentUntil(tx: Prisma.TransactionClient, userId: string, kind: PassKind) {
  if (kind === "SERVICE") return (await tx.seller.findUnique({ where: { userId }, select: { servicePassUntil: true } }))?.servicePassUntil ?? null;
  return (await tx.rider.findUnique({ where: { userId }, select: { passUntil: true } }))?.passUntil ?? null;
}

/**
 * Marks a pass paid and extends the seller's or rider's listing. Safe to call twice
 * (the Billplz callback and the return page can both arrive): only the first call extends.
 */
export async function activatePass(passId: string, paidAt = new Date()) {
  const settings = await getSettings();
  return prisma.$transaction(async (tx) => {
    const pass = await tx.listingPass.findUnique({ where: { id: passId } });
    if (!pass || pass.status === "PAID") return null;
    const before = await currentUntil(tx, pass.userId, pass.kind);
    const now = new Date();
    // Start after whatever is left: an unexpired pass, or the free period.
    const startsAt = [now, before, freeUntil(settings)].reduce<Date>((a, b) => (b && b > a ? b : a), now);
    const endsAt = addMonths(startsAt, pass.months);
    const claimed = await tx.listingPass.updateMany({ where: { id: pass.id, status: { not: "PAID" } }, data: { status: "PAID", paidAt, startsAt, endsAt } });
    if (!claimed.count) return null;
    if (pass.kind === "SERVICE") await tx.seller.update({ where: { userId: pass.userId }, data: { servicePassUntil: endsAt } });
    else await tx.rider.update({ where: { userId: pass.userId }, data: { passUntil: endsAt } });
    return { ...pass, status: "PAID" as const, startsAt, endsAt };
  });
}

/** Short status line for dashboards: "Free until …", "Paid until …" or "Unpaid since … (hidden)". */
export function passStatus(passUntil: Date | null | undefined, s: FeeSettings, now = new Date()) {
  const until = listedUntil(passUntil, s);
  const listed = until > now;
  const fmt = (d: Date) => d.toLocaleDateString("en-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium" });
  const paid = Boolean(passUntil && passUntil > freeUntil(s));
  return { listed, until, paid, text: listed ? `${paid ? "Paid" : "Free"} until ${fmt(until)}` : `Unpaid since ${fmt(until)}, hidden` };
}
