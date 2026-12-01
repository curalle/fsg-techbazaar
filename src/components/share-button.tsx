"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

/** Siswapreneur share button: copies the affiliate link (or opens the phone's share sheet). */
export function ShareButton({ code, path, rate, compact = false }: { code: string; path: string; rate: number; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${window.location.origin}/r/${code}?to=${encodeURIComponent(path)}`;
    if (navigator.share) {
      try {
        await navigator.share({ url, title: document.title });
        return;
      } catch {}
    }
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  if (compact) {
    return (
      <button type="button" onClick={share} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 active:scale-95">
        {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />} {copied ? "Link copied" : `Share · ${Math.round(rate * 1000) / 10}%`}
      </button>
    );
  }
  return (
    <button type="button" onClick={share} className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-brand-300 bg-brand-50/60 px-4 py-3 text-left text-sm transition hover:border-brand-500 hover:bg-brand-50">
      <span>
        <span className="block font-semibold text-brand-700">Share & earn {Math.round(rate * 1000) / 10}%</span>
        <span className="text-xs text-slate-500">Your Siswapreneur code {code} is added automatically</span>
      </span>
      {copied ? <Check className="h-5 w-5 text-emerald-600" /> : <Share2 className="h-5 w-5 text-brand-600" />}
    </button>
  );
}
