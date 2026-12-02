/**
 * Account access rules driven by environment variables:
 * - ADMIN_EMAILS: comma-separated emails that are always admins (promoted on sign-up and sign-in).
 * - NEXT_PUBLIC_SHOW_DEMO_LOGINS: "true" enables the seeded demo accounts in production.
 *   In development they are always enabled.
 */
export function isAdminEmail(email: string) {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export function demoLoginsEnabled() {
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS === "true";
}

/** Accounts created by prisma/seed.ts. */
export function isDemoEmail(email: string) {
  const e = email.toLowerCase();
  return e.endsWith("@fsg.test") || e.endsWith("@example.com");
}

export const STUDENT_DOMAIN = "student.uitm.edu.my";
export const STAFF_DOMAIN = "uitm.edu.my";

/** Which UiTM member type an email belongs to, from its domain. */
export function memberTypeForEmail(email: string): "STUDENT" | "STAFF" | null {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  if (domain === STUDENT_DOMAIN) return "STUDENT";
  if (domain === STAFF_DOMAIN) return "STAFF";
  return null;
}

/** Admins and (when enabled) demo accounts skip the UiTM email rule and verification. */
export function isExemptEmail(email: string) {
  return isAdminEmail(email) || (isDemoEmail(email) && demoLoginsEnabled());
}

/** Pages that need sign-in. Of these, the board, Siswapreneur and rider sign-up also need UiTM membership. */
export const MEMBER_PATHS = ["/services", "/siswarunner", "/siswapreneur", "/board"];
export const UITM_ONLY_PATHS = ["/siswapreneur", "/board", "/siswarunner/join"];

/**
 * Campus members (verified UiTM students and staff, plus the admin) can join the Student board, become
 * Siswapreneurs and register as SiswaRunner riders. Public accounts can shop, book services and contact riders.
 */
export function isCampusMember(u: { email: string; role: string; memberType: string | null; emailVerified: Date | null }) {
  if (u.role === "ADMIN" || isAdminEmail(u.email)) return true;
  if (isDemoEmail(u.email)) return demoLoginsEnabled();
  return Boolean(u.memberType && u.emailVerified);
}
