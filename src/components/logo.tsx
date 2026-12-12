import Link from "next/link";

/** FSG LOKA logo: the mark (public/brand/logo-mark.svg) beside a small "FSG" over a bold "LOKA". */
export function Logo({ href = "/", suffix, tone = "light" }: { href?: string; suffix?: string; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <Link href={href} className="group flex items-center gap-2" aria-label="FSG LOKA home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.svg" alt="" width={36} height={36} className="h-9 w-9 shrink-0 transition-transform duration-300 group-hover:rotate-[8deg]" />
      <span className="flex flex-col justify-center leading-none">
        <span className={`block text-[11px] font-bold leading-none tracking-[0.2em] ${dark ? "text-brand-200" : "text-slate-500"}`}>FSG</span>
        <span className={`-mt-px block text-[22px] font-black leading-none tracking-wide ${dark ? "text-white" : "text-brand-600"}`}>LOKA</span>
      </span>
      {suffix && <span className="ml-1 self-center rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600">{suffix}</span>}
    </Link>
  );
}
