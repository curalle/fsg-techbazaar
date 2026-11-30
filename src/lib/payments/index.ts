import { stripeGateway } from "./stripe-gateway";
import type { PaymentGateway } from "./types";

const gateways: Record<string, PaymentGateway> = {
  [stripeGateway.id]: stripeGateway,
  // billplz: billplzGateway,   <- add local gateways here
  // toyyibpay: toyyibpayGateway,
};

export const DEFAULT_GATEWAY = "stripe";

export function getGateway(id: string = DEFAULT_GATEWAY): PaymentGateway {
  const g = gateways[id];
  if (!g) throw new Error(`Unknown payment gateway: ${id}`);
  return g;
}

export type { PaymentGateway } from "./types";
