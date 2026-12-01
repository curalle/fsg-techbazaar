"use client";

import { useState, useTransition } from "react";
import { CalendarClock, ImagePlus, Package, Plus, Trash2 } from "lucide-react";
import { saveProduct, type ProductFormState } from "@/app/actions/seller";
import { ImageUploadButton } from "@/components/image-upload-button";
import { cn } from "@/lib/format";

type Variant = { name: string; sku: string; price: number | null; stock: number };
type Slot = { weekday: number; start: string; end: string };
export type ProductFormInitial = {
  id: string;
  type: "PRODUCT" | "SERVICE";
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
  shippingFee: number;
  pickupAvailable: boolean;
  affiliatePercent: number;
  durationMins: number | null;
  location: string | null;
  availability: Slot[];
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ProductForm({
  categories,
  product,
  defaultType = "PRODUCT",
  uploadsEnabled,
}: {
  categories: { id: string; name: string; slug: string }[];
  product?: ProductFormInitial;
  defaultType?: "PRODUCT" | "SERVICE";
  uploadsEnabled: boolean;
}) {
  const [type, setType] = useState<"PRODUCT" | "SERVICE">(product?.type ?? defaultType);
  const isService = type === "SERVICE";
  const [f, setF] = useState({
    title: product?.title ?? "",
    description: product?.description ?? "",
    brand: product?.brand ?? "",
    categoryId: product?.categoryId ?? "",
    price: product?.price?.toString() ?? "",
    compareAtPrice: product?.compareAtPrice?.toString() ?? "",
    stock: product?.stock?.toString() ?? "1",
    shippingFee: product?.shippingFee?.toString() ?? "0",
    affiliatePercent: product?.affiliatePercent?.toString() ?? "10",
    durationMins: product?.durationMins?.toString() ?? "60",
    location: product?.location ?? "",
  });
  const [pickup, setPickup] = useState(product?.pickupAvailable ?? true);
  const [images, setImages] = useState<string[]>(product?.images.length ? product.images : [""]);
  const [specs, setSpecs] = useState<[string, string][]>(Object.entries(product?.specs ?? {}).length ? Object.entries(product!.specs) : [["", ""]]);
  const [variants, setVariants] = useState<Variant[]>(product?.variants ?? []);
  const [slots, setSlots] = useState<Slot[]>(product?.availability.length ? product.availability : [{ weekday: 1, start: "14:00", end: "18:00" }]);
  const [state, setState] = useState<ProductFormState>({ error: "" });
  const [pending, start] = useTransition();
  const err = (k: string) => state.fieldErrors?.[k];
  const productCategories = categories.filter((c) => c.slug !== "services");

  function submit(status: "DRAFT" | "ACTIVE") {
    const payload = {
      ...f,
      type,
      categoryId: isService ? categories.find((c) => c.slug === "services")?.id ?? f.categoryId : f.categoryId,
      compareAtPrice: f.compareAtPrice === "" ? null : f.compareAtPrice,
      stock: isService ? 0 : f.stock,
      pickupAvailable: pickup,
      images: images.map((s) => s.trim()).filter(Boolean),
      specs: Object.fromEntries(specs.filter(([k, v]) => k.trim() && v.trim()).map(([k, v]) => [k.trim(), v.trim()])),
      variants: isService ? [] : variants.filter((v) => v.name.trim()).map((v) => ({ ...v, price: v.price === null || Number.isNaN(v.price) ? null : v.price })),
      availability: isService ? slots : [],
      durationMins: isService ? f.durationMins : null,
      location: isService ? f.location : null,
      status,
    };
    start(async () => {
      const res = await saveProduct(product?.id ?? null, payload);
      if (res) setState(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const field = (k: keyof typeof f) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }),
  });
  const Err = ({ k }: { k: string }) => (err(k) ? <p className="mt-1 text-xs text-rose-600">{err(k)}</p> : null);

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit("ACTIVE"); }} className="space-y-6">
      {state.error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200" role="alert">{state.error}</p>}

      {!product && (
        <section className="grid gap-3 sm:grid-cols-2" aria-label="Listing type">
          {([
            ["PRODUCT", Package, "Sell a product", "Physical items with stock and postage"],
            ["SERVICE", CalendarClock, "Offer a service", "Customers book an appointment slot"],
          ] as const).map(([t, Icon, title, hint]) => (
            <button key={t} type="button" onClick={() => setType(t)} aria-pressed={type === t}
              className={cn("flex items-start gap-3 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-card",
                type === t ? "border-brand-600 bg-brand-50 ring-2 ring-brand-100" : "border-slate-200 bg-white")}>
              <Icon className={cn("mt-0.5 h-5 w-5", type === t ? "text-brand-600" : "text-slate-400")} />
              <span><span className="block font-semibold">{title}</span><span className="text-sm text-slate-500">{hint}</span></span>
            </button>
          ))}
        </section>
      )}

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold">Basic information</h3>
        <div>
          <label htmlFor="title" className="label">{isService ? "Service name" : "Product title"}</label>
          <input id="title" required className="input" {...field("title")} placeholder={isService ? "e.g. Calculus tutoring (1 hour)" : "e.g. Homemade brownies (box of 9)"} />
          <Err k="title" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="brand" className="label">{isService ? "Provided by" : "Brand"}</label>
            <input id="brand" required className="input" {...field("brand")} placeholder={isService ? "Your name or business" : "Brand or your store name"} />
          </div>
          {!isService && (
            <div>
              <label htmlFor="categoryId" className="label">Category</label>
              <select id="categoryId" required className="input" {...field("categoryId")}>
                <option value="">Choose a category</option>
                {productCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <Err k="categoryId" />
            </div>
          )}
        </div>
        <div>
          <label htmlFor="description" className="label">Description</label>
          <textarea id="description" required rows={5} className="input" {...field("description")}
            placeholder={isService ? "What's included, who it's for, what to bring…" : "Condition, size, what's in the box, ingredients…"} />
          <Err k="description" />
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <div>
          <h3 className="font-semibold">Photos</h3>
          <p className="text-xs text-slate-500">Up to 8. The first photo is the cover.</p>
        </div>
        <div className="grid gap-3">
          {images.map((src, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5 text-slate-400" />}
              </div>
              <input className="input" value={src} placeholder="Paste an image link (https://…)" aria-label={`Image ${i + 1} URL`}
                onChange={(e) => setImages(images.map((s, j) => (j === i ? e.target.value : s)))} />
              <button type="button" aria-label="Remove image" onClick={() => setImages(images.length > 1 ? images.filter((_, j) => j !== i) : [""])} className="rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <Err k="images" />
        <div className="flex flex-wrap gap-2">
          {uploadsEnabled && (
            <ImageUploadButton
              label="Upload photos"
              onUploaded={(url) => setImages((prev) => [...prev.filter(Boolean), url].slice(0, 8))}
            />
          )}
          {images.length < 8 && (
            <button type="button" onClick={() => setImages([...images, ""])} className="btn-secondary"><Plus className="h-4 w-4" /> Add image link</button>
          )}
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold">{isService ? "Price" : "Price, stock & postage"}</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="price" className="label">{isService ? "Price per session (RM)" : "Price (RM)"}</label>
            <input id="price" required type="number" min="0.01" step="0.01" className="input" {...field("price")} />
            <Err k="price" />
          </div>
          {!isService && (
            <>
              <div>
                <label htmlFor="compareAtPrice" className="label">Original price (RM)</label>
                <input id="compareAtPrice" type="number" min="0" step="0.01" className="input" {...field("compareAtPrice")} placeholder="Optional, shows a discount" />
              </div>
              <div>
                <label htmlFor="stock" className="label">Stock</label>
                <input id="stock" type="number" min="0" className="input disabled:bg-slate-50 disabled:text-slate-400" {...field("stock")} disabled={variants.length > 0} />
                {variants.length > 0 && <p className="mt-1 text-xs text-slate-500">Calculated from options</p>}
              </div>
              <div>
                <label htmlFor="shippingFee" className="label">Postage fee (RM)</label>
                <input id="shippingFee" type="number" min="0" step="0.01" className="input" {...field("shippingFee")} />
                <p className="mt-1 text-xs text-slate-500">0 = free postage. Charged once per order from your store (the highest fee among your items).</p>
                <Err k="shippingFee" />
              </div>
              <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 sm:col-span-2">
                <input type="checkbox" checked={pickup} onChange={(e) => setPickup(e.target.checked)} className="mt-1 h-4 w-4 accent-brand-600" />
                <span><span className="block text-sm font-medium">Allow free campus pickup</span><span className="text-xs text-slate-500">Buyers can choose to meet you on campus instead of postage.</span></span>
              </label>
            </>
          )}
        </div>
      </section>

      {isService && (
        <section className="card space-y-4 p-6">
          <div>
            <h3 className="font-semibold">Appointments</h3>
            <p className="text-xs text-slate-500">Customers pick a free slot within these hours (Malaysia time). You confirm each booking.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="durationMins" className="label">Length of one session</label>
              <select id="durationMins" className="input" {...field("durationMins")}>
                {[15, 30, 45, 60, 90, 120, 180].map((m) => <option key={m} value={m}>{m < 60 ? `${m} minutes` : `${m / 60} hour${m > 60 ? "s" : ""}`}</option>)}
              </select>
              <Err k="durationMins" />
            </div>
            <div>
              <label htmlFor="location" className="label">Location</label>
              <input id="location" className="input" {...field("location")} placeholder="e.g. Library Level 2, or Online (Google Meet)" />
              <Err k="location" />
            </div>
          </div>
          <div className="space-y-2">
            <p className="label">Available hours</p>
            {slots.map((s, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2">
                <select className="input py-2" aria-label="Day" value={s.weekday} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, weekday: Number(e.target.value) } : x)))}>
                  {DAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}
                </select>
                <input type="time" className="input py-2" aria-label="From" value={s.start} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} />
                <input type="time" className="input py-2" aria-label="To" value={s.end} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} />
                <button type="button" aria-label="Remove time" onClick={() => setSlots(slots.filter((_, j) => j !== i))} className="rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <Err k="availability" />
            <button type="button" onClick={() => setSlots([...slots, { weekday: 1, start: "09:00", end: "12:00" }])} className="btn-secondary"><Plus className="h-4 w-4" /> Add time</button>
          </div>
        </section>
      )}

      {!isService && (
      <section className="card space-y-3 p-6">
        <div>
          <h3 className="font-semibold">Siswapreneur commission</h3>
          <p className="text-xs text-slate-500">Students who share your listing with their code earn this % of each sale. It comes out of your earnings. Set 0 to opt out.</p>
        </div>
        <div className="flex items-center gap-2">
          <input id="affiliatePercent" type="number" min="0" max="50" step="0.5" className="input w-28" {...field("affiliatePercent")} aria-label="Siswapreneur commission percent" />
          <span className="text-sm text-slate-500">%</span>
        </div>
        <Err k="affiliatePercent" />
      </section>
      )}

      {!isService && (
        <section className="card space-y-4 p-6">
          <div>
            <h3 className="font-semibold">Options</h3>
            <p className="text-xs text-slate-500">Size, colour, flavour… Leave the price empty to use the main price.</p>
          </div>
          {variants.map((v, i) => (
            <div key={i} className="grid grid-cols-2 gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
              <input className="input col-span-2 sm:col-span-1" placeholder="e.g. Size M / Less sweet" value={v.name} aria-label="Option name"
                onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <input className="input" type="number" step="0.01" min="0" placeholder="Price" value={v.price ?? ""} aria-label="Option price"
                onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, price: e.target.value === "" ? null : Number(e.target.value) } : x)))} />
              <input className="input" type="number" min="0" placeholder="Stock" value={v.stock} aria-label="Option stock"
                onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, stock: Number(e.target.value) } : x)))} />
              <button type="button" aria-label="Remove option" onClick={() => setVariants(variants.filter((_, j) => j !== i))} className="rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setVariants([...variants, { name: "", sku: "", price: null, stock: 0 }])} className="btn-secondary">
            <Plus className="h-4 w-4" /> Add option
          </button>
        </section>
      )}

      <section className="card space-y-4 p-6">
        <h3 className="font-semibold">Details <span className="text-xs font-normal text-slate-500">(optional)</span></h3>
        {specs.map(([k, v], i) => (
          <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-3">
            <input className="input" placeholder="e.g. Condition" value={k} aria-label="Detail name" onChange={(e) => setSpecs(specs.map((s, j) => (j === i ? [e.target.value, s[1]] : s)))} />
            <input className="input" placeholder="e.g. Like new" value={v} aria-label="Detail value" onChange={(e) => setSpecs(specs.map((s, j) => (j === i ? [s[0], e.target.value] : s)))} />
            <button type="button" aria-label="Remove detail" onClick={() => setSpecs(specs.filter((_, j) => j !== i))} className="rounded-full p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setSpecs([...specs, ["", ""]])} className="btn-secondary"><Plus className="h-4 w-4" /> Add detail</button>
      </section>

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-slate-200 bg-white/90 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <button type="button" disabled={pending} onClick={() => submit("DRAFT")} className="btn-secondary">Save as draft</button>
        <button disabled={pending} className="btn-primary">{pending ? "Saving…" : product?.status === "ACTIVE" ? "Save changes" : "Submit for approval"}</button>
      </div>
    </form>
  );
}
