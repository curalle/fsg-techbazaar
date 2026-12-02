import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { REF_COOKIE } from "@/lib/affiliate";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** Siswapreneur share link: /r/CODE?to=/products/x remembers the code for 30 days, then opens the page. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const url = new URL(req.url);
  const to = url.searchParams.get("to");
  const dest = to && /^\/(?![/\\])/.test(to) ? to : "/";
  const res = NextResponse.redirect(new URL(dest, url.origin));
  const affiliate = await prisma.affiliate.findUnique({ where: { code: code.toUpperCase() } });
  if (affiliate && affiliate.status === "ACTIVE") {
    // Count one click per visitor per hour so clicks can't be inflated by refreshing.
    if (await rateLimit(`click:${affiliate.id}:${await clientIp(req.headers)}`, 1, 3600)) {
      await prisma.affiliate.update({ where: { id: affiliate.id }, data: { clicks: { increment: 1 } } });
    }
    res.cookies.set(REF_COOKIE, affiliate.code, { maxAge: 60 * 60 * 24 * 30, path: "/", sameSite: "lax" });
  }
  return res;
}
