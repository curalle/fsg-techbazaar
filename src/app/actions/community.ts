"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession, requireMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { FormState } from "@/components/forms/action-form";
import { rateLimit, TOO_MANY } from "@/lib/rate-limit";

const photo = z
  .string()
  .trim()
  .max(500)
  .refine((v) => !v || /^https:\/\//.test(v) || v.startsWith("/"), "Photo links must start with https://")
  .optional();
const phone = z.string().trim().min(8, "Enter a phone number, e.g. 012-345 6789").max(30).regex(/^[+\d\s()-]+$/, "Phone numbers can only have digits, spaces, + and -");
const first = (e: z.ZodError) => e.issues[0].message;

/* ---------- SiswaRunner ---------- */

const riderSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(60),
  phone,
  whatsapp: z.union([z.literal(""), phone]).optional(),
  photo,
  area: z.string().trim().min(3, "Where do you ride?").max(120),
  vehicle: z.string().trim().min(3, "What do you ride?").max(80),
  rates: z.string().trim().min(2, "Tell students your rates").max(120),
  about: z.string().trim().max(500).optional(),
});

export async function saveRider(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireMember("/siswarunner/join");
  const parsed = riderSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: first(parsed.error) };
  const d = { ...parsed.data, whatsapp: parsed.data.whatsapp || null, photo: parsed.data.photo || null, about: parsed.data.about || null };
  const existing = await prisma.rider.findUnique({ where: { userId: user.id } });
  if (existing?.status === "SUSPENDED") return { error: "Your rider profile is suspended. Please contact the admin." };
  await prisma.rider.upsert({ where: { userId: user.id }, update: d, create: { ...d, userId: user.id } });
  revalidatePath("/siswarunner");
  return {
    error: "",
    ok: true,
    message: existing ? "Profile updated." : "Thanks! The admin will review your profile, usually within a day. It goes live once approved.",
  };
}

export async function toggleRiderAvailable() {
  const user = await requireMember("/siswarunner/join");
  const rider = await prisma.rider.findUnique({ where: { userId: user.id } });
  if (rider) await prisma.rider.update({ where: { id: rider.id }, data: { available: !rider.available } });
  revalidatePath("/siswarunner", "layout");
}

/* ---------- Siswapreneur ---------- */

async function uniqueCode(name: string) {
  const base = name.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) || "SISWA";
  for (let i = 0; i < 20; i++) {
    const code = `${base}${Math.floor(10 + Math.random() * 990)}`;
    if (!(await prisma.affiliate.findUnique({ where: { code } }))) return code;
  }
  return `SISWA${Date.now().toString(36).toUpperCase()}`;
}

const affiliateSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => !v || /^[A-Z0-9]{4,12}$/.test(v), "Codes are 4 to 12 letters or numbers, no spaces")
    .optional(),
  phone: z.union([z.literal(""), phone]).optional(),
  bankInfo: z.string().trim().max(200).optional(),
});

export async function joinSiswapreneur(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireMember("/siswapreneur");
  const parsed = affiliateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: first(parsed.error) };
  if (await prisma.affiliate.findUnique({ where: { userId: user.id } })) redirect("/siswapreneur");
  let code = parsed.data.code;
  if (code && (await prisma.affiliate.findUnique({ where: { code } }))) return { error: `${code} is taken. Try another code, or leave it empty and we'll make one for you.` };
  if (!code) code = await uniqueCode(user.name);
  await prisma.affiliate.create({ data: { userId: user.id, code, phone: parsed.data.phone || null, bankInfo: parsed.data.bankInfo || null } });
  redirect("/siswapreneur?welcome=1");
}

export async function updateSiswapreneur(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireMember("/siswapreneur");
  const parsed = affiliateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: first(parsed.error) };
  await prisma.affiliate.update({ where: { userId: user.id }, data: { phone: parsed.data.phone || null, bankInfo: parsed.data.bankInfo || null } });
  revalidatePath("/siswapreneur");
  return { error: "", ok: true, message: "Payout details saved." };
}

/* ---------- Student board ---------- */

const KINDS = ["AD", "DISCUSSION", "EVENT", "LOST_FOUND", "NOTICE"] as const;
const postSchema = z.object({
  kind: z.enum(KINDS),
  title: z.string().trim().min(5, "Give your post a clear title (5+ characters)").max(120),
  body: z.string().trim().min(10, "Add a few more details (10+ characters)").max(4000),
  facultyId: z.string().optional(),
  contact: z.string().trim().max(120).optional(),
  price: z.union([z.literal(""), z.coerce.number().min(0).max(100000)]).optional(),
  image: photo,
});

export async function createPost(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireMember("/board/new");
  const parsed = postSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: first(parsed.error) };
  const d = parsed.data;
  if (d.kind === "NOTICE" && user.role !== "ADMIN") return { error: "Only the admin can post official notices." };
  if (!(await rateLimit(`post:${user.id}`, 10, 86400))) return { error: "You've reached today's limit of 10 posts. Please try again tomorrow." };
  const recent = await prisma.post.count({ where: { authorId: user.id, createdAt: { gt: new Date(Date.now() - 6e4) } } });
  if (recent >= 2) return { error: "You're posting very fast. Please wait a minute." };
  const faculty = d.facultyId ? await prisma.faculty.findUnique({ where: { id: d.facultyId } }) : null;
  const post = await prisma.post.create({
    data: {
      authorId: user.id, kind: d.kind, title: d.title, body: d.body, facultyId: faculty?.id ?? null, contact: d.contact || null,
      price: d.kind === "AD" && d.price !== "" && d.price !== undefined ? Math.round(d.price * 100) : null,
      image: d.image || null, pinned: d.kind === "NOTICE",
    },
  });
  revalidatePath("/board");
  redirect(`/board/${post.id}`);
}

export async function replyToPost(_: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session?.user) return { error: "Please sign in to reply." };
  if (!session.user.member) return { error: "The student board is for UiTM students and staff." };
  if (!(await rateLimit(`reply:${session.user.id}`, 20, 600))) return { error: TOO_MANY };
  const parsed = z.object({ postId: z.string(), body: z.string().trim().min(2, "Write a reply first").max(2000) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: first(parsed.error) };
  const post = await prisma.post.findFirst({ where: { id: parsed.data.postId, hidden: false } });
  if (!post) return { error: "This post is no longer available." };
  await prisma.postReply.create({ data: { postId: post.id, authorId: session.user.id, body: parsed.data.body } });
  revalidatePath(`/board/${post.id}`);
  return { error: "", ok: true };
}

/** Authors can remove their own posts and replies; admins can remove anything. */
export async function removeOwnContent(form: FormData) {
  const user = await requireMember("/board");
  const { id, type } = z.object({ id: z.string(), type: z.enum(["post", "reply"]) }).parse(Object.fromEntries(form));
  const admin = user.role === "ADMIN";
  if (type === "post") {
    await prisma.post.updateMany({ where: { id, ...(admin ? {} : { authorId: user.id }) }, data: { hidden: true } });
    revalidatePath("/board");
    redirect("/board");
  }
  const reply = await prisma.postReply.findUnique({ where: { id } });
  if (reply && (admin || reply.authorId === user.id)) await prisma.postReply.update({ where: { id }, data: { hidden: true } });
  if (reply) revalidatePath(`/board/${reply.postId}`);
}
