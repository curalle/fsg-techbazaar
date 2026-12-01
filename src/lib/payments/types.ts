/**
 * A payment gateway turns a pending order into a hosted payment page,
 * and pays sellers their share once the order is paid.
 *
 * Stripe is the default. To add a local gateway (FPX via Billplz, ToyyibPay, etc.),
 * implement this interface, register it in ./index.ts, and add a webhook route that
 * calls `markOrderPaid()` from lib/orders.ts.
 */
export interface CheckoutLine {
  name: string;
  image?: string | null;
  unitAmount: number; // minor units
  quantity: number;
}

export interface CreateCheckoutInput {
  orderId: string;
  orderNumber: number;
  currency: string;
  email?: string;
  lines: CheckoutLine[];
  shippingAmount: number;
  /** Voucher discount on the items, minor units. */
  discountAmount?: number;
  discountLabel?: string;
  /** Ask for a shipping address (false for campus pickup). */
  collectAddress?: boolean;
}

export interface CreateCheckoutResult {
  url: string;
  sessionId: string;
}

export interface SellerTransferInput {
  orderId: string;
  currency: string;
  amount: number;
  destinationAccountId: string;
  sourceTransaction?: string | null;
}

export interface PaymentGateway {
  id: string;
  label: string;
  createCheckout(input: CreateCheckoutInput): Promise<CreateCheckoutResult>;
  transferToSeller?(input: SellerTransferInput): Promise<{ transferId: string }>;
}
