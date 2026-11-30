import Stripe from "stripe";

let client: Stripe | null = null;

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Lazily construct the Stripe client so builds work without keys. */
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set. Add your Stripe test key to .env");
  if (!client) client = new Stripe(key, { appInfo: { name: "FSG TechBazaar" } });
  return client;
}

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
