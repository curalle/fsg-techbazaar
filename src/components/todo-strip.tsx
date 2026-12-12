import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/format";

export type Todo = { href: string; label: string; count: number; display?: string; tone?: "warn" | "info" };

/** "Needs your attention" row for dashboards. Items with a zero count are shown muted. */
export function TodoStrip({ items, title = "Needs your attention" }: { items: Todo[]; title?: string }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {items.map((t) => (
          <Link
            key={t.href + t.label}
            href={t.href}
            className={cn(
              "card card-hover group flex items-center justify-between gap-2 px-4 py-3",
              t.count > 0 && (t.tone === "info" ? "border-sky-200 bg-sky-50/60" : "border-amber-200 bg-amber-50/60"),
            )}
          >
            <span className="min-w-0">
              <span className={cn("block truncate text-2xl font-bold tabular-nums", t.count === 0 && "text-slate-300")}>{t.display ?? t.count}</span>
              <span className="block text-xs leading-tight text-slate-600">{t.label}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
          </Link>
        ))}
      </div>
    </section>
  );
}
