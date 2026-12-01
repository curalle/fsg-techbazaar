import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/seller/product-form";

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } });
  return (
    <div className="mx-auto max-w-4xl">
      <h2 className="mb-6 text-2xl font-bold tracking-tight">New listing</h2>
      <ProductForm categories={categories} defaultType={type === "service" ? "SERVICE" : "PRODUCT"} uploadsEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />
    </div>
  );
}
