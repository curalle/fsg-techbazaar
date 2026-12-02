"use client";

import { useActionState } from "react";
import { saveBankDetails } from "@/app/actions/seller";

const BANKS = ["Maybank", "CIMB Bank", "Public Bank", "RHB Bank", "Hong Leong Bank", "AmBank", "Bank Islam", "Bank Rakyat", "Bank Muamalat", "BSN", "Affin Bank", "Alliance Bank", "OCBC Bank", "UOB", "HSBC", "Standard Chartered", "Agrobank", "MBSB Bank", "Al Rajhi Bank", "Kuwait Finance House", "GXBank", "Boost Bank", "AEON Bank"];

export function BankDetailsForm({ bank }: { bank: { bankName: string; bankAccountName: string; bankAccountNo: string } }) {
  const [state, action, pending] = useActionState(saveBankDetails, { error: "" });
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-3">
      <label>
        <span className="label">Bank</span>
        <select name="bankName" required defaultValue={bank.bankName} className="input">
          <option value="">Choose your bank</option>
          {BANKS.map((b) => <option key={b}>{b}</option>)}
        </select>
      </label>
      <label>
        <span className="label">Account holder name</span>
        <input name="bankAccountName" required defaultValue={bank.bankAccountName} className="input" autoComplete="name" />
      </label>
      <label>
        <span className="label">Account number</span>
        <input name="bankAccountNo" required defaultValue={bank.bankAccountNo} className="input" inputMode="numeric" autoComplete="off" />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
        <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save bank details"}</button>
        {state.error && <p className="text-sm text-rose-600" role="alert">{state.error}</p>}
        {state.ok && <p className="text-sm text-emerald-700">Saved. Only you and the admin can see these details.</p>}
      </div>
    </form>
  );
}
