import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4 text-center">
      <div>
        <p className="text-6xl font-black text-brand-600">404</p>
        <h1 className="mt-4 text-2xl font-bold">We couldn&apos;t find that page</h1>
        <p className="mt-2 text-slate-500">It may have moved, or the product is no longer listed.</p>
        <Link href="/" className="btn-primary mt-6">Back to the store</Link>
      </div>
    </div>
  );
}
