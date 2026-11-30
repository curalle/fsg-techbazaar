const STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  PAID: "bg-emerald-100 text-emerald-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
  SHIPPED: "bg-sky-100 text-sky-800",
  PENDING: "bg-amber-100 text-amber-800",
  DRAFT: "bg-slate-100 text-slate-700",
  REJECTED: "bg-rose-100 text-rose-700",
  SUSPENDED: "bg-rose-100 text-rose-700",
  CANCELLED: "bg-rose-100 text-rose-700",
  FAILED: "bg-rose-100 text-rose-700",
  REFUNDED: "bg-slate-200 text-slate-700",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className={`badge ${STYLES[status] ?? "bg-slate-100 text-slate-700"}`}>{label ?? status.charAt(0) + status.slice(1).toLowerCase()}</span>;
}
