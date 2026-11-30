import { Check } from "lucide-react";
import type { FulfillmentStatus } from "@prisma/client";

const STEPS: { key: FulfillmentStatus; label: string }[] = [
  { key: "PENDING", label: "Order placed" },
  { key: "PAID", label: "Payment confirmed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
];

export function OrderTimeline({ status }: { status: FulfillmentStatus }) {
  if (status === "CANCELLED") return <p className="badge bg-rose-100 text-rose-700">Cancelled</p>;
  const idx = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-center">
      {STEPS.map((s, i) => (
        <li key={s.key} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${i <= idx ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-500"}`}>
              {i <= idx ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`whitespace-nowrap text-[11px] ${i <= idx ? "font-medium text-slate-800" : "text-slate-400"}`}>{s.label}</span>
          </div>
          {i < STEPS.length - 1 && <span className={`mx-1 mb-5 h-0.5 flex-1 ${i < idx ? "bg-brand-600" : "bg-slate-200"}`} />}
        </li>
      ))}
    </ol>
  );
}
