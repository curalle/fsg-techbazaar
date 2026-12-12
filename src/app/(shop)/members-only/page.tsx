import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "For UiTM students and staff", robots: { index: false } };

export default async function MembersOnlyPage() {
  const session = await getSession();
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="card p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-600 text-white"><GraduationCap className="h-7 w-7" /></span>
        <h1 className="mt-4 text-2xl font-bold">For UiTM students and staff</h1>
        <p className="mt-2 text-sm text-slate-600">
          The Student board, Siswapreneur and becoming a SiswaRunner rider are only for verified UiTM students and staff.
          You can still shop, book services and contact riders.
        </p>
        {session?.user ? (
          <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
            You&apos;re signed in as {session.user.email}. To get access, create a separate account with your UiTM email (@student.uitm.edu.my or @uitm.edu.my).
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/services" className="btn-primary">Browse services</Link>
          <Link href="/siswarunner" className="btn-secondary">Find a rider</Link>
        </div>
      </div>
    </div>
  );
}
