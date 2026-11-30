"use client";

import { useActionState } from "react";
import { updateSettings } from "@/app/actions/admin";

export function SettingsForm(props: { commissionPercent: number; shippingFlat: number; freeShippingAt: number }) {
  const [state, action, pending] = useActionState(updateSettings, { error: "" });
  return (
    <form action={action} className="card space-y-5 p-6">
      <div>
        <h2 className="font-semibold">Commission & shipping</h2>
        <p className="text-sm text-slate-500">Changes apply to new orders only. Existing orders keep the rate they were placed with.</p>
      </div>
      <div>
        <label htmlFor="commissionPercent" className="label">Platform commission (%)</label>
        <input id="commissionPercent" name="commissionPercent" type="number" min={0} max={50} step={0.5} defaultValue={props.commissionPercent} className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="shippingFlat" className="label">Flat shipping fee (RM)</label>
          <input id="shippingFlat" name="shippingFlat" type="number" min={0} step={0.01} defaultValue={props.shippingFlat} className="input" />
        </div>
        <div>
          <label htmlFor="freeShippingAt" className="label">Free shipping from (RM)</label>
          <input id="freeShippingAt" name="freeShippingAt" type="number" min={0} step={0.01} defaultValue={props.freeShippingAt} className="input" />
        </div>
      </div>
      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-600">Settings saved.</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
