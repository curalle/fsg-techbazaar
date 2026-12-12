"use client";

import { useActionState, useEffect, useRef } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

export type FormState = { error: string; ok?: boolean; message?: string };
type Action = (prev: FormState, form: FormData) => Promise<FormState>;

/** A form wired to a server action, with a pending button, error line and success note. Fields come in as children. */
export function ActionForm({
  action, children, submitLabel, pendingLabel = "Saving…", className, reset = false, buttonClass = "btn-primary",
}: {
  action: Action; children: React.ReactNode; submitLabel: string; pendingLabel?: string; className?: string; reset?: boolean; buttonClass?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: "" });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && reset) ref.current?.reset();
  }, [state, reset]);
  return (
    <form ref={ref} action={formAction} className={className ?? "space-y-4"}>
      {children}
      {state.error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
      {state.ok && state.message && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" /> {state.message}</p>
      )}
      <button className={buttonClass} disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
