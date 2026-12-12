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

/** WhatsApp chat link for a Malaysian number written like "012-345 6789" or "+60 12-345 6789". */
export function waLink(phone: string, text?: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0/, "60");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telLink(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function timeAgo(d: Date | string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  const units: [number, string][] = [[31536000, "y"], [2592000, "mo"], [604800, "w"], [86400, "d"], [3600, "h"], [60, "m"]];
  for (const [n, u] of units) if (s >= n) return `${Math.floor(s / n)}${u} ago`;
  return "just now";
}

/** "Nur Aisyah Rahman" -> "Nur Aisyah R." so full names aren't shown to the public. */
export function publicName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(" ")} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
