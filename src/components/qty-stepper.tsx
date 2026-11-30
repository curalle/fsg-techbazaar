"use client";

import { Minus, Plus } from "lucide-react";

export function QtyStepper({ value, max, onChange }: { value: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-slate-200">
      <button type="button" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)} className="p-2 disabled:opacity-30">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-8 text-center text-sm tabular-nums">{value}</span>
      <button type="button" aria-label="Increase quantity" disabled={value >= Math.min(max, 20)} onClick={() => onChange(value + 1)} className="p-2 disabled:opacity-30">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
