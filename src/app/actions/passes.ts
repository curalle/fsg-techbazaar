"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { rateLimit } from "@/lib/rate-limit";
import { billplzConfigured, createBill } from "@/lib/payments/billplz";
import { activatePass, monthlyFee, PASS_LABEL, PASS_MONTHS } from "@/lib/passes";
import { notifyPassPaid, safely } from "@/lib/notify";
import { PASS_RETURN } from "@/lib/pass-payments";
import { BRAND } from "@/lib/brand";
import { formatMoney } from "@/lib/format";
import type { FormState } from "@/components/forms/action-form";

const RETURN_TO = PASS_RETURN;

/** Seller or rider pays for 1, 3 or 6 months through Billplz. */
export async function buyPass(form: FormData) {
  const user = await requireUser(undefined, "/");
  const { kind, months } = z
    .object({ kind: z.enum(["SERVICE", "RIDER"]), months: z.coerce.number().refine((m) => (PASS_MONTHS as readonly number[]).includes(m)) })
    .parse(Object.fromEntries(form));
  const back = RETURN_TO[kind];

  const owner =
    kind === "SERVICE"
      ? await prisma.seller.findUnique({ where: { userId: user.id }, select: { status: true, phone: true } })
      : await prisma.rider.findUnique({ where: { userId: user.id }, select: { status: true, phone: true } });
  if (!owner || owner.status === "REJECTED" || owner.status === "SUSPENDED") redirect(`${back}?error=profile`);
  if (!billplzConfigured()) redirect(`${back}?error=offline`);
  if (!(await rateLimit(`pass:${user.id}`, 10, 3600))) redirect(`${back}?error=limit`);

  const settings = await getSettings();
  const amount = monthlyFee(settings, kind) * months;
  if (amount <= 0) redirect(`${back}?error=free`);

  const pass = await prisma.listingPass.create({ data: { userId: user.id, kind, months, amount } });
  let url: string;
  try {
    const bill = await createBill({
      email: user.email!,
      name: user.name,
      mobile: owner.phone,
      amount,
      description: `${BRAND} ${PASS_LABEL[kind]}, ${months} month${months > 1 ? "s" : ""} (${formatMoney(amount)})`,
      referenceLabel: "Pass",
      reference: pass.id,
    });
    await prisma.listingPass.update({ where: { id: pass.id }, data: { billId: bill.id, paymentUrl: bill.url } });
    url = bill.url;
  } catch (err) {
    console.error("billplz pass bill failed", err);
    await prisma.listingPass.update({ where: { id: pass.id }, data: { status: "CANCELLED" } });
    redirect(`${back}?error=gateway`);
  }
  redirect(url);
}

const admin = () => requireUser(["ADMIN"], "/admin");

/** Admin records a fee paid in cash or by bank transfer. */
export async function recordManualPass(_: FormState, form: FormData): Promise<FormState> {
  await admin();
  const parsed = z
    .object({
      email: z.string().trim().toLowerCase().email("Enter the member's email"),
      kind: z.enum(["SERVICE", "RIDER"]),
      months: z.coerce.number().int().min(1).max(12),
      amount: z.coerce.number().min(0).max(10000),
      note: z.string().trim().max(200).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const user = await prisma.user.findUnique({ where: { email: d.email }, include: { seller: true, rider: true } });
  if (!user) return { error: "No account with that email." };
  if (d.kind === "SERVICE" && !user.seller) return { error: "That account has no seller store." };
  if (d.kind === "RIDER" && !user.rider) return { error: "That account has no SiswaRunner profile." };
  const pass = await prisma.listingPass.create({
    data: { userId: user.id, kind: d.kind, months: d.months, amount: Math.round(d.amount * 100), method: "manual", note: d.note || null },
  });
  const done = await activatePass(pass.id);
  if (done) await safely(() => notifyPassPaid(pass.id));
  revalidatePath("/admin/passes");
  return { error: "", ok: true, message: `Recorded. ${user.name} is listed until ${done?.endsAt.toLocaleDateString("en-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium" })}.` };
}

/** Admin sets the monthly fees and the end of the free period. */
export async function updateListingFees(_: FormState, form: FormData): Promise<FormState> {
  await admin();
  const parsed = z
    .object({
      serviceFee: z.coerce.number().min(0).max(1000),
      riderFee: z.coerce.number().min(0).max(1000),
      freeUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date the free period ends"),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = {
    serviceFeeMonthly: Math.round(d.serviceFee * 100),
    riderFeeMonthly: Math.round(d.riderFee * 100),
    listingFreeUntil: new Date(`${d.freeUntil}T00:00:00+08:00`),
  };
  await prisma.platformSetting.upsert({ where: { id: "default" }, update: data, create: { id: "default", ...data } });
  revalidatePath("/admin/passes");
  revalidatePath("/", "layout");
  return { error: "", ok: true, message: "Listing fees saved." };
}
