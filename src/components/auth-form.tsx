"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

const DEMO = [
  ["Customer", "customer@fsg.test"],
  ["Seller", "seller@fsg.test"],
  ["Admin", "admin@fsg.test"],
];

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    if (mode === "register") {
      const res = await fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
      if (!res.ok) {
        setError((await res.json()).error ?? "Could not create account");
        setBusy(false);
        return;
      }
    }
    const res = await signIn("credentials", { email: form.email, password: form.password, redirect: false });
    if (res?.error) {
      setError("Incorrect email or password");
      setBusy(false);
      return;
    }
    // Full navigation so server components and the session provider pick up the new cookie.
    window.location.assign(/^\/(?![/\\])/.test(callbackUrl) ? callbackUrl : "/");
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="mx-auto grid max-w-md px-4 py-16">
      <div className="card p-8">
        <h1 className="text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === "login" ? "Sign in to track orders, save items and sell." : "Shop faster and track every order."}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="name" className="label">Full name</label>
              <input id="name" required minLength={2} value={form.name} onChange={set("name")} className="input" autoComplete="name" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" required value={form.email} onChange={set("email")} className="input" autoComplete="email" />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={form.password}
              onChange={set("password")}
              className="input"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </div>
          {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}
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
              <button
                key={email}
                type="button"
                onClick={() => setForm({ ...form, email, password: "password123" })}
                className="rounded-full bg-white px-3 py-1 ring-1 ring-slate-200 hover:ring-brand-400"
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
