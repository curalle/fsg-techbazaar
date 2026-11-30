/**
 * Public base URL of the site. Uses NEXT_PUBLIC_APP_URL when set, otherwise the
 * Vercel production domain (set automatically on Vercel), otherwise localhost.
 */
export const BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
  "http://localhost:3000";
