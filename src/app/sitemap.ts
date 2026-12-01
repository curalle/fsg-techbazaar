import type { MetadataRoute } from "next";
import { BASE_URL } from "@/lib/url";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BASE_URL;
  const [products, faculties] = await Promise.all([
    prisma.product.findMany({ where: { status: "ACTIVE" }, select: { slug: true, type: true, updatedAt: true } }),
    prisma.faculty.findMany({ select: { slug: true } }),
  ]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.9 },
    ...["services", "siswarunner", "siswapreneur", "board", "faculties"].map((path) => ({ url: `${base}/${path}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${base}/${p.type === "SERVICE" ? "services" : "products"}/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 })),
    ...faculties.map((f) => ({ url: `${base}/faculties/${f.slug}`, priority: 0.6 })),
  ];
}
