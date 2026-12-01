/* Runs on every Vercel build after `prisma db push`. Safe to run repeatedly: it only adds what's missing.
 * - Moves products from the old electronics-only categories into "Tech Products"
 * - Adds the student marketplace categories, faculties, vouchers and demo content if they don't exist yet */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CATEGORIES, LEGACY_CATEGORY_SLUGS, installStudentDemo } from "./demo-data";

const prisma = new PrismaClient();

async function main() {
  const tech = await prisma.category.upsert({
    where: { slug: "tech" },
    update: {},
    create: { ...CATEGORIES[0] },
  });
  const legacy = await prisma.category.findMany({ where: { slug: { in: LEGACY_CATEGORY_SLUGS } } });
  if (legacy.length) {
    const moved = await prisma.product.updateMany({ where: { categoryId: { in: legacy.map((c) => c.id) } }, data: { categoryId: tech.id } });
    await prisma.category.deleteMany({ where: { id: { in: legacy.map((c) => c.id) } } });
    console.log(`Moved ${moved.count} products into Tech Products and removed ${legacy.length} old categories.`);
  }

  // Accounts created before UiTM email verification existed (no student/staff type) stay active.
  const grandfathered = await prisma.user.updateMany({ where: { emailVerified: null, memberType: null }, data: { emailVerified: new Date() } });
  if (grandfathered.count) console.log(`Marked ${grandfathered.count} existing accounts as verified.`);

  // Services are paid at the appointment, so Siswapreneur commission only applies to products.
  await prisma.product.updateMany({ where: { type: "SERVICE", affiliateRate: { gt: 0 } }, data: { affiliateRate: 0 } });

  const hasStudentDemo = await prisma.product.count({ where: { type: "SERVICE" } });
  if (process.env.SKIP_DEMO_CONTENT === "true") {
    for (const c of CATEGORIES) await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: { ...c } });
  } else if (!hasStudentDemo) {
    await installStudentDemo(prisma, await bcrypt.hash("password123", 10));
    console.log("Installed student marketplace demo content.");
  } else {
    for (const c of CATEGORIES) await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: { ...c } });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
