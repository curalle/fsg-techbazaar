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
