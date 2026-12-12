"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession, requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSlotOpen } from "@/lib/booking";
import { rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { notifyBooking, safely } from "@/lib/notify";
import { publicServiceWhere } from "@/lib/passes";

export type BookingState = { error: string; ok?: boolean };

const bookSchema = z.object({
  productId: z.string().min(1),
  startsAt: z.string().datetime({ message: "Pick a time slot" }),
  phone: z.string().trim().min(8, "Enter a phone number the provider can reach").max(30),
  note: z.string().trim().max(500).optional(),
});

export async function bookService(_: BookingState, form: FormData): Promise<BookingState> {
  const session = await getSession();
  if (!session?.user) return { error: "Please sign in to book." };
  if (!(await rateLimit(`book:${session.user.id}`, 10, 3600))) return { error: TOO_MANY };
  const parsed = bookSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { productId, phone, note } = parsed.data;
  const startsAt = new Date(parsed.data.startsAt);

  const service = await prisma.product.findFirst({ where: { id: productId, ...(await publicServiceWhere()) }, include: { seller: true } });
  if (!service || !service.durationMins) return { error: "This service is no longer available." };
  if (service.seller.userId === session.user.id) return { error: "You can't book your own service." };
  if (!(await isSlotOpen(productId, startsAt))) return { error: "Sorry, that slot was just taken. Please pick another time." };

  const booking = await prisma.booking.create({
    data: {
      productId, sellerId: service.sellerId, customerId: session.user.id, startsAt,
      endsAt: new Date(startsAt.getTime() + service.durationMins * 6e4), phone, note: note || null, price: service.price,
    },
  });
  await safely(() => notifyBooking(booking.id, "requested"));
  revalidatePath(`/services/${service.slug}`);
  revalidatePath("/account/bookings");
  return { error: "", ok: true };
}

export async function cancelMyBooking(form: FormData) {
  const session = await getSession();
  if (!session?.user) return;
  const id = z.string().parse(form.get("id"));
  const { count } = await prisma.booking.updateMany({ where: { id, customerId: session.user.id, status: { in: ["PENDING", "CONFIRMED"] } }, data: { status: "CANCELLED" } });
  if (count) await safely(() => notifyBooking(id, "cancelled_by_customer"));
  revalidatePath("/account/bookings");
}

export async function updateBooking(form: FormData) {
  const { seller } = await requireSeller();
  const { id, action } = z.object({ id: z.string(), action: z.enum(["confirm", "decline", "complete", "cancel"]) }).parse(Object.fromEntries(form));
  const next = { confirm: "CONFIRMED", decline: "DECLINED", complete: "COMPLETED", cancel: "CANCELLED" } as const;
  const allowedFrom = { confirm: ["PENDING"], decline: ["PENDING"], complete: ["CONFIRMED"], cancel: ["CONFIRMED"] } as const;
  const { count } = await prisma.booking.updateMany({
    where: { id, sellerId: seller.id, status: { in: [...allowedFrom[action]] } },
    data: { status: next[action] },
  });
  const event = { confirm: "confirmed", decline: "declined", complete: "completed", cancel: "cancelled_by_seller" } as const;
  if (count) await safely(() => notifyBooking(id, event[action]));
  revalidatePath("/seller/bookings");
  revalidatePath("/seller");
}
