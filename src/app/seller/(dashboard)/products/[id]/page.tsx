import { notFound } from "next/navigation";
import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/seller/product-form";
import { StatusBadge } from "@/components/status-badge";

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { seller } = await requireSeller();
  const [product, categories] = await Promise.all([
    prisma.product.findFirst({ where: { id, sellerId: seller.id }, include: { variants: true, availability: true } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } }),
  ]);
  if (!product) notFound();
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Edit {product.type === "SERVICE" ? "service" : "product"}</h2>
        <StatusBadge status={product.status} label={product.status === "REJECTED" ? "Hidden by admin" : product.status === "ACTIVE" ? "Live" : undefined} />
      </div>
      <ProductForm
        categories={categories}
        uploadsEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
        product={{
          id: product.id,
          type: product.type,
          title: product.title,
          description: product.description,
          brand: product.brand,
          categoryId: product.categoryId,
          price: product.price / 100,
          compareAtPrice: product.compareAtPrice ? product.compareAtPrice / 100 : null,
          stock: product.stock,
          images: product.images,
          specs: product.specs as Record<string, string>,
          variants: product.variants.map((v) => ({ name: v.name, sku: v.sku ?? "", price: v.price ? v.price / 100 : null, stock: v.stock })),
          status: product.status,
          shippingFee: product.shippingFee / 100,
          pickupAvailable: product.pickupAvailable,
          affiliatePercent: Math.round(product.affiliateRate * 1000) / 10,
          durationMins: product.durationMins,
          location: product.location,
          availability: product.availability.sort((a, b) => a.weekday - b.weekday || a.startMin - b.startMin).map((a) => ({ weekday: a.weekday, start: hhmm(a.startMin), end: hhmm(a.endMin) })),
        }}
      />
    </div>
  );
}
