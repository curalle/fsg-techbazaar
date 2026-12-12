/**
 * A payment gateway turns a pending order into a hosted payment page,
 * and pays sellers their share once the order is paid.
 *
 * Billplz is the default (set PAYMENT_GATEWAY=stripe to switch back). To add another
 * gateway, implement this interface, register it in ./index.ts, and add a webhook
 * route that calls `markOrderPaid()` from lib/orders.ts.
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
  /** Buyer's name and phone (Billplz shows them on the bill). */
  name?: string | null;
  mobile?: string | null;
  /** Final amount to charge, minor units (items + postage - vouchers). */
  totalAmount: number;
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
  isConfigured(): boolean;
  createCheckout(input: CreateCheckoutInput): Promise<CreateCheckoutResult>;
  transferToSeller?(input: SellerTransferInput): Promise<{ transferId: string }>;
}
