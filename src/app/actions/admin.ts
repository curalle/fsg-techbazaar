"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGateway } from "@/lib/payments";
import { affiliateBalance } from "@/lib/affiliate";
import { slugify } from "@/lib/format";
import type { FormState } from "@/components/forms/action-form";
import { flushOutbox, notifyListingReviewed, notifyPayoutSent, notifySellerStatus, safely, sendAnnouncement } from "@/lib/notify";

const admin = () => requireUser(["ADMIN"], "/admin");

export async function setSellerStatus(form: FormData) {
  await admin();
  const { id, status } = z.object({ id: z.string(), status: z.enum(["APPROVED", "REJECTED", "SUSPENDED", "PENDING"]) }).parse(Object.fromEntries(form));
  const before = await prisma.seller.findUnique({ where: { id }, select: { status: true } });
  const seller = await prisma.seller.update({ where: { id }, data: { status } });
  if (before?.status !== status) await safely(() => notifySellerStatus(id, status));
  if (status === "APPROVED") await prisma.user.updateMany({ where: { id: seller.userId, role: "CUSTOMER" }, data: { role: "SELLER" } });
  revalidatePath("/admin", "layout");
}

export async function moderateProduct(form: FormData) {
  await admin();
  const { id, action } = z.object({ id: z.string(), action: z.enum(["approve", "reject", "feature", "unfeature"]) }).parse(Object.fromEntries(form));
  const data =
    action === "approve" ? { status: "ACTIVE" as const } :
    action === "reject" ? { status: "REJECTED" as const, featured: false } :
    { featured: action === "feature" };
  const before = await prisma.product.findUnique({ where: { id }, select: { status: true } });
  await prisma.product.update({ where: { id }, data });
  if ((action === "approve" || action === "reject") && before?.status !== data.status) await safely(() => notifyListingReviewed(id, action === "approve"));
  revalidatePath("/admin/products");
  revalidatePath("/");
}

const settingsSchema = z.object({
  commissionPercent: z.coerce.number().min(0).max(50),
});

export async function updateSettings(_: { error: string; ok?: boolean }, form: FormData) {
  await admin();
  const parsed = settingsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = { commissionRate: d.commissionPercent / 100 };
  await prisma.platformSetting.upsert({ where: { id: "default" }, update: data, create: { id: "default", ...data } });
  revalidatePath("/admin/settings");
  return { error: "", ok: true };
}

/** Retries a held/failed payout through Stripe Connect, or records a manual bank transfer. */
export async function settlePayout(form: FormData) {
  await admin();
  const { id, mode } = z.object({ id: z.string(), mode: z.enum(["retry", "manual"]) }).parse(Object.fromEntries(form));
  const payout = await prisma.payout.findUnique({ where: { id }, include: { seller: true, order: true } });
  if (!payout || payout.status === "PAID") return;
  if (mode === "manual") {
    await prisma.payout.update({ where: { id }, data: { status: "PAID", note: "Settled manually by admin" } });
    await safely(() => notifyPayoutSent(id));
  } else {
    const gateway = getGateway();
    if (!payout.seller.stripeAccountId || !payout.seller.payoutsEnabled || !gateway.transferToSeller) {
      await prisma.payout.update({ where: { id }, data: { note: "Seller still has no active Stripe account" } });
    } else {
      try {
        const { transferId } = await gateway.transferToSeller({
          orderId: payout.orderId ?? payout.id,
          currency: payout.currency,
          amount: payout.amount,
          destinationAccountId: payout.seller.stripeAccountId,
        });
        await prisma.payout.update({ where: { id }, data: { status: "PAID", stripeTransferId: transferId, note: null } });
        await safely(() => notifyPayoutSent(id));
      } catch (e) {
        await prisma.payout.update({ where: { id }, data: { status: "FAILED", note: (e as Error).message.slice(0, 300) } });
      }
    }
  }
  revalidatePath("/admin/payouts");
}

/* ---------- SiswaRunner, Siswapreneur ---------- */

export async function setRiderStatus(form: FormData) {
  await admin();
  const { id, status } = z.object({ id: z.string(), status: z.enum(["APPROVED", "SUSPENDED", "PENDING"]) }).parse(Object.fromEntries(form));
  await prisma.rider.update({ where: { id }, data: { status } });
  revalidatePath("/admin", "layout");
  revalidatePath("/siswarunner");
}

export async function setAffiliateStatus(form: FormData) {
  await admin();
  const { id, status } = z.object({ id: z.string(), status: z.enum(["ACTIVE", "SUSPENDED"]) }).parse(Object.fromEntries(form));
  await prisma.affiliate.update({ where: { id }, data: { status } });
  revalidatePath("/admin/affiliates");
}

/** Records a bank transfer the admin made to a Siswapreneur. */
export async function payAffiliate(_: FormState, form: FormData): Promise<FormState> {
  await admin();
  const parsed = z.object({ id: z.string(), amount: z.coerce.number().positive("Enter an amount"), note: z.string().trim().max(200).optional() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const amount = Math.round(parsed.data.amount * 100);
  const { balance } = await affiliateBalance(parsed.data.id);
  if (amount > balance) return { error: `That's more than the balance of RM${(balance / 100).toFixed(2)}.` };
  await prisma.affiliatePayout.create({ data: { affiliateId: parsed.data.id, amount, note: parsed.data.note || null } });
  revalidatePath("/admin/affiliates");
  return { error: "", ok: true, message: "Payout recorded." };
}

/* ---------- Vouchers ---------- */

const optionalDate = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional();
const voucherSchema = z
  .object({
    id: z.string().optional(),
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Codes are 3 to 20 letters or numbers"),
    description: z.string().trim().max(200).optional(),
    type: z.enum(["CASH", "SHIPPING"]),
    kind: z.enum(["FIXED", "PERCENT"]),
    value: z.coerce.number().positive("Enter the discount value"),
    maxDiscount: z.union([z.literal(""), z.coerce.number().min(0)]).optional(),
    minSpend: z.union([z.literal(""), z.coerce.number().min(0)]).optional(),
    usageLimit: z.union([z.literal(""), z.coerce.number().int().min(1)]).optional(),
    perUserLimit: z.coerce.number().int().min(1).max(100).default(1),
    startsAt: optionalDate,
    expiresAt: optionalDate,
    active: z.string().optional(),
  })
  .refine((v) => v.kind === "FIXED" || v.value <= 100, { message: "A percentage can't be more than 100", path: ["value"] });

const sen = (v: number | "" | undefined) => (v === "" || v === undefined ? null : Math.round(v * 100));
// Dates are typed in Malaysia time: a voucher starts at 00:00 and ends at 23:59 that day.
const myDate = (d: string | undefined, end = false) => (d ? new Date(`${d}T${end ? "23:59:59" : "00:00:00"}+08:00`) : null);

export async function saveVoucher(_: FormState, form: FormData): Promise<FormState> {
  await admin();
  const parsed = voucherSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = {
    code: d.code,
    description: d.description || null,
    type: d.type,
    kind: d.kind,
    value: d.kind === "PERCENT" ? Math.round(d.value) : Math.round(d.value * 100),
    maxDiscount: d.kind === "PERCENT" ? sen(d.maxDiscount) : null,
    minSpend: sen(d.minSpend) ?? 0,
    usageLimit: d.usageLimit === "" || d.usageLimit === undefined ? null : d.usageLimit,
    perUserLimit: d.perUserLimit,
    startsAt: myDate(d.startsAt || undefined),
    expiresAt: myDate(d.expiresAt || undefined, true),
    active: d.active === "on",
  };
  const clash = await prisma.voucher.findUnique({ where: { code: data.code } });
  if (clash && clash.id !== d.id) return { error: `${data.code} already exists.` };
  if (d.id) await prisma.voucher.update({ where: { id: d.id }, data });
  else await prisma.voucher.create({ data });
  revalidatePath("/admin/vouchers");
  return { error: "", ok: true, message: d.id ? "Voucher updated." : `Voucher ${data.code} created.` };
}

export async function toggleVoucher(form: FormData) {
  await admin();
  const { id } = z.object({ id: z.string() }).parse(Object.fromEntries(form));
  const v = await prisma.voucher.findUnique({ where: { id } });
  if (v) await prisma.voucher.update({ where: { id }, data: { active: !v.active } });
  revalidatePath("/admin/vouchers");
}

/* ---------- Faculties and board ---------- */

const facultySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(3, "Enter the faculty name").max(120),
  shortName: z.string().trim().min(2, "Enter a short name, e.g. FCIT").max(12),
  description: z.string().trim().min(10, "Add a short description").max(1000),
  location: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]).optional(),
  website: z.union([z.literal(""), z.string().trim().url("Website must start with https://")]).optional(),
  officeHours: z.string().trim().max(120).optional(),
  programmes: z.string().max(3000).optional(),
});

export async function saveFaculty(_: FormState, form: FormData): Promise<FormState> {
  await admin();
  const parsed = facultySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, programmes, ...d } = parsed.data;
  const data = {
    name: d.name, shortName: d.shortName.toUpperCase(), description: d.description,
    location: d.location || null, phone: d.phone || null, email: d.email || null, website: d.website || null, officeHours: d.officeHours || null,
    programmes: (programmes ?? "").split("\n").map((p) => p.trim()).filter(Boolean).slice(0, 40),
  };
  const clash = await prisma.faculty.findUnique({ where: { name: data.name } });
  if (clash && clash.id !== id) return { error: "A faculty with this name already exists." };
  if (id) await prisma.faculty.update({ where: { id }, data });
  else {
    let slug = slugify(data.shortName);
    if (await prisma.faculty.findUnique({ where: { slug } })) slug = slugify(data.name);
    await prisma.faculty.create({ data: { ...data, slug } });
  }
  revalidatePath("/admin/faculties");
  revalidatePath("/faculties", "layout");
  return { error: "", ok: true, message: id ? "Faculty updated." : "Faculty added." };
}

export async function deleteFaculty(form: FormData) {
  await admin();
  const { id } = z.object({ id: z.string() }).parse(Object.fromEntries(form));
  await prisma.$transaction([prisma.post.updateMany({ where: { facultyId: id }, data: { facultyId: null } }), prisma.faculty.delete({ where: { id } })]);
  revalidatePath("/admin/faculties");
  revalidatePath("/faculties", "layout");
}

export async function moderatePost(form: FormData) {
  await admin();
  const { id, action } = z.object({ id: z.string(), action: z.enum(["hide", "unhide", "pin", "unpin"]) }).parse(Object.fromEntries(form));
  const data = action === "hide" ? { hidden: true, pinned: false } : action === "unhide" ? { hidden: false } : { pinned: action === "pin" };
  await prisma.post.update({ where: { id }, data });
  revalidatePath("/board", "layout");
  revalidatePath("/admin/board");
}

/* ---------- Members ---------- */

export async function verifyMember(form: FormData) {
  await admin();
  const { id } = z.object({ id: z.string() }).parse(Object.fromEntries(form));
  await prisma.user.updateMany({ where: { id, emailVerified: null }, data: { emailVerified: new Date() } });
  await prisma.emailToken.deleteMany({ where: { userId: id } });
  revalidatePath("/admin", "layout");
}

const announcementSchema = z.object({
  title: z.string().trim().min(4, "Add a short title").max(120),
  body: z.string().trim().min(10, "Write a few more words").max(4000),
  link: z.string().trim().max(300).refine((v) => !v || /^\/(?![/\\])/.test(v) || /^https:\/\//.test(v), "Use a page on this site (starting with /) or an https:// link").optional(),
  audience: z.enum(["ALL", "MEMBERS", "SELLERS"]),
  email: z.literal("on").optional(),
  showOnSite: z.literal("on").optional(),
});

/** Publishes an announcement and, if asked, emails it to everyone who opted in. */
export async function createAnnouncement(_: FormState, form: FormData): Promise<FormState> {
  await admin();
  const parsed = announcementSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const a = await prisma.announcement.create({ data: { title: d.title, body: d.body, link: d.link || null, audience: d.audience, showOnSite: d.showOnSite === "on" } });
  const sent = d.email === "on" ? await sendAnnouncement(a.id) : 0;
  revalidatePath("/admin/announcements");
  revalidatePath("/");
  return { error: "", ok: true, message: d.email === "on" ? `Published. ${sent} email${sent === 1 ? "" : "s"} queued; they go out over the next few minutes.` : "Published on the site." };
}

export async function hideAnnouncement(form: FormData) {
  await admin();
  await prisma.announcement.update({ where: { id: z.string().parse(form.get("id")) }, data: { showOnSite: false } });
  revalidatePath("/admin/announcements");
  revalidatePath("/");
}

/** Sends queued emails now (useful after a big announcement), within one request. */
export async function flushEmailsNow() {
  await admin();
  await flushOutbox(25_000);
  revalidatePath("/admin/announcements");
}
