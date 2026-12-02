import { headers } from "next/headers";
import { prisma } from "./prisma";

/**
 * Fixed-window rate limit stored in Postgres, so it holds across Vercel's serverless instances.
 * Returns true when the action is allowed.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSeconds * 1000);
  try {
    const row = await prisma.$transaction(async (tx) => {
      const existing = await tx.rateLimit.findUnique({ where: { key } });
      if (!existing || existing.resetAt < now) {
        return tx.rateLimit.upsert({ where: { key }, update: { count: 1, resetAt }, create: { key, count: 1, resetAt } });
      }
      return tx.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
    });
    // Occasionally clear out expired rows.
    if (Math.random() < 0.02) await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } });
    return row.count <= limit;
  } catch {
    return true; // never lock people out because the limiter itself failed
  }
}

/** Best-effort client IP from Vercel's proxy headers. */
export async function clientIp(h?: Headers | Record<string, unknown>) {
  const get = (k: string) => {
    if (!h) return null;
    if (h instanceof Headers) return h.get(k);
    const v = (h as Record<string, unknown>)[k];
    return typeof v === "string" ? v : null;
  };
  const source = h ?? (await headers());
  const value = h ? get("x-forwarded-for") ?? get("x-real-ip") : (source as Headers).get("x-forwarded-for") ?? (source as Headers).get("x-real-ip");
  return (value ?? "unknown").split(",")[0].trim();
}

export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";
