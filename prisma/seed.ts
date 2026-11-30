/* Demo data for FSG TechBazaar. `npm run db:seed` resets all data; `--if-empty` seeds only an empty database. */
import { PrismaClient, type FulfillmentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Deterministic pseudo-random so every seed looks the same.
let s = 42;
const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const art = (type: string, start: number) => [0, 1, 2].map((i) => `/products/${type}-${((start + i * 3) % 8) + 1}.svg`);

const CATEGORIES = [
  { name: "Smartphones", slug: "smartphones", icon: "smartphone", art: "phone", description: "The latest 5G flagships and value phones." },
  { name: "Laptops", slug: "laptops", icon: "laptop", art: "laptop", description: "Ultrabooks, creator and gaming laptops." },
  { name: "Audio", slug: "audio", icon: "headphones", art: "headphones", description: "Headphones, earbuds and speakers." },
  { name: "Wearables", slug: "wearables", icon: "watch", art: "watch", description: "Smartwatches and fitness trackers." },
  { name: "Cameras", slug: "cameras", icon: "camera", art: "camera", description: "Mirrorless, action and instant cameras." },
  { name: "Gaming", slug: "gaming", icon: "gamepad", art: "gamepad", description: "Consoles, controllers and gaming gear." },
  { name: "Tablets", slug: "tablets", icon: "tablet", art: "tablet", description: "Tablets for work, study and play." },
  { name: "Accessories", slug: "accessories", icon: "plug", art: "plug", description: "Chargers, power banks, cables and more." },
];

type P = {
  title: string; brand: string; cat: string; price: number; compare?: number; stock: number;
  specs: Record<string, string>; variants?: [string, number | null, number][]; deal?: boolean; featured?: boolean; desc: string;
};

const PRODUCTS: P[] = [
  { title: "Samsung Galaxy S25 Ultra 5G", brand: "Samsung", cat: "smartphones", price: 5299, compare: 5999, stock: 40, featured: true, deal: true,
    specs: { Display: '6.9" Dynamic AMOLED 2X, 120Hz', Chip: "Snapdragon 8 Elite", Camera: "200MP main + 50MP ultra-wide", Battery: "5000mAh, 45W", Warranty: "1 year Samsung Malaysia" },
    variants: [["256GB · Titanium Black", 5299, 15], ["512GB · Titanium Silver", 5899, 12], ["1TB · Titanium Blue", 6899, 4]],
    desc: "Samsung's most capable phone, with a built-in S Pen, a 200MP camera and Galaxy AI features for translation, editing and search.\n\nIn the box: phone, USB-C cable, SIM tool. Official Malaysia set with local warranty." },
  { title: "iPhone 16 Pro", brand: "Apple", cat: "smartphones", price: 5499, stock: 30, featured: true,
    specs: { Display: '6.3" Super Retina XDR, ProMotion', Chip: "A18 Pro", Camera: "48MP Fusion, 5x telephoto", Material: "Titanium", Warranty: "1 year Apple Malaysia" },
    variants: [["128GB · Natural Titanium", 5499, 10], ["256GB · Desert Titanium", 5999, 12], ["512GB · Black Titanium", 6999, 8]],
    desc: "Titanium design, the A18 Pro chip and a new Camera Control button make this the most advanced iPhone Pro yet. MY set with Apple warranty." },
  { title: "Xiaomi 15T Pro", brand: "Xiaomi", cat: "smartphones", price: 2799, compare: 3199, stock: 55, deal: true,
    specs: { Display: '6.67" AMOLED 144Hz', Chip: "Dimensity 9400+", Camera: "Leica 50MP triple", Battery: "5500mAh, 90W HyperCharge" },
    variants: [["12GB + 256GB", 2799, 30], ["12GB + 512GB", 3099, 25]],
    desc: "Flagship performance with Leica optics and 90W charging that fills the battery in about 30 minutes." },
  { title: "Google Pixel 9a", brand: "Google", cat: "smartphones", price: 2099, stock: 25,
    specs: { Display: '6.3" Actua OLED 120Hz', Chip: "Tensor G4", Camera: "48MP + 13MP", Updates: "7 years of OS updates" },
    desc: "Pixel smarts at a friendlier price: Gemini built in, a great camera and seven years of updates." },
  { title: "Honor Magic7 Lite", brand: "Honor", cat: "smartphones", price: 1299, compare: 1499, stock: 70,
    specs: { Display: '6.78" AMOLED', Battery: "6600mAh", Durability: "Drop-resistant up to 2m", Storage: "8GB + 512GB" },
    desc: "A huge 6600mAh battery and an ultra-tough display in a slim body. Great value for everyday use." },

  { title: 'MacBook Air 13" M4', brand: "Apple", cat: "laptops", price: 4999, stock: 20, featured: true,
    specs: { Chip: "Apple M4 10-core CPU", Memory: "16GB unified", Display: '13.6" Liquid Retina', Battery: "Up to 18 hours", Weight: "1.24kg" },
    variants: [["16GB · 256GB · Midnight", 4999, 8], ["16GB · 512GB · Sky Blue", 5999, 7], ["24GB · 512GB · Silver", 6799, 5]],
    desc: "Featherlight and fanless, now with the M4 chip and 16GB memory as standard. Perfect for students and professionals." },
  { title: "ASUS ROG Zephyrus G14 (2025)", brand: "ASUS", cat: "laptops", price: 8999, compare: 9999, stock: 8, deal: true,
    specs: { CPU: "AMD Ryzen AI 9 HX 370", GPU: "NVIDIA RTX 5070 Ti", Display: '14" 3K OLED 120Hz', Memory: "32GB LPDDR5X", Storage: "1TB NVMe" },
    desc: "A compact powerhouse with an OLED display, CNC aluminium chassis and RTX 50-series graphics." },
  { title: "Lenovo Yoga Slim 7i Aura Edition", brand: "Lenovo", cat: "laptops", price: 5299, stock: 14,
    specs: { CPU: "Intel Core Ultra 7 258V", Display: '15.3" 2.8K 120Hz', Memory: "32GB", Storage: "1TB SSD", Battery: "70Wh" },
    desc: "Copilot+ PC with all-day battery life and a bright 2.8K display in a premium aluminium body." },
  { title: "Acer Aspire Go 15", brand: "Acer", cat: "laptops", price: 1699, compare: 1899, stock: 35,
    specs: { CPU: "Intel Core i3-N305", Memory: "8GB", Storage: "512GB SSD", Display: '15.6" Full HD', OS: "Windows 11 Home" },
    desc: "Reliable, affordable laptop for school and home office. Comes with Microsoft Office Home & Student." },

  { title: "Sony WH-1000XM6 Wireless Noise Cancelling Headphones", brand: "Sony", cat: "audio", price: 1799, compare: 1999, stock: 45, featured: true, deal: true,
    specs: { ANC: "Adaptive, 12 mics", Battery: "30 hours", Codec: "LDAC, AAC, SBC", Weight: "254g" },
    variants: [["Black", null, 25], ["Platinum Silver", null, 20]],
    desc: "Industry-leading noise cancelling with a new 12-microphone array and studio-tuned sound." },
  { title: "AirPods Pro 3", brand: "Apple", cat: "audio", price: 1199, stock: 60,
    specs: { ANC: "Active Noise Cancellation", Feature: "Heart-rate sensing", Battery: "8h (24h with case)", Charging: "USB-C, MagSafe" },
    desc: "Better noise cancellation, a refined fit and built-in heart-rate sensing for workouts." },
  { title: "JBL Charge 6 Portable Speaker", brand: "JBL", cat: "audio", price: 799, compare: 899, stock: 50,
    specs: { Battery: "24 hours", Rating: "IP68", Feature: "Power bank output", Connectivity: "Bluetooth 5.4, Auracast" },
    variants: [["Black", null, 20], ["Blue", null, 15], ["Red", null, 15]],
    desc: "Big JBL Pro Sound, IP68 water and dust protection, and a built-in power bank." },
  { title: "Soundcore Liberty 4 Pro Earbuds", brand: "Anker", cat: "audio", price: 549, compare: 649, stock: 80, deal: true,
    specs: { ANC: "Adaptive 3.0", Battery: "10h (40h with case)", Case: "Smart touch display", Codec: "LDAC" },
    desc: "Premium earbuds with a smart charging case display, LDAC hi-res audio and strong ANC." },
  { title: "Marshall Emberton III", brand: "Marshall", cat: "audio", price: 749, stock: 22,
    specs: { Battery: "32+ hours", Rating: "IP67", Sound: "True stereophonic 360°" },
    desc: "Iconic Marshall styling with 360° sound and more than 32 hours of playtime." },

  { title: "Apple Watch Series 11 GPS 45mm", brand: "Apple", cat: "wearables", price: 1899, stock: 28,
    specs: { Display: "Always-On Retina", Health: "ECG, Blood Oxygen, Sleep score", Battery: "24 hours", Water: "WR50" },
    variants: [["Jet Black Aluminium", null, 12], ["Rose Gold Aluminium", null, 8], ["Silver Aluminium", null, 8]],
    desc: "The thinnest Apple Watch with a bigger display, faster charging and advanced health features." },
  { title: "Samsung Galaxy Watch8 Classic", brand: "Samsung", cat: "wearables", price: 1599, compare: 1799, stock: 18, deal: true,
    specs: { Display: '1.5" Super AMOLED', Bezel: "Rotating", Health: "Antioxidant index, BIA", Storage: "64GB" },
    desc: "Rotating bezel, premium stainless steel and Galaxy AI health coaching." },
  { title: "Garmin Forerunner 265", brand: "Garmin", cat: "wearables", price: 1699, stock: 15,
    specs: { Display: "AMOLED", GPS: "Multi-band", Battery: "Up to 13 days", Training: "Training readiness, HRV status" },
    desc: "Running smartwatch with an AMOLED display, accurate multi-band GPS and training insights." },
  { title: "Xiaomi Smart Band 10", brand: "Xiaomi", cat: "wearables", price: 199, compare: 229, stock: 150,
    specs: { Display: '1.72" AMOLED', Battery: "21 days", Modes: "150+ sports modes" },
    desc: "Big, bright AMOLED band with three weeks of battery life at a pocket-friendly price." },

  { title: "Sony Alpha a7 IV Mirrorless Camera (Body)", brand: "Sony", cat: "cameras", price: 9499, compare: 10299, stock: 6, featured: true,
    specs: { Sensor: "33MP full-frame", Video: "4K 60p 10-bit", AF: "Real-time Eye AF", Stabilisation: "5-axis IBIS" },
    desc: "The all-rounder full-frame camera for hybrid photo and video creators." },
  { title: "GoPro HERO13 Black", brand: "GoPro", cat: "cameras", price: 1799, compare: 1999, stock: 25, deal: true,
    specs: { Video: "5.3K60", Stabilisation: "HyperSmooth 6.0", Water: "Waterproof to 10m", Battery: "1900mAh Enduro" },
    desc: "Rugged, waterproof action camera with incredible stabilisation and swappable lens mods." },
  { title: "Fujifilm Instax Mini 12", brand: "Fujifilm", cat: "cameras", price: 349, stock: 60,
    specs: { Film: "Instax Mini", Exposure: "Automatic", Feature: "Close-up mode" },
    variants: [["Pastel Blue", null, 20], ["Blossom Pink", null, 20], ["Clay White", null, 20]],
    desc: "Point, shoot and print. The easiest instant camera, with automatic exposure." },
  { title: "DJI Osmo Pocket 3", brand: "DJI", cat: "cameras", price: 2399, stock: 12,
    specs: { Sensor: '1" CMOS', Video: "4K 120fps", Gimbal: "3-axis", Screen: '2" rotating OLED' },
    desc: "A pocketable vlogging camera with a 1-inch sensor and 3-axis stabilisation." },

  { title: "PlayStation 5 Pro Console", brand: "Sony", cat: "gaming", price: 3599, stock: 10, featured: true,
    specs: { Storage: "2TB SSD", GPU: "Upgraded, ray tracing", Output: "Up to 8K", Feature: "PSSR AI upscaling" },
    desc: "The most powerful PlayStation, with faster rendering, advanced ray tracing and AI upscaling." },
  { title: "Nintendo Switch 2", brand: "Nintendo", cat: "gaming", price: 2099, stock: 16,
    specs: { Display: '7.9" 1080p 120Hz', Output: "4K docked", Storage: "256GB" },
    variants: [["Console only", 2099, 10], ["Mario Kart World Bundle", 2299, 6]],
    desc: "Bigger screen, magnetic Joy-Con 2 controllers and 4K TV play." },
  { title: "Xbox Wireless Controller", brand: "Microsoft", cat: "gaming", price: 259, compare: 299, stock: 90, deal: true,
    specs: { Connectivity: "Bluetooth, USB-C", Battery: "AA (40h)", Compatibility: "Xbox, PC, mobile" },
    variants: [["Carbon Black", null, 40], ["Robot White", null, 30], ["Shock Blue", null, 20]],
    desc: "Textured grip, hybrid D-pad and a share button. Works with Xbox, PC and mobile." },
  { title: "Logitech G Pro X Superlight 2 Mouse", brand: "Logitech", cat: "gaming", price: 649, stock: 34,
    specs: { Weight: "60g", Sensor: "HERO 2, 32K DPI", Battery: "95 hours", Polling: "Up to 8kHz" },
    desc: "The ultra-light esports mouse chosen by pros, now with HERO 2 sensor and 8K polling." },

  { title: 'iPad Air 11" M3', brand: "Apple", cat: "tablets", price: 2799, stock: 22,
    specs: { Chip: "Apple M3", Display: '11" Liquid Retina', Storage: "128GB", Support: "Apple Pencil Pro" },
    variants: [["128GB Wi-Fi · Space Grey", 2799, 10], ["256GB Wi-Fi · Blue", 3299, 8], ["256GB 5G · Purple", 3999, 4]],
    desc: "Serious performance in a thin and light design, with Apple Intelligence and Pencil Pro support." },
  { title: "Samsung Galaxy Tab S10 FE", brand: "Samsung", cat: "tablets", price: 1899, compare: 2199, stock: 26, deal: true,
    specs: { Display: '10.9" 90Hz', Pen: "S Pen included", Water: "IP68", Battery: "8000mAh" },
    desc: "A tough, water-resistant tablet with an S Pen in the box. Great for notes and streaming." },
  { title: "Xiaomi Pad 7", brand: "Xiaomi", cat: "tablets", price: 1499, stock: 40,
    specs: { Display: '11.2" 3.2K 144Hz', Chip: "Snapdragon 7+ Gen 3", Battery: "8850mAh" },
    desc: "A sharp 3.2K 144Hz display and flagship-class chip at a mid-range price." },

  { title: "Anker Prime 26,250mAh 300W Power Bank", brand: "Anker", cat: "accessories", price: 599, compare: 699, stock: 70,
    specs: { Capacity: "26,250mAh", Output: "300W max", Ports: "2× USB-C, 1× USB-A", Display: "Smart digital display" },
    desc: "Charge a laptop and phone at full speed from one bank. Airline-friendly capacity." },
  { title: "UGREEN Nexode 100W GaN Charger", brand: "UGREEN", cat: "accessories", price: 229, stock: 120,
    specs: { Output: "100W", Ports: "3× USB-C, 1× USB-A", Plug: "UK 3-pin (Malaysia)" },
    desc: "Compact GaN charger that powers a laptop, tablet and phone at the same time." },
  { title: "Baseus MagSafe Car Mount Charger", brand: "Baseus", cat: "accessories", price: 139, compare: 169, stock: 85, deal: true,
    specs: { Output: "15W wireless", Mount: "Vent clip, magnetic", Compatibility: "iPhone 12 and newer" },
    desc: "Snap your phone on and it charges. Strong magnets hold steady on bumpy roads." },
];

const REVIEWS = [
  [5, "Original set, fast delivery and well packed. Seller replied quickly to my questions."],
  [5, "Excellent quality. Exactly as described, totally worth the price."],
  [4, "Very good overall. Delivery took one extra day but the product is great."],
  [5, "Second time buying from this store. Always genuine and the warranty card is included."],
  [4, "Good value. Battery life is better than I expected."],
  [3, "Product is fine but the box was a little dented on arrival."],
  [5, "Super fast shipping to Penang, received in 2 days. Highly recommended!"],
  [4, "Works perfectly. Wish there were more colour options."],
];

async function main() {
  // `--if-empty` (used by the Vercel build) only seeds a brand-new database and never wipes real data.
  if (process.argv.includes("--if-empty") && (await prisma.user.count()) > 0) {
    console.log("Database already has data, skipping demo seed.");
    return;
  }
  console.log("Resetting data…");
  await prisma.$transaction([
    prisma.payout.deleteMany(), prisma.orderItem.deleteMany(), prisma.order.deleteMany(),
    prisma.review.deleteMany(), prisma.wishlistItem.deleteMany(), prisma.productVariant.deleteMany(),
    prisma.product.deleteMany(), prisma.category.deleteMany(), prisma.seller.deleteMany(),
    prisma.user.deleteMany(), prisma.platformSetting.deleteMany(), prisma.newsletterSubscriber.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash("password123", 10);
  await prisma.platformSetting.create({ data: { id: "default", commissionRate: 0.1, shippingFlat: 1000, freeShippingAt: 20000 } });

  await prisma.user.create({ data: { name: "Platform Admin", email: "admin@fsg.test", passwordHash, role: "ADMIN" } });
  const customer = await prisma.user.create({ data: { name: "Aisyah Rahman", email: "customer@fsg.test", passwordHash } });
  const shoppers = [customer];
  for (const name of ["Daniel Tan", "Priya Nair", "Hafiz Ismail", "Mei Ling Wong", "Arjun Kumar", "Nurul Huda", "Jason Lim", "Siti Aminah", "Kevin Chong", "Farah Zainal"]) {
    shoppers.push(await prisma.user.create({ data: { name, email: `${slug(name)}@example.com`, passwordHash } }));
  }

  const sellerDefs = [
    { name: "Hakim Abdullah", email: "seller@fsg.test", store: "Gadget Hub KL", desc: "Authorised reseller for Samsung, Xiaomi and Honor. Based in Kuala Lumpur since 2016.", status: "APPROVED" as const },
    { name: "Wei Jie Ong", email: "technation@fsg.test", store: "TechNation MY", desc: "Laptops, tablets and Apple products with official Malaysian warranty.", status: "APPROVED" as const },
    { name: "Sarah Yusof", email: "audiohaven@fsg.test", store: "Audio Haven", desc: "Premium audio specialists. Headphones, earbuds and speakers.", status: "APPROVED" as const },
    { name: "Ravi Chandran", email: "gamezone@fsg.test", store: "GameZone Penang", desc: "Consoles, controllers, cameras and creator gear.", status: "APPROVED" as const },
    { name: "Lina Hassan", email: "newseller@fsg.test", store: "Smart Living Store", desc: "Smart home and accessories. Waiting for approval.", status: "PENDING" as const },
  ];
  const sellers = [];
  for (const d of sellerDefs) {
    const user = await prisma.user.create({ data: { name: d.name, email: d.email, passwordHash, role: d.status === "APPROVED" ? "SELLER" : "CUSTOMER" } });
    sellers.push(await prisma.seller.create({ data: { userId: user.id, storeName: d.store, slug: slug(d.store), description: d.desc, status: d.status, phone: "+60 3-2711 0000", createdAt: new Date(Date.now() - int(200, 900) * 864e5) } }));
  }
  const storeFor: Record<string, number> = { smartphones: 0, accessories: 0, laptops: 1, tablets: 1, audio: 2, wearables: 2, gaming: 3, cameras: 3 };

  const categories: Record<string, { id: string; art: string }> = {};
  for (const c of CATEGORIES) {
    const row = await prisma.category.create({ data: { name: c.name, slug: c.slug, icon: c.icon, description: c.description } });
    categories[c.slug] = { id: row.id, art: c.art };
  }

  console.log("Creating products…");
  const products = [];
  let dealIdx = 0;
  for (const [i, p] of PRODUCTS.entries()) {
    const cat = categories[p.cat];
    const seller = sellers[i % 7 === 6 ? (storeFor[p.cat] + 1) % 4 : storeFor[p.cat]];
    const product = await prisma.product.create({
      data: {
        title: p.title, slug: slug(p.title), brand: p.brand, description: p.desc,
        categoryId: cat.id, sellerId: seller.id, price: p.price * 100, compareAtPrice: p.compare ? p.compare * 100 : null,
        images: art(cat.art, i), specs: p.specs,
        stock: p.variants ? p.variants.reduce((n, v) => n + v[2], 0) : p.stock,
        status: "ACTIVE", featured: Boolean(p.featured),
        dealEndsAt: p.deal ? new Date(Date.now() + (2 + dealIdx++ * 0.35) * 864e5) : null,
        createdAt: new Date(Date.now() - (PRODUCTS.length - i) * 864e5 * 2),
        variants: p.variants ? { create: p.variants.map(([name, price, stock]) => ({ name, price: price ? price * 100 : null, stock, sku: `${slug(p.brand).toUpperCase()}-${slug(name).slice(0, 12).toUpperCase()}` })) } : undefined,
      },
      include: { variants: true },
    });
    products.push(product);
  }
  // A couple of listings waiting for moderation
  await prisma.product.create({ data: { title: "Smart Wi-Fi Plug (4-Pack)", slug: "smart-wi-fi-plug-4-pack", brand: "TP-Link Tapo", description: "Control appliances from your phone, set schedules and track energy use. Works with Alexa and Google Home.", categoryId: categories.accessories.id, sellerId: sellers[0].id, price: 12900, stock: 50, images: art("plug", 5), specs: { Load: "13A", App: "Tapo" }, status: "PENDING" } });
  await prisma.product.create({ data: { title: "Redmi Buds 6 Pro", brand: "Xiaomi", slug: "redmi-buds-6-pro", description: "Hybrid ANC earbuds with triple drivers and up to 36 hours of battery with the case.", categoryId: categories.audio.id, sellerId: sellers[2].id, price: 32900, compareAtPrice: 37900, stock: 40, images: art("headphones", 6), specs: { ANC: "55dB", Battery: "36h" }, status: "PENDING" } });

  console.log("Creating reviews…");
  for (const product of products) {
    const n = int(3, 8);
    const reviewers = [...shoppers].sort(() => rand() - 0.5).slice(0, n);
    for (const u of reviewers) {
      const [rating, comment] = pick(REVIEWS);
      await prisma.review.create({ data: { productId: product.id, userId: u.id, rating: rating as number, comment: comment as string, createdAt: new Date(Date.now() - int(1, 60) * 864e5) } });
    }
    const agg = await prisma.review.aggregate({ where: { productId: product.id }, _avg: { rating: true }, _count: true });
    await prisma.product.update({ where: { id: product.id }, data: { rating: agg._avg.rating ?? 0, reviewCount: agg._count } });
  }

  console.log("Creating 30 days of orders…");
  const cities = [["Kuala Lumpur", "Wilayah Persekutuan", "50450"], ["Petaling Jaya", "Selangor", "47800"], ["George Town", "Penang", "10200"], ["Johor Bahru", "Johor", "80000"], ["Kota Kinabalu", "Sabah", "88000"], ["Ipoh", "Perak", "30450"]];
  for (let n = 0; n < 90; n++) {
    const daysBack = Math.floor(Math.pow(rand(), 1.3) * 30);
    const paidAt = new Date(Date.now() - daysBack * 864e5 - int(0, 20) * 36e5);
    const buyer = pick(shoppers);
    const lines = [...products].sort(() => rand() - 0.5).slice(0, int(1, 3));
    const items = lines.map((p) => {
      const variant = p.variants.length ? pick(p.variants) : null;
      const unitPrice = variant?.price ?? p.price;
      const quantity = rand() > 0.85 ? 2 : 1;
      const commission = Math.round(unitPrice * quantity * 0.1);
      const age = daysBack;
      const fulfillmentStatus: FulfillmentStatus = age > 6 ? "DELIVERED" : age > 2 ? (rand() > 0.3 ? "SHIPPED" : "DELIVERED") : rand() > 0.5 ? "PAID" : "SHIPPED";
      return {
        productId: p.id, variantId: variant?.id, sellerId: p.sellerId, title: p.title, variantName: variant?.name, image: p.images[0],
        unitPrice, quantity, commission, sellerEarning: unitPrice * quantity - commission, fulfillmentStatus,
        carrier: fulfillmentStatus !== "PAID" ? pick(["J&T Express", "Pos Laju", "Ninja Van", "DHL eCommerce"]) : null,
        trackingNumber: fulfillmentStatus !== "PAID" ? `MY${int(100000000, 999999999)}` : null,
        shippedAt: fulfillmentStatus !== "PAID" ? new Date(paidAt.getTime() + 864e5) : null,
        deliveredAt: fulfillmentStatus === "DELIVERED" ? new Date(paidAt.getTime() + 3 * 864e5) : null,
      };
    });
    const subtotal = items.reduce((t, i) => t + i.unitPrice * i.quantity, 0);
    const shipping = subtotal >= 20000 ? 0 : 1000;
    const [city, state, postal_code] = pick(cities);
    const order = await prisma.order.create({
      data: {
        userId: buyer.id, email: buyer.email, status: "PAID", currency: "myr", subtotal, shipping, total: subtotal + shipping,
        commissionRate: 0.1, paidAt, createdAt: paidAt, shippingName: buyer.name,
        shippingAddress: { line1: `${int(1, 120)}, Jalan ${pick(["Ampang", "Bukit Bintang", "Tun Razak", "Sultan Ismail", "Gasing"])}`, line2: null, city, state, postal_code, country: "MY" },
        items: { create: items },
      },
    });
    const bySeller = new Map<string, number>();
    for (const i of items) bySeller.set(i.sellerId, (bySeller.get(i.sellerId) ?? 0) + i.sellerEarning);
    for (const [sellerId, amount] of bySeller) {
      const settled = daysBack > 3;
      await prisma.payout.create({
        data: { sellerId, orderId: order.id, amount, currency: "myr", status: settled ? "PAID" : "PENDING", createdAt: paidAt,
          stripeTransferId: settled ? `tr_demo_${order.number}_${sellerId.slice(-4)}` : null,
          note: settled ? null : "Seller has not finished Stripe onboarding. Held for manual payout." },
      });
    }
    for (const i of items) await prisma.product.update({ where: { id: i.productId }, data: { soldCount: { increment: i.quantity * int(3, 9) } } });
  }

  await prisma.wishlistItem.createMany({ data: products.slice(0, 4).map((p) => ({ userId: customer.id, productId: p.id })) });

  console.log(`Seed complete: ${products.length + 2} products, ${sellers.length} sellers, 90 orders.`);
  console.log("Logins (password123): customer@fsg.test · seller@fsg.test · admin@fsg.test");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
