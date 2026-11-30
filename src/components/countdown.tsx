"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function Countdown({ endsAt, compact = false }: { endsAt: string; compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const p = parts(now === null ? 0 : new Date(endsAt).getTime() - now);
  const cells: [string, number][] = [["Days", p.d], ["Hrs", p.h], ["Min", p.m], ["Sec", p.s]];
  if (compact) {
    return (
      <span className="font-mono text-sm tabular-nums" suppressHydrationWarning>
        {now === null ? "--:--:--" : `${p.d}d ${String(p.h).padStart(2, "0")}:${String(p.m).padStart(2, "0")}:${String(p.s).padStart(2, "0")}`}
      </span>
    );
  }
  return (
    <div className="flex gap-2" role="timer" aria-live="off">
      {cells.map(([label, v]) => (
        <div key={label} className="min-w-14 rounded-xl bg-white/10 px-3 py-2 text-center backdrop-blur">
          <div className="font-mono text-2xl font-bold tabular-nums" suppressHydrationWarning>
            {now === null ? "--" : String(v).padStart(2, "0")}
          </div>
          <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
        </div>
      ))}
    </div>
  );
}
