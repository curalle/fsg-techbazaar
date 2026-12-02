"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { GraduationCap, Lock, MailCheck, ShieldCheck, User } from "lucide-react";
import { cn } from "@/lib/format";

const DEMO = [
  ["Student", "customer@fsg.test"],
  ["Seller", "seller@fsg.test"],
  ["Admin", "admin@fsg.test"],
];
const MEMBER_PATHS = ["/services", "/siswarunner", "/siswapreneur", "/board"];
const UITM_PATHS = ["/siswapreneur", "/board", "/siswarunner/join"];
const ERRORS: Record<string, string> = {
  CredentialsSignin: "Incorrect email or password",
  RATE_LIMIT: "Too many sign-in attempts. Please wait 15 minutes and try again.",
  UNVERIFIED: "Please verify your email first. Check your inbox for the link.",
};

type Mode = "login" | "register";
type MemberType = "STUDENT" | "STAFF" | "PUBLIC";
const TYPES: { id: MemberType; label: string; Icon: typeof User }[] = [
  { id: "STUDENT", label: "Student", Icon: GraduationCap },
  { id: "STAFF", label: "Staff", Icon: ShieldCheck },
  { id: "PUBLIC", label: "Public", Icon: User },
];

export function AuthForm({ mode }: { mode: Mode }) {
  const params = useSearchParams();
  const raw = params.get("callbackUrl") || "/";
  const callbackUrl = /^\/(?![/\\])/.test(raw) ? raw : "/";
  const membersOnly = MEMBER_PATHS.some((p) => callbackUrl.startsWith(p));
  const uitmOnly = UITM_PATHS.some((p) => callbackUrl.startsWith(p));
  const [form, setForm] = useState({ name: "", email: "", password: "", memberNo: "" });
  const [memberType, setMemberType] = useState<MemberType>("STUDENT");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ email: string; sent: boolean } | null>(null);
  const [unverified, setUnverified] = useState(false);
  const [resent, setResent] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setUnverified(false);
    if (mode === "register") {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, memberNo: uitm ? form.memberNo : undefined, memberType }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not create account");
        setBusy(false);
        return;
      }
      if (json.verify) {
        setPending({ email: form.email, sent: Boolean(json.sent) });
        setBusy(false);
        return;
      }
    }
    const res = await signIn("credentials", { email: form.email, password: form.password, redirect: false });
    if (res?.error) {
      setError(ERRORS[res.error] ?? ERRORS.CredentialsSignin);
      setUnverified(res.error === "UNVERIFIED");
      setBusy(false);
      return;
    }
    // Full navigation so server components and the session provider pick up the new cookie.
    window.location.assign(callbackUrl);
  }

  async function resend(email: string) {
    setResent("");
    const res = await fetch("/api/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    const json = await res.json().catch(() => ({}));
    setResent(res.ok ? "If this account still needs verifying, a new link is on its way." : json.error ?? "Could not resend");
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const uitm = memberType !== "PUBLIC";
  const domain = memberType === "STUDENT" ? "student.uitm.edu.my" : "uitm.edu.my";

  if (pending) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-700"><MailCheck className="h-7 w-7" /></span>
          <h1 className="mt-4 text-2xl font-bold">Check your inbox</h1>
          {pending.sent ? (
            <p className="mt-2 text-sm text-slate-600">We sent a verification link to <b>{pending.email}</b>. Open it within 24 hours to activate your account, then sign in. Check the spam or junk folder too.</p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">Your account is created. We couldn&apos;t send the email right now, so the admin will verify <b>{pending.email}</b> for you shortly. You can try resending below.</p>
          )}
          <button type="button" onClick={() => resend(pending.email)} className="btn-secondary mt-6">Resend the link</button>
          {resent && <p className="mt-3 text-xs text-slate-500">{resent}</p>}
          <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="mt-4 block text-sm font-medium text-brand-600">Go to sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-md px-4 py-12">
      {membersOnly && (
        <div className="mb-4 flex gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-900 ring-1 ring-brand-100">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{uitmOnly
            ? "The Student board, Siswapreneur and rider sign-up are for verified UiTM students and staff. Sign in or create an account with your UiTM email to continue."
            : "Sign in or create a free account to book services and hire SiswaRunner riders."}</p>
        </div>
      )}
      <div className="card p-8">
        <h1 className="text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === "login" ? "Sign in to shop, book services, sell and earn." : "Anyone can join to shop, book services and hire riders. UiTM students and staff also get the Student board, Siswapreneur and rider sign-up."}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "register" && (
            <>
              <fieldset>
                <legend className="label">I am</legend>
                <div className="grid grid-cols-3 gap-2">
                  {TYPES.map(({ id, label, Icon }) => (
                    <button key={id} type="button" aria-pressed={memberType === id} onClick={() => setMemberType(id)}
                      className={cn("flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-sm font-medium transition active:scale-[.98]",
                        memberType === id ? "border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-100" : "border-slate-200 hover:border-brand-300")}>
                      <Icon className="h-4 w-4" /> {label}
                    </button>
                  ))}
                </div>
                {!uitm && <p className="mt-2 text-xs text-slate-500">Public accounts can shop, book services and hire riders. The Student board, Siswapreneur and rider sign-up stay with UiTM students and staff.</p>}
              </fieldset>
              <div>
                <label htmlFor="name" className="label">Full name</label>
                <input id="name" required minLength={2} value={form.name} onChange={set("name")} className="input" autoComplete="name" />
              </div>
              {uitm && <div>
                <label htmlFor="memberNo" className="label">{memberType === "STUDENT" ? "Student (matric) number" : "Staff number"}</label>
                <input id="memberNo" required value={form.memberNo} onChange={set("memberNo")} className="input uppercase"
                  inputMode={memberType === "STUDENT" ? "numeric" : "text"} maxLength={memberType === "STUDENT" ? 10 : 12}
                  placeholder={memberType === "STUDENT" ? "e.g. 2023123456" : "e.g. 123456"} autoComplete="off" />
                <p className="mt-1 text-xs text-slate-500">Only the admin can see this. It is never shown publicly.</p>
              </div>}
            </>
          )}
          <div>
            <label htmlFor="email" className="label">{mode === "register" && uitm ? "UiTM email" : "Email"}</label>
            <input id="email" type="email" required value={form.email} onChange={set("email")} className="input" autoComplete="email"
              placeholder={mode === "register" ? (uitm ? `you@${domain}` : "you@example.com") : undefined} />
            {mode === "register" && <p className="mt-1 text-xs text-slate-500">{uitm ? <>Must end with <b>@{domain}</b>. </> : null}We&apos;ll send a link to verify it.</p>}
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" type="password" required minLength={mode === "register" ? 8 : 1} value={form.password} onChange={set("password")}
              className="input" autoComplete={mode === "login" ? "current-password" : "new-password"} />
            {mode === "register" && <p className="mt-1 text-xs text-slate-500">At least 8 characters, with letters and numbers. Don&apos;t reuse a password from another site.</p>}
          </div>
          {mode === "register" && (
            <p className="text-xs text-slate-500">We&apos;ll email you about your orders and bookings, plus announcements and a weekly new-products email. You can turn off the last two at any time in Email settings or with the link in each email.</p>
          )}
          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}
          {unverified && (
            <div className="text-sm">
              <button type="button" onClick={() => resend(form.email)} className="font-medium text-brand-600 hover:underline">Resend verification link</button>
              {resent && <p className="mt-1 text-xs text-slate-500">{resent}</p>}
            </div>
          )}
          <button disabled={busy} className="btn-primary w-full py-3">
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          {mode === "login" ? (
            <>New here? <Link href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-medium text-brand-600">Create an account</Link></>
          ) : (
            <>Already have an account? <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-medium text-brand-600">Sign in</Link></>
          )}
        </p>
      </div>
      {mode === "login" && (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS === "true") && (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-4 text-xs text-slate-500">
          <p className="mb-2 font-semibold text-slate-700">Demo accounts (password: <code>password123</code>)</p>
          <div className="flex flex-wrap gap-2">
            {DEMO.map(([role, email]) => (
              <button key={email} type="button" onClick={() => setForm({ ...form, email, password: "password123" })}
                className="rounded-full bg-white px-3 py-1 ring-1 ring-slate-200 hover:ring-brand-400">
                {role}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
