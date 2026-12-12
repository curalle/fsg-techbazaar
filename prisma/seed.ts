/* Demo data for the FSG student marketplace.
 * `npm run db:seed` resets ALL data. `--if-empty` (used by the Vercel build) only seeds a brand-new database. */
import { PrismaClient, type FulfillmentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { installStudentDemo } from "./demo-data";

const prisma = new PrismaClient();

let s = 42;
const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;

const REVIEWS: [number, string][] = [
  [5, "Fast reply and met me at the cafeteria the same day. Recommended!"],
  [5, "Exactly as described, great quality for a student price."],
  [4, "Good overall. Postage took two days but well packed."],
  [5, "Second time buying. Always on time and friendly."],
  [4, "Worth it. Would buy again."],
  [3, "Okay, but the packaging could be better."],
];

async function main() {
  if (process.argv.includes("--if-empty") && (await prisma.user.count()) > 0) {
    console.log("Database already has data, skipping demo seed.");
    return;
  }
  console.log("Resetting data…");
  await prisma.$transaction([
    prisma.postReply.deleteMany(), prisma.post.deleteMany(), prisma.faculty.deleteMany(),
    prisma.affiliatePayout.deleteMany(), prisma.booking.deleteMany(), prisma.serviceAvailability.deleteMany(),
    prisma.payout.deleteMany(), prisma.orderItem.deleteMany(), prisma.order.deleteMany(),
    prisma.voucher.deleteMany(), prisma.affiliate.deleteMany(), prisma.rider.deleteMany(),
    prisma.review.deleteMany(), prisma.wishlistItem.deleteMany(), prisma.productVariant.deleteMany(),
    prisma.product.deleteMany(), prisma.category.deleteMany(), prisma.seller.deleteMany(),
    prisma.user.deleteMany(), prisma.platformSetting.deleteMany(), prisma.newsletterSubscriber.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash("password123", 10);
  await prisma.platformSetting.create({ data: { id: "default", commissionRate: 0.05, shippingFlat: 0, freeShippingAt: 0 } });
  await prisma.user.create({ data: { name: "FSG Admin", email: "admin@fsg.test", passwordHash, role: "ADMIN" } });
  const customer = await prisma.user.create({ data: { name: "Aisyah Rahman", email: "customer@fsg.test", passwordHash } });
  const shoppers = [customer];
  for (const name of ["Danish Tan", "Priyanka Devi", "Irfan Hakimi", "Wong Jia Hui", "Kavitha Raj", "Syafiqah Noor", "Ethan Goh"]) {
    shoppers.push(await prisma.user.create({ data: { name, email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`, passwordHash } }));
  }

  console.log("Installing student marketplace demo…");
  await installStudentDemo(prisma, passwordHash);

  const products = await prisma.product.findMany({ where: { type: "PRODUCT" }, include: { variants: true } });
  const services = await prisma.product.findMany({ where: { type: "SERVICE" } });
  const affiliates = await prisma.affiliate.findMany();
  const vouchers = await prisma.voucher.findMany();

  console.log("Reviews…");
  for (const product of [...products, ...services]) {
    const reviewers = [...shoppers].sort(() => rand() - 0.5).slice(0, int(2, 6));
    for (const u of reviewers) {
      const [rating, comment] = pick(REVIEWS);
      await prisma.review.create({ data: { productId: product.id, userId: u.id, rating, comment, createdAt: new Date(Date.now() - int(1, 50) * 864e5) } });
    }
    const agg = await prisma.review.aggregate({ where: { productId: product.id }, _avg: { rating: true }, _count: true });
    await prisma.product.update({ where: { id: product.id }, data: { rating: agg._avg.rating ?? 0, reviewCount: agg._count } });
  }

  console.log("Orders…");
  for (let n = 0; n < 70; n++) {
    const daysBack = Math.floor(Math.pow(rand(), 1.3) * 30);
    const paidAt = new Date(Date.now() - daysBack * 864e5 - int(0, 20) * 36e5);
    const buyer = pick(shoppers);
    const pickup = rand() > 0.55;
    const lines = [...products].sort(() => rand() - 0.5).slice(0, int(1, 3));
    const affiliate = rand() > 0.6 ? pick(affiliates) : null;
    const seenSeller = new Set<string>();
    const items = lines.map((p) => {
      const variant = p.variants.length ? pick(p.variants) : null;
      const unitPrice = variant?.price ?? p.price;
      const quantity = rand() > 0.8 ? 2 : 1;
      const line = unitPrice * quantity;
      const commission = Math.round(line * 0.05);
      const affiliateCommission = affiliate ? Math.round(line * p.affiliateRate) : 0;
      const shippingShare = !pickup && !seenSeller.has(p.sellerId) ? Math.max(...lines.filter((x) => x.sellerId === p.sellerId).map((x) => x.shippingFee)) : 0;
      seenSeller.add(p.sellerId);
      const fulfillmentStatus: FulfillmentStatus = daysBack > 5 ? "DELIVERED" : daysBack > 1 ? (rand() > 0.4 ? "SHIPPED" : "DELIVERED") : rand() > 0.5 ? "PAID" : "SHIPPED";
      return {
        productId: p.id, variantId: variant?.id, sellerId: p.sellerId, title: p.title, variantName: variant?.name, image: p.images[0],
        unitPrice, quantity, commission, affiliateCommission, shippingShare, sellerEarning: line - commission - affiliateCommission + shippingShare,
        fulfillmentStatus, carrier: fulfillmentStatus !== "PAID" && !pickup ? pick(["J&T Express", "Pos Laju", "SiswaRunner"]) : null,
        trackingNumber: fulfillmentStatus !== "PAID" && !pickup ? `MY${int(100000000, 999999999)}` : null,
        shippedAt: fulfillmentStatus !== "PAID" ? new Date(paidAt.getTime() + 864e5) : null,
        deliveredAt: fulfillmentStatus === "DELIVERED" ? new Date(paidAt.getTime() + 2 * 864e5) : null,
      };
    });
    const subtotal = items.reduce((t, i) => t + i.unitPrice * i.quantity, 0);
    const shipping = items.reduce((t, i) => t + i.shippingShare, 0);
    const voucher = rand() > 0.75 ? pick(vouchers) : null;
    let discount = 0, shippingDiscount = 0;
    if (voucher && subtotal >= voucher.minSpend) {
      if (voucher.type === "SHIPPING") shippingDiscount = shipping;
      else discount = voucher.kind === "FIXED" ? voucher.value : Math.min(Math.round((subtotal * voucher.value) / 100), voucher.maxDiscount ?? Infinity);
    }
    const order = await prisma.order.create({
      data: {
        userId: buyer.id, email: buyer.email, status: "PAID", currency: "myr", subtotal, shipping, discount, shippingDiscount,
        total: subtotal + shipping - discount - shippingDiscount, commissionRate: 0.05, paidAt, createdAt: paidAt, shippingName: buyer.name,
        deliveryMethod: pickup ? "PICKUP" : "DELIVERY", voucherId: discount || shippingDiscount ? voucher!.id : null, affiliateId: affiliate?.id,
        shippingAddress: pickup ? undefined : { line1: `Room ${int(1, 9)}-${int(1, 30)}, Hostel ${pick(["A", "B", "C"])}`, line2: null, city: "Shah Alam", state: "Selangor", postal_code: "40000", country: "MY" },
        items: { create: items },
      },
    });
    if (discount || shippingDiscount) await prisma.voucher.update({ where: { id: voucher!.id }, data: { usedCount: { increment: 1 } } });
    const bySeller = new Map<string, number>();
    for (const i of items) bySeller.set(i.sellerId, (bySeller.get(i.sellerId) ?? 0) + i.sellerEarning);
    for (const [sellerId, amount] of bySeller) {
      await prisma.payout.create({ data: { sellerId, orderId: order.id, amount, currency: "myr", status: daysBack > 3 ? "PAID" : "PENDING", createdAt: paidAt,
        note: daysBack > 3 ? "Settled (demo)" : "Seller has not finished Stripe onboarding. Held for manual payout." } });
    }
    for (const i of items) await prisma.product.update({ where: { id: i.productId }, data: { soldCount: { increment: i.quantity * int(2, 6) } } });
  }
  for (const a of affiliates) await prisma.affiliate.update({ where: { id: a.id }, data: { clicks: int(80, 400) } });
  await prisma.affiliatePayout.create({ data: { affiliateId: affiliates[0].id, amount: 2500, note: "November payout (demo)" } });

  console.log("Bookings…");
  const statuses = ["PENDING", "CONFIRMED", "CONFIRMED", "COMPLETED"] as const;
  for (let n = 0; n < 14; n++) {
    const sv = pick(services);
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() + int(-6, 7));
    start.setUTCHours(int(2, 10)); // 10am to 6pm Malaysia time
    const past = start < new Date();
    await prisma.booking.create({
      data: { productId: sv.id, sellerId: sv.sellerId, customerId: pick(shoppers).id, startsAt: start, endsAt: new Date(start.getTime() + (sv.durationMins ?? 60) * 6e4),
        status: past ? "COMPLETED" : pick([...statuses].slice(0, 3)), phone: "+60 12-000 " + int(1000, 9999), price: sv.price, note: n % 3 === 0 ? "First time, please be patient!" : null },
    });
  }

  const firstPost = await prisma.post.findFirst({ where: { kind: "DISCUSSION" } });
  if (firstPost) {
    await prisma.postReply.createMany({ data: [
      { postId: firstPost.id, authorId: shoppers[1].id, body: "Trees and graphs came out every year. Count me in for Thursday!" },
      { postId: firstPost.id, authorId: shoppers[3].id, body: "Tutor Corner has a past-year walkthrough session, worth booking." },
    ] });
  }

  await prisma.wishlistItem.createMany({ data: products.slice(0, 4).map((p) => ({ userId: customer.id, productId: p.id })) });
  await prisma.user.updateMany({ where: { emailVerified: null }, data: { emailVerified: new Date() } }); // demo accounts count as verified
  console.log("Seed complete. Logins (password123): customer@fsg.test · seller@fsg.test · tutor@fsg.test · siswa1@fsg.test · rider1@fsg.test · admin@fsg.test");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
