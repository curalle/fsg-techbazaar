import { createHmac, timingSafeEqual } from "crypto";
import { BRAND } from "../brand";
import { BASE_URL } from "../url";
import type { PaymentGateway } from "./types";

/**
 * Billplz (FPX online banking, cards and e-wallets in Malaysia).
 *
 * Env vars:
 *   BILLPLZ_API_KEY          API Secret Key (Billplz > Settings > Keys & Integration)
 *   BILLPLZ_COLLECTION_ID    the Collection that bills are created in
 *   BILLPLZ_X_SIGNATURE_KEY  X Signature Key (same page; tick "Enable X Signature")
 *   BILLPLZ_SANDBOX=true     use billplz-sandbox.com (test payments, no real money)
 *   BILLPLZ_API_URL          optional override of the API base, used by local tests
 */
export function billplzConfigured() {
  return Boolean(process.env.BILLPLZ_API_KEY && process.env.BILLPLZ_COLLECTION_ID && process.env.BILLPLZ_X_SIGNATURE_KEY);
}

/** Where Billplz sends the buyer and the callback. Preview deployments return to themselves. */
function siteUrl() {
  const preview = process.env.VERCEL_ENV === "preview" && (process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL);
  return preview ? `https://${preview}` : BASE_URL;
}

function apiBase() {
  if (process.env.BILLPLZ_API_URL) return process.env.BILLPLZ_API_URL.replace(/\/$/, "");
  return process.env.BILLPLZ_SANDBOX === "true" ? "https://www.billplz-sandbox.com/api" : "https://www.billplz.com/api";
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = process.env.BILLPLZ_API_KEY;
  if (!key) throw new Error("BILLPLZ_API_KEY is not set");
  const res = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers: { authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`, ...(init.headers ?? {}) },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (body as { error?: { message?: unknown } }).error?.message;
    throw new Error(`Billplz ${res.status}: ${Array.isArray(msg) ? msg.join(", ") : String(msg ?? res.statusText)}`);
  }
  return body as T;
}

export type BillplzBill = { id: string; url: string; paid: boolean; state: string; amount: number; paid_amount?: number; reference_1?: string | null };

export function getBill(id: string) {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new Error("Invalid bill id");
  return call<BillplzBill>(`/v3/bills/${id}`);
}

/**
 * Billplz X Signature: every "key + value" pair except x_signature, sorted
 * case-insensitively, joined with "|", then HMAC-SHA256 (hex) with the X Signature key.
 * Redirect params arrive as billplz[id], billplz[paid]...; nested keys get the parent
 * key prepended, so billplz[id] becomes "billplzid".
 */
export function billplzSourceString(params: Record<string, string>) {
  return Object.entries(params)
    .map(([k, v]) => [k.replace(/\[([^\]]*)\]/g, "$1"), v] as const)
    .filter(([k]) => !/(^|^billplz)x_signature$/.test(k))
    .map(([k, v]) => `${k}${v}`)
    .sort((a, b) => {
      const x = a.toLowerCase();
      const y = b.toLowerCase();
      return x < y ? -1 : x > y ? 1 : 0;
    })
    .join("|");
}

export function billplzSignature(params: Record<string, string>, key = process.env.BILLPLZ_X_SIGNATURE_KEY ?? "") {
  return createHmac("sha256", key).update(billplzSourceString(params)).digest("hex");
}

/** True when the x_signature (or billplz[x_signature]) in params matches. */
export function verifyBillplzSignature(params: Record<string, string>) {
  const key = process.env.BILLPLZ_X_SIGNATURE_KEY;
  const given = params.x_signature ?? params["billplz[x_signature]"];
  if (!key || !given || !/^[0-9a-f]{64}$/i.test(given)) return false;
  const expected = Buffer.from(billplzSignature(params, key), "hex");
  const actual = Buffer.from(given.toLowerCase(), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Creates a Billplz bill. Paid bills come back through /api/webhooks/billplz and /checkout/billplz. */
export async function createBill(input: { email: string; name?: string | null; mobile?: string | null; amount: number; description: string; referenceLabel: string; reference: string }) {
  const form = new URLSearchParams({
    collection_id: process.env.BILLPLZ_COLLECTION_ID ?? "",
    email: input.email,
    name: (input.name || input.email.split("@")[0]).slice(0, 255),
    amount: String(input.amount),
    callback_url: `${siteUrl()}/api/webhooks/billplz`,
    redirect_url: `${siteUrl()}/checkout/billplz`,
    description: input.description.slice(0, 200),
    reference_1_label: input.referenceLabel.slice(0, 20),
    reference_1: input.reference.slice(0, 120),
  });
  if (input.mobile) form.set("mobile", input.mobile);
  return call<BillplzBill>("/v3/bills", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
}

export const billplzGateway: PaymentGateway = {
  id: "billplz",
  label: "FPX online banking, cards and e-wallets (Billplz)",
  isConfigured: billplzConfigured,

  async createCheckout({ orderNumber, email, name, totalAmount, mobile }) {
    if (!email) throw new Error("Billplz needs the buyer's email");
    const bill = await createBill({
      email, name, mobile, amount: totalAmount,
      description: `${BRAND} order #${orderNumber}`,
      referenceLabel: "Order", reference: String(orderNumber),
    });
    return { url: bill.url, sessionId: bill.id };
  },
};
