import type { ListingPass } from "@prisma/client";
import { getBill } from "./payments/billplz";
import { activatePass } from "./passes";
import { notifyPassPaid, safely } from "./notify";

export const PASS_RETURN = { SERVICE: "/seller/listing-fee", RIDER: "/siswarunner/join" } as const;

/** Re-reads the Billplz bill and, if it's paid in full, activates the pass. Used by the callback and the return page. */
export async function confirmPassBill(pass: ListingPass): Promise<"paid" | "mismatch"> {
  if (pass.status === "PAID") return "paid";
  if (!pass.billId) return "mismatch";
  const bill = await getBill(pass.billId);
  if (!bill.paid || bill.amount !== pass.amount) {
    if (bill.paid) console.error("billplz pass amount mismatch", { bill: bill.id, amount: bill.amount, expected: pass.amount });
    return "mismatch";
  }
  const done = await activatePass(pass.id);
  if (done) await safely(() => notifyPassPaid(pass.id));
  return "paid";
}
