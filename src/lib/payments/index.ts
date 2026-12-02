import { billplzGateway } from "./billplz";
import { stripeGateway } from "./stripe-gateway";
import type { PaymentGateway } from "./types";

const gateways: Record<string, PaymentGateway> = {
  [billplzGateway.id]: billplzGateway,
  [stripeGateway.id]: stripeGateway,
};

/** Billplz unless PAYMENT_GATEWAY says otherwise (e.g. "stripe"). */
export const DEFAULT_GATEWAY = process.env.PAYMENT_GATEWAY || "billplz";

export function getGateway(id: string = DEFAULT_GATEWAY): PaymentGateway {
  const g = gateways[id];
  if (!g) throw new Error(`Unknown payment gateway: ${id}`);
  return g;
}

/** True when sellers are paid automatically through the gateway (Stripe Connect). */
export function autoPayouts() {
  return Boolean(getGateway().transferToSeller);
}

export type { PaymentGateway } from "./types";
