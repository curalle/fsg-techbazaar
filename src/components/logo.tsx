import Link from "next/link";

export function Logo({ href = "/", suffix }: { href?: string; suffix?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-bold tracking-tight text-slate-900">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-sm font-black text-white shadow-sm">
        FSG
      </span>
      <span className="text-lg leading-none">
        <span className="sr-only">FSG </span><span className="text-brand-600">LOKA</span>
        {suffix && <span className="ml-2 rounded-md bg-slate-100 px-1.5 py-0.5 align-middle text-xs font-semibold text-slate-600">{suffix}</span>}
      </span>
    </Link>
  );
}
