"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";

export function ConnectStripeButton({ connected, started }: { connected: boolean; started: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/seller/connect", { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.url) window.location.href = body.url;
    else {
      setError(body.error ?? "Could not reach Stripe");
      setBusy(false);
    }
  }
  return (
    <div className="text-right">
      <button onClick={go} disabled={busy} className={connected ? "btn-secondary" : "btn-primary"}>
        {busy ? "Opening Stripe…" : connected ? "Update bank details" : started ? "Continue setup" : "Connect with Stripe"} <ExternalLink className="h-4 w-4" />
      </button>
      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
