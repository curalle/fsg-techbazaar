"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, User } from "lucide-react";

type U = { name: string; email: string; role: "CUSTOMER" | "SELLER" | "ADMIN"; member?: boolean } | null;

export function AccountMenu({ user }: { user: U }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  if (!user) {
    return (
      <Link href="/login" className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
        <User className="h-5 w-5" /> <span className="hidden sm:inline">Sign in</span>
      </Link>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden max-w-28 truncate sm:inline">{user.name.split(" ")[0]}</span>
        <ChevronDown className="h-4 w-4" />
      </button>
      {open && (
        <div className="animate-pop absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm shadow-card">
          <div className="border-b border-slate-100 px-4 py-2">
            <p className="font-medium text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <Link href="/account/orders" className="menu-item">My orders</Link>
          <Link href="/account/bookings" className="menu-item">My bookings</Link>
          <Link href="/account/notifications" className="menu-item">Email settings</Link>
          <Link href="/wishlist" className="menu-item">Wishlist</Link>
          {user.member && (
            <>
              <div className="my-1 border-t border-slate-100" />
              <Link href="/siswapreneur" className="menu-item">Siswapreneur</Link>
              <Link href="/siswarunner/join" className="menu-item">My rider profile</Link>
              <Link href="/board/new" className="menu-item">Post on the board</Link>
            </>
          )}
          <div className="my-1 border-t border-slate-100" />
          {user.role === "CUSTOMER" ? (
            <Link href="/seller/register" className="menu-item">Become a seller</Link>
          ) : (
            <Link href="/seller" className="menu-item">Seller dashboard</Link>
          )}
          {user.role === "ADMIN" && <Link href="/admin" className="menu-item">Admin panel</Link>}
          <button onClick={() => signOut({ callbackUrl: "/" })} className="block w-full border-t border-slate-100 px-4 py-2 text-left text-rose-600 hover:bg-rose-50">
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
