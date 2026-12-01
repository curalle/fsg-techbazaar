import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { prisma } from "./prisma";
import { demoLoginsEnabled, isAdminEmail, isCampusMember, isDemoEmail } from "./access";
import { clientIp, rateLimit } from "./rate-limit";

export const authOptions: NextAuthOptions = {
  // Sessions last 7 days instead of NextAuth's default 30.
  session: { strategy: "jwt", maxAge: 7 * 24 * 3600 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Email",
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
      async authorize(credentials, req) {
        const email = credentials?.email?.toLowerCase().trim();
        if (!email || !credentials?.password) return null;
        // Slow down password guessing: 8 tries per email and 30 per IP every 15 minutes.
        const ip = await clientIp((req?.headers ?? {}) as Record<string, unknown>);
        if (!(await rateLimit(`login:${email}`, 8, 900)) || !(await rateLimit(`login-ip:${ip}`, 30, 900))) throw new Error("RATE_LIMIT");
        // Seeded demo accounts share a public password, so they are locked in production.
        if (isDemoEmail(email) && !demoLoginsEnabled()) return null;
        let user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;
        const ok = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!ok) return null;
        // Everyone confirms their email first. The admin and demo accounts are exempt.
        if (!user.emailVerified && !isAdminEmail(email) && !isDemoEmail(email)) throw new Error("UNVERIFIED");
        if (isAdminEmail(email) && user.role !== "ADMIN") {
          user = await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
        }
        return { id: user.id, name: user.name, email: user.email, role: user.role, member: isCampusMember(user) };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id;
        token.role = (user as unknown as { role: Role }).role;
        token.member = (user as unknown as { member: boolean }).member;
      }
      // Refresh role on demand (e.g. after a customer becomes a seller)
      if (trigger === "update" && token.id) {
        const fresh = await prisma.user.findUnique({ where: { id: token.id as string } });
        if (fresh) {
          token.role = fresh.role;
          token.member = isCampusMember(fresh);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.member = Boolean(token.member) || token.role === "ADMIN";
      }
      return session;
    },
  },
};

export function getSession() {
  return getServerSession(authOptions);
}

/** Server-side guard. Redirects to login when signed out, home when the role is wrong. */
export async function requireUser(roles?: Role[], callbackUrl = "/") {
  const session = await getSession();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  if (roles && !roles.includes(session.user.role)) redirect("/");
  return session.user;
}

/** Guard for campus features: signed in AND a verified UiTM member, else the members-only page. */
export async function requireMember(callbackUrl = "/") {
  const user = await requireUser(undefined, callbackUrl);
  if (!user.member) redirect("/members-only");
  return user;
}

/** Returns the signed-in seller profile, or redirects to the right onboarding step. */
export async function requireSeller({ approved = true } = {}) {
  // Check the seller record rather than the JWT role, which can be stale right after sign-up.
  const user = await requireUser(undefined, "/seller");
  const seller = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (!seller) redirect("/seller/register");
  if (approved && seller.status !== "APPROVED") redirect("/seller/pending");
  return { user, seller };
}
