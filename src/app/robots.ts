import type { MetadataRoute } from "next";
import { BASE_URL } from "@/lib/url";

export default function robots(): MetadataRoute.Robots {
  const base = BASE_URL;
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/seller", "/admin", "/account", "/api"] }], sitemap: `${base}/sitemap.xml` };
}
