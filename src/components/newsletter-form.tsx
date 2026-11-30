"use client";

import { useState } from "react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const res = await fetch("/api/newsletter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    if (res.ok) {
      setState("done");
      setMsg("You're in! Watch your inbox for exclusive deals.");
      setEmail("");
    } else {
      setState("error");
      setMsg((await res.json()).error ?? "Something went wrong");
    }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-md">
      <div className="flex gap-2 rounded-full bg-white p-1.5 shadow-lg">
        <label htmlFor="nl-email" className="sr-only">Email address</label>
        <input
          id="nl-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-full px-4 text-sm text-slate-800 outline-none"
        />
        <button disabled={state === "busy"} className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {state === "busy" ? "Joining…" : "Subscribe"}
        </button>
      </div>
      {msg && <p className={`mt-2 text-sm ${state === "error" ? "text-rose-200" : "text-emerald-200"}`}>{msg}</p>}
    </form>
  );
}
