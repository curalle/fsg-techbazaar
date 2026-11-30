import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(100),
});

export const sellerRegisterSchema = z.object({
  storeName: z.string().trim().min(3, "Store name is too short").max(60),
  description: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(30).optional(),
});

const money = z.coerce.number().nonnegative().max(1_000_000);

export const productSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(5000),
  brand: z.string().trim().min(1).max(60),
  categoryId: z.string().min(1, "Choose a category"),
  price: money.refine((v) => v > 0, "Price must be above zero"),
  compareAtPrice: money.optional().nullable(),
  stock: z.coerce.number().int().min(0).max(100000),
  images: z.array(z.string().trim().url("Each image must be a valid URL").or(z.string().regex(/^\/[\w\-./]+$/))).min(1, "Add at least one image").max(8),
  specs: z.record(z.string().max(60), z.string().max(200)).default({}),
  variants: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        sku: z.string().trim().max(60).optional(),
        price: money.optional().nullable(),
        stock: z.coerce.number().int().min(0).max(100000),
      }),
    )
    .max(20)
    .default([]),
  status: z.enum(["DRAFT", "PENDING"]).default("PENDING"),
});

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  quantity: z.number().int().min(1).max(20),
});

export const checkoutSchema = z.object({ items: z.array(cartItemSchema).min(1).max(50) });

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1000),
});
