import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role;
    const path = req.nextUrl.pathname;
    if (path.startsWith("/admin") && role !== "ADMIN") return NextResponse.redirect(new URL("/", req.url));
    // Services and the rider directory need any signed-in account (already enforced by withAuth).
    // The board, Siswapreneur and becoming a rider are for verified UiTM students and staff only.
    const campus = ["/siswapreneur", "/board", "/siswarunner/join"].some((p) => path === p || path.startsWith(p + "/"));
    if (campus && !req.nextauth.token?.member && role !== "ADMIN") return NextResponse.redirect(new URL("/members-only", req.url));
    return NextResponse.next();
  },
  { pages: { signIn: "/login" } },
);

// Admin, seller and account pages need a session, and so do the members-only campus features.
export const config = {
  matcher: [
    "/seller/:path*", "/admin/:path*", "/account/:path*", "/wishlist",
    "/services", "/services/:path*", "/siswarunner", "/siswarunner/:path*", "/siswapreneur", "/siswapreneur/:path*", "/board", "/board/:path*",
  ],
};
