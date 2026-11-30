"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateStore } from "@/app/actions/seller";

export function StoreSettingsForm({ seller }: { seller: { storeName: string; description: string; phone: string; logo: string; slug: string } }) {
  const [state, action, pending] = useActionState(updateStore, { error: "" });
  return (
    <form action={action} className="card space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Store profile</h2>
        <Link href={`/products?store=${seller.slug}`} className="text-sm font-medium text-brand-600">View storefront →</Link>
      </div>
      <div>
        <label htmlFor="storeName" className="label">Store name</label>
        <input id="storeName" name="storeName" required defaultValue={seller.storeName} className="input" />
      </div>
      <div>
        <label htmlFor="phone" className="label">Phone</label>
        <input id="phone" name="phone" defaultValue={seller.phone} className="input" />
      </div>
      <div>
        <label htmlFor="logo" className="label">Logo URL</label>
        <input id="logo" name="logo" type="url" defaultValue={seller.logo} className="input" placeholder="https://…" />
      </div>
      <div>
        <label htmlFor="description" className="label">About</label>
        <textarea id="description" name="description" rows={4} defaultValue={seller.description} className="input" />
      </div>
      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-600">Saved.</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
