import { prisma } from "./prisma";

export const REF_COOKIE = "fsg_ref";

/** Unpaid Siswapreneur balance = commission on paid orders minus payouts already made. */
export async function affiliateBalance(affiliateId: string) {
  const [earned, paid] = await Promise.all([
    prisma.orderItem.aggregate({ where: { order: { affiliateId, status: "PAID" } }, _sum: { affiliateCommission: true } }),
    prisma.affiliatePayout.aggregate({ where: { affiliateId }, _sum: { amount: true } }),
  ]);
  const total = earned._sum.affiliateCommission ?? 0;
  const out = paid._sum.amount ?? 0;
  return { earned: total, paidOut: out, balance: total - out };
}

export function shareLink(base: string, code: string, path = "/") {
  return `${base}/r/${code}${path === "/" ? "" : `?to=${encodeURIComponent(path)}`}`;
}
