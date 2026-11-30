import { notFound } from "next/navigation";
import { requireSeller } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/seller/product-form";
import { StatusBadge } from "@/components/status-badge";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { seller } = await requireSeller();
  const [product, categories] = await Promise.all([
    prisma.product.findFirst({ where: { id, sellerId: seller.id }, include: { variants: true } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Edit product</h2>
        <StatusBadge status={product.status} />
      </div>
      <ProductForm
        categories={categories}
        product={{
          id: product.id,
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
        }}
      />
    </div>
  );
}
