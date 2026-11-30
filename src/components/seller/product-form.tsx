"use client";

import { useState, useTransition } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { saveProduct, type ProductFormState } from "@/app/actions/seller";

type Variant = { name: string; sku: string; price: number | null; stock: number };
type Initial = {
  id: string;
  title: string;
  description: string;
  brand: string;
  categoryId: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  images: string[];
  specs: Record<string, string>;
  variants: Variant[];
  status: string;
};

export function ProductForm({ categories, product }: { categories: { id: string; name: string }[]; product?: Initial }) {
  const [f, setF] = useState({
    title: product?.title ?? "",
    description: product?.description ?? "",
    brand: product?.brand ?? "",
    categoryId: product?.categoryId ?? "",
    price: product?.price?.toString() ?? "",
    compareAtPrice: product?.compareAtPrice?.toString() ?? "",
    stock: product?.stock?.toString() ?? "0",
  });
  const [images, setImages] = useState<string[]>(product?.images.length ? product.images : [""]);
  const [specs, setSpecs] = useState<[string, string][]>(Object.entries(product?.specs ?? {}).length ? Object.entries(product!.specs) : [["", ""]]);
  const [variants, setVariants] = useState<Variant[]>(product?.variants ?? []);
  const [state, setState] = useState<ProductFormState>({ error: "" });
  const [pending, start] = useTransition();
  const err = (k: string) => state.fieldErrors?.[k];

  function submit(status: "DRAFT" | "PENDING") {
    const payload = {
      ...f,
      compareAtPrice: f.compareAtPrice === "" ? null : f.compareAtPrice,
      images: images.map((s) => s.trim()).filter(Boolean),
      specs: Object.fromEntries(specs.filter(([k, v]) => k.trim() && v.trim()).map(([k, v]) => [k.trim(), v.trim()])),
      variants: variants.filter((v) => v.name.trim()).map((v) => ({ ...v, price: v.price === null || Number.isNaN(v.price) ? null : v.price })),
      status,
    };
    start(async () => {
      const res = await saveProduct(product?.id ?? null, payload);
      if (res) setState(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const field = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }) });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit("PENDING"); }} className="space-y-6">
      {state.error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200" role="alert">{state.error}</p>}

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold">Basic information</h3>
        <div>
          <label htmlFor="title" className="label">Product title</label>
          <input id="title" required className="input" {...field("title")} placeholder="e.g. Samsung Galaxy S25 Ultra 5G" />
          {err("title") && <p className="mt-1 text-xs text-rose-600">{err("title")}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="brand" className="label">Brand</label>
            <input id="brand" required className="input" {...field("brand")} />
          </div>
          <div>
            <label htmlFor="categoryId" className="label">Category</label>
            <select id="categoryId" required className="input" {...field("categoryId")}>
              <option value="">Choose a category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {err("categoryId") && <p className="mt-1 text-xs text-rose-600">{err("categoryId")}</p>}
          </div>
        </div>
        <div>
          <label htmlFor="description" className="label">Description</label>
          <textarea id="description" required rows={6} className="input" {...field("description")} placeholder="Key features, what's in the box, warranty…" />
          {err("description") && <p className="mt-1 text-xs text-rose-600">{err("description")}</p>}
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <div>
          <h3 className="font-semibold">Images</h3>
          <p className="text-xs text-slate-500">Paste image URLs (up to 8). The first image is the cover. Connect Vercel Blob or Cloudinary for direct uploads.</p>
        </div>
        <div className="grid gap-3">
          {images.map((src, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5 text-slate-400" />}
              </div>
              <input className="input" value={src} placeholder="https://…" aria-label={`Image ${i + 1} URL`}
                onChange={(e) => setImages(images.map((s, j) => (j === i ? e.target.value : s)))} />
              <button type="button" aria-label="Remove image" onClick={() => setImages(images.length > 1 ? images.filter((_, j) => j !== i) : [""])} className="p-2 text-slate-400 hover:text-rose-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        {err("images") && <p className="text-xs text-rose-600">{err("images")}</p>}
        {images.length < 8 && (
          <button type="button" onClick={() => setImages([...images, ""])} className="btn-secondary"><Plus className="h-4 w-4" /> Add image</button>
        )}
      </section>

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold">Pricing & inventory</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="price" className="label">Price (RM)</label>
            <input id="price" required type="number" min="0.01" step="0.01" className="input" {...field("price")} />
            {err("price") && <p className="mt-1 text-xs text-rose-600">{err("price")}</p>}
          </div>
          <div>
            <label htmlFor="compareAtPrice" className="label">Compare-at price (RM)</label>
            <input id="compareAtPrice" type="number" min="0" step="0.01" className="input" {...field("compareAtPrice")} placeholder="Optional" />
          </div>
          <div>
            <label htmlFor="stock" className="label">Stock</label>
            <input id="stock" type="number" min="0" className="input disabled:bg-slate-50 disabled:text-slate-400" {...field("stock")} disabled={variants.length > 0} />
            {variants.length > 0 && <p className="mt-1 text-xs text-slate-500">Calculated from variants</p>}
          </div>
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <div>
          <h3 className="font-semibold">Variants</h3>
          <p className="text-xs text-slate-500">Storage, colour or size options. Leave price empty to use the base price.</p>
        </div>
        {variants.map((v, i) => (
          <div key={i} className="grid grid-cols-2 gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
            <input className="input col-span-2 sm:col-span-1" placeholder="Name, e.g. 256GB / Black" value={v.name} aria-label="Variant name"
              onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <input className="input" placeholder="SKU" value={v.sku} aria-label="SKU"
              onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, sku: e.target.value } : x)))} />
            <input className="input" type="number" step="0.01" min="0" placeholder="Price" value={v.price ?? ""} aria-label="Variant price"
              onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, price: e.target.value === "" ? null : Number(e.target.value) } : x)))} />
            <input className="input" type="number" min="0" placeholder="Stock" value={v.stock} aria-label="Variant stock"
              onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, stock: Number(e.target.value) } : x)))} />
            <button type="button" aria-label="Remove variant" onClick={() => setVariants(variants.filter((_, j) => j !== i))} className="p-2 text-slate-400 hover:text-rose-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setVariants([...variants, { name: "", sku: "", price: null, stock: 0 }])} className="btn-secondary">
          <Plus className="h-4 w-4" /> Add variant
        </button>
      </section>

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold">Specifications</h3>
        {specs.map(([k, v], i) => (
          <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-3">
            <input className="input" placeholder="e.g. Display" value={k} aria-label="Spec name" onChange={(e) => setSpecs(specs.map((s, j) => (j === i ? [e.target.value, s[1]] : s)))} />
            <input className="input" placeholder='e.g. 6.8" AMOLED 120Hz' value={v} aria-label="Spec value" onChange={(e) => setSpecs(specs.map((s, j) => (j === i ? [s[0], e.target.value] : s)))} />
            <button type="button" aria-label="Remove spec" onClick={() => setSpecs(specs.filter((_, j) => j !== i))} className="p-2 text-slate-400 hover:text-rose-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setSpecs([...specs, ["", ""]])} className="btn-secondary"><Plus className="h-4 w-4" /> Add spec</button>
      </section>

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-slate-200 bg-white/90 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <button type="button" disabled={pending} onClick={() => submit("DRAFT")} className="btn-secondary">Save as draft</button>
        <button disabled={pending} className="btn-primary">{pending ? "Saving…" : product?.status === "ACTIVE" ? "Save changes" : "Submit for review"}</button>
      </div>
    </form>
  );
}
