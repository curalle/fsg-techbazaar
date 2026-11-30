"use client";

import { useActionState } from "react";
import { registerSeller } from "@/app/actions/seller";

export function SellerRegisterForm() {
  const [state, action, pending] = useActionState(registerSeller, { error: "" });
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="storeName" className="label">Store name</label>
        <input id="storeName" name="storeName" required minLength={3} maxLength={60} className="input" placeholder="e.g. Gadget Hub KL" />
      </div>
      <div>
        <label htmlFor="phone" className="label">Business phone</label>
        <input id="phone" name="phone" className="input" placeholder="+60 12-345 6789" />
      </div>
      <div>
        <label htmlFor="description" className="label">About your store</label>
        <textarea id="description" name="description" rows={4} maxLength={500} className="input" placeholder="What do you sell? Are you an authorised reseller?" />
      </div>
      {state.error && <p className="text-sm text-rose-600" role="alert">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full py-3">{pending ? "Submitting…" : "Submit application"}</button>
    </form>
  );
}
