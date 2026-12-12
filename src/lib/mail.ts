import nodemailer, { type Transporter } from "nodemailer";
import { BRAND } from "./brand";

/**
 * Sends email through any SMTP server (for example Gmail with an app password).
 * Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and optionally MAIL_FROM.
 * Returns false when email isn't set up, so callers can fall back to admin verification.
 */
export function mailEnabled() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transport: Transporter | null = null;
function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transport;
}

/** Sends one email. Throws on SMTP errors when `throwOnError` is set (the outbox uses this to retry). */
export async function sendMail(
  to: string,
  subject: string,
  text: string,
  html: string,
  opts: { headers?: Record<string, string>; throwOnError?: boolean } = {},
) {
  if (!mailEnabled()) {
    if (process.env.NODE_ENV !== "production") console.log(`\n[mail disabled] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return false;
  }
  try {
    await getTransport().sendMail({ from: process.env.MAIL_FROM || `${BRAND} <${process.env.SMTP_USER}>`, to, subject, text, html, headers: opts.headers });
    return true;
  } catch (e) {
    console.error("sendMail failed", (e as Error).message);
    if (opts.throwOnError) throw e;
    return false;
  }
}
