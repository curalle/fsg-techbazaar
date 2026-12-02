import Stripe from "stripe";
import { BRAND } from "./brand";

let client: Stripe | null = null;

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Lazily construct the Stripe client so builds work without keys. */
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set. Add your Stripe test key to .env");
  if (!client) client = new Stripe(key, { appInfo: { name: BRAND } });
  return client;
}

export { BASE_URL as APP_URL } from "./url";
