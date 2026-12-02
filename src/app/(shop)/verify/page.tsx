import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { consumeVerification } from "@/lib/verification";

export const metadata: Metadata = { title: "Verify email", robots: { index: false } };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const user = token && /^[\w-]{20,100}$/.test(token) ? await consumeVerification(token) : null;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-8 text-center">
        {user ? (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-4 text-2xl font-bold">Email verified</h1>
            <p className="mt-2 text-sm text-slate-600">Thanks, {user.name.split(" ")[0]}. Your account is active. Sign in to start buying, selling and booking.</p>
            <Link href="/login" className="btn-primary mt-6">Sign in</Link>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-12 w-12 text-rose-500" />
            <h1 className="mt-4 text-2xl font-bold">This link doesn&apos;t work</h1>
            <p className="mt-2 text-sm text-slate-600">It may have expired or already been used. Sign in and choose “Resend verification link” to get a new one.</p>
            <Link href="/login" className="btn-secondary mt-6">Go to sign in</Link>
          </>
        )}
      </div>
    </div>
  );
}
