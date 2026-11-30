export const CURRENCY = (process.env.NEXT_PUBLIC_CURRENCY || "myr").toLowerCase();

const LOCALE: Record<string, string> = { myr: "en-MY", usd: "en-US", sgd: "en-SG", eur: "de-DE", gbp: "en-GB" };

/** Format an integer amount in minor units (sen / cents). */
export function formatMoney(minor: number, currency: string = CURRENCY) {
  return new Intl.NumberFormat(LOCALE[currency] ?? "en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(minor / 100);
}

export function formatDate(d: Date | string) {
  return new Intl.DateTimeFormat("en-MY", { dateStyle: "medium" }).format(new Date(d));
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export function discountPercent(price: number, compareAt?: number | null) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
