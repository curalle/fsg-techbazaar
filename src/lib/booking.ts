import type { ServiceAvailability } from "@prisma/client";
import { prisma } from "./prisma";

/** Malaysia has no daylight saving, so a fixed +08:00 offset is exact. */
const MY_OFFSET_MIN = 8 * 60;
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type DaySlots = { date: string; label: string; slots: { startsAt: string; label: string }[] };

/** Malaysia-time calendar date (YYYY-MM-DD) and weekday for an instant. */
function myParts(d: Date) {
  const local = new Date(d.getTime() + MY_OFFSET_MIN * 6e4);
  return { date: local.toISOString().slice(0, 10), weekday: local.getUTCDay() };
}

/** UTC instant for a Malaysia-time date + minutes from midnight. */
function myInstant(date: string, minutes: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + (minutes - MY_OFFSET_MIN) * 6e4);
}

export function formatSlot(d: Date) {
  return new Intl.DateTimeFormat("en-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(d);
}

export function formatTime(d: Date) {
  return new Intl.DateTimeFormat("en-MY", { timeZone: "Asia/Kuala_Lumpur", hour: "numeric", minute: "2-digit" }).format(d);
}

export function hoursSummary(av: Pick<ServiceAvailability, "weekday" | "startMin" | "endMin">[]) {
  const t = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""}${m < 720 ? "am" : "pm"}`;
  return [...av].sort((a, b) => a.weekday - b.weekday || a.startMin - b.startMin).map((a) => `${DAYS[a.weekday].slice(0, 3)} ${t(a.startMin)}–${t(a.endMin)}`);
}

/** Open slots for the next `days` days: inside the seller's hours, at least 2 hours ahead, not overlapping active bookings. */
export async function openSlots(productId: string, days = 14): Promise<DaySlots[]> {
  const product = await prisma.product.findUnique({ where: { id: productId }, include: { availability: true } });
  if (!product || !product.durationMins) return [];
  const duration = product.durationMins;
  const now = new Date();
  const earliest = new Date(now.getTime() + 2 * 36e5);
  const until = new Date(now.getTime() + (days + 1) * 864e5);
  const taken = await prisma.booking.findMany({
    where: { productId, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { lt: until }, endsAt: { gt: now } },
    select: { startsAt: true, endsAt: true },
  });

  const out: DaySlots[] = [];
  for (let i = 0; i < days; i++) {
    const { date, weekday } = myParts(new Date(now.getTime() + i * 864e5));
    const windows = product.availability.filter((a) => a.weekday === weekday);
    const slots: DaySlots["slots"] = [];
    for (const w of windows) {
      for (let m = w.startMin; m + duration <= w.endMin; m += duration) {
        const start = myInstant(date, m);
        const end = new Date(start.getTime() + duration * 6e4);
        if (start < earliest) continue;
        if (taken.some((b) => b.startsAt < end && b.endsAt > start)) continue;
        slots.push({ startsAt: start.toISOString(), label: formatTime(start) });
      }
    }
    slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    if (slots.length) {
      const label = new Intl.DateTimeFormat("en-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "short", day: "numeric", month: "short" }).format(myInstant(date, 12 * 60));
      out.push({ date, label, slots });
    }
  }
  return out;
}

/** True when `startsAt` is one of the open slots right now (re-checked at booking time). */
export async function isSlotOpen(productId: string, startsAt: Date) {
  const days = await openSlots(productId, 15);
  const iso = startsAt.toISOString();
  return days.some((d) => d.slots.some((s) => s.startsAt === iso));
}
