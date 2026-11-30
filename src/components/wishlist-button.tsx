"use client";

import { Heart } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/format";

export function WishlistButton({ productId, initial = false, className }: { productId: string; initial?: boolean; className?: string }) {
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const { status } = useSession();
  const router = useRouter();

  async function toggle() {
    if (status !== "authenticated") return router.push("/login?callbackUrl=/wishlist");
    setBusy(true);
    setSaved((s) => !s);
    const res = await fetch("/api/wishlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ productId }) });
    if (res.ok) setSaved((await res.json()).saved);
    else setSaved((s) => !s);
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      className={cn("grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105", className)}
    >
      <Heart className={cn("h-4 w-4", saved ? "fill-rose-500 text-rose-500" : "text-slate-600")} />
    </button>
  );
}
