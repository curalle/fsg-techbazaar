"use client";

import { useActionState } from "react";
import { updateSettings } from "@/app/actions/admin";

export function SettingsForm(props: { commissionPercent: number }) {
  const [state, action, pending] = useActionState(updateSettings, { error: "" });
  return (
    <form action={action} className="card space-y-5 p-6">
      <div>
        <h2 className="font-semibold">Platform commission</h2>
        <p className="text-sm text-slate-500">The platform keeps this % of every sale; the rest goes to the seller. Postage is set by each seller per product. Changes apply to new orders only.</p>
      </div>
      <div>
        <label htmlFor="commissionPercent" className="label">Platform commission (%)</label>
        <input id="commissionPercent" name="commissionPercent" type="number" min={0} max={50} step={0.5} defaultValue={props.commissionPercent} className="input" />
      </div>
      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-600">Settings saved.</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
