import { prisma } from "./prisma";

export async function getSettings() {
  return prisma.platformSetting.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });
}

export function shippingFor(subtotal: number, s: { shippingFlat: number; freeShippingAt: number }) {
  return subtotal >= s.freeShippingAt ? 0 : s.shippingFlat;
}
