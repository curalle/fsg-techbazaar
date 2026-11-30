import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/seller/product-form";

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <div className="mx-auto max-w-4xl">
      <h2 className="mb-6 text-2xl font-bold tracking-tight">Add a product</h2>
      <ProductForm categories={categories} />
    </div>
  );
}
