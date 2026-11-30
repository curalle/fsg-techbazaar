import type { Point } from "@/components/sales-chart";

/** Buckets rows into one point per day for the last `days` days (zero-filled). */
export function dailySeries(rows: { date: Date; amount: number; orderId: string }[], days = 30): Point[] {
  const map = new Map<string, { revenue: number; orders: Set<string> }>();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    map.set(d.toISOString().slice(0, 10), { revenue: 0, orders: new Set() });
  }
  for (const r of rows) {
    const key = r.date.toISOString().slice(0, 10);
    const bucket = map.get(key);
    if (bucket) {
      bucket.revenue += r.amount;
      bucket.orders.add(r.orderId);
    }
  }
  return [...map].map(([date, b]) => ({ date, revenue: b.revenue, orders: b.orders.size }));
}

export function daysAgo(n: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (n - 1));
  return d;
}
