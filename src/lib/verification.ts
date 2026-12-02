import { createHash, randomBytes } from "crypto";
import { prisma } from "./prisma";
import { BASE_URL } from "./url";
import { sendMail } from "./mail";
import { BRAND } from "./brand";

const hash = (t: string) => createHash("sha256").update(t).digest("hex");

/** Creates a 24-hour verification link and emails it. Returns whether the email was sent. */
export async function sendVerification(user: { id: string; name: string; email: string }) {
  const token = randomBytes(32).toString("base64url");
  await prisma.emailToken.deleteMany({ where: { userId: user.id } });
  await prisma.emailToken.create({ data: { userId: user.id, tokenHash: hash(token), expiresAt: new Date(Date.now() + 24 * 3600e3) } });
  const link = `${BASE_URL}/verify?token=${token}`;
  const first = user.name.split(" ")[0];
  return sendMail(
    user.email,
    `Verify your email for ${BRAND}`,
    `Hi ${first},\n\nConfirm your email to activate your ${BRAND} account:\n${link}\n\nThe link works for 24 hours. If you didn't sign up, you can ignore this email.`,
    `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;color:#0f172a">
      <p style="margin:0 0 16px"><img src="${BASE_URL}/brand/logo-mark-96.png" width="36" height="36" alt="FSG LOKA" style="vertical-align:middle;border:0"> <b style="color:#1d53f1;font-size:18px;vertical-align:middle">FSG LOKA</b></p>
      <h2 style="margin:0 0 12px">Hi ${first.replace(/[<>&"]/g, "")},</h2>
      <p>Confirm your email to activate your ${BRAND} account.</p>
      <p><a href="${link}" style="display:inline-block;background:#1d53f1;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">Verify my email</a></p>
      <p style="color:#64748b;font-size:13px">The link works for 24 hours. If you didn't sign up, you can ignore this email.</p>
    </div>`,
  );
}

/** Marks the email verified if the token is valid. */
export async function consumeVerification(token: string) {
  const row = await prisma.emailToken.findUnique({ where: { tokenHash: hash(token) }, include: { user: true } });
  if (!row || row.expiresAt < new Date()) return null;
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { emailVerified: row.user.emailVerified ?? new Date() } }),
    prisma.emailToken.deleteMany({ where: { userId: row.userId } }),
  ]);
  return row.user;
}
