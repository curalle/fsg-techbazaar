import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role;
    const path = req.nextUrl.pathname;
    if (path.startsWith("/admin") && role !== "ADMIN") return NextResponse.redirect(new URL("/", req.url));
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
