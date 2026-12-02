import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80).regex(/^[\p{L} .'@/-]+$/u, "Use letters only in your name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  memberType: z.enum(["STUDENT", "STAFF", "PUBLIC"]).optional(),
  memberNo: z.string().trim().toUpperCase().max(20).optional(),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(100)
    .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Use both letters and numbers in your password"),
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
  stock: z.coerce.number().int().min(0).max(100000).default(0),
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
  status: z.enum(["DRAFT", "ACTIVE"]).default("ACTIVE"),
  type: z.enum(["PRODUCT", "SERVICE"]).default("PRODUCT"),
  shippingFee: money.default(0),
  pickupAvailable: z.boolean().default(true),
  affiliatePercent: z.coerce.number().min(0, "Can't be negative").max(50, "Keep it at 50% or less").default(0),
  durationMins: z.coerce.number().int().min(15).max(480).optional().nullable(),
  location: z.string().trim().max(120).optional().nullable(),
  availability: z
    .array(
      z.object({
        weekday: z.coerce.number().int().min(0).max(6),
        start: z.string().regex(/^\d{2}:\d{2}$/),
        end: z.string().regex(/^\d{2}:\d{2}$/),
      }),
    )
    .max(28)
    .default([]),
}).superRefine((d, ctx) => {
  if (d.type === "SERVICE") {
    if (!d.durationMins) ctx.addIssue({ code: "custom", path: ["durationMins"], message: "Set how long one appointment takes" });
    if (!d.location) ctx.addIssue({ code: "custom", path: ["location"], message: "Say where the service happens" });
    if (!d.availability.length) ctx.addIssue({ code: "custom", path: ["availability"], message: "Add at least one available time" });
    d.availability.forEach((a, i) => {
      if (a.end <= a.start) ctx.addIssue({ code: "custom", path: ["availability"], message: `Row ${i + 1}: end time must be after start time` });
    });
  }
});

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  quantity: z.number().int().min(1).max(20),
});

export const checkoutSchema = z.object({
  items: z.array(cartItemSchema).min(1).max(50),
  deliveryMethod: z.enum(["DELIVERY", "PICKUP"]).default("DELIVERY"),
  voucherCode: z.string().trim().max(40).optional().nullable(),
  affiliateCode: z.string().trim().max(40).optional().nullable(),
  buyer: z
    .object({
      name: z.string().trim().min(2, "Enter your full name").max(80),
      email: z.string().trim().toLowerCase().email("Enter a valid email").max(120).optional().or(z.literal("")),
      phone: z.string().trim().regex(/^(\+?6?0)[0-9]{8,10}$/, "Enter a Malaysian phone number, e.g. 0123456789"),
      line1: z.string().trim().max(120).optional().default(""),
      line2: z.string().trim().max(120).optional().default(""),
      postal_code: z.string().trim().max(10).optional().default(""),
      city: z.string().trim().max(60).optional().default(""),
      state: z.string().trim().max(60).optional().default(""),
    })
    .optional(),
});
export type BuyerDetails = NonNullable<z.infer<typeof checkoutSchema>["buyer"]>;

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1000),
});
