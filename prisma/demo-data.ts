/* Demo content for the FSG student marketplace. Used by seed.ts (fresh database) and sync.ts (live database top-up). */
import type { PostKind, PrismaClient } from "@prisma/client";

export const CATEGORIES = [
  { name: "Tech Products", slug: "tech", icon: "smartphone", description: "Gadgets, accessories and pre-loved devices from fellow students." },
  { name: "Skincare & Beauty", slug: "skincare", icon: "sparkles", description: "Student-made and trusted skincare, makeup and self-care." },
  { name: "Household", slug: "household", icon: "home", description: "Dorm and home essentials: kitchen, storage, bedding and more." },
  { name: "Food & Drinks", slug: "food", icon: "utensils", description: "Homemade food, snacks, coffee and drinks by FSG students." },
  { name: "Fashion", slug: "fashion", icon: "shirt", description: "Clothing, tudung, accessories and pre-loved fashion." },
  { name: "Books & Stationery", slug: "books", icon: "book", description: "Textbooks, notes, stationery and study tools." },
  { name: "Handmade & Crafts", slug: "handmade", icon: "gift", description: "Gifts, crochet, art prints and crafts made on campus." },
  { name: "Services", slug: "services", icon: "calendar", description: "Book tutors, repairs, photographers, barbers and more." },
] as const;

/** Old electronics-only categories from the first version; their products move to Tech Products. */
export const LEGACY_CATEGORY_SLUGS = ["smartphones", "laptops", "audio", "wearables", "cameras", "gaming", "tablets", "accessories"];

const ART: Record<string, string> = {
  tech: "phone", skincare: "skincare", household: "household", food: "food", fashion: "fashion",
  books: "books", handmade: "handmade", services: "service",
};
export const art = (cat: string, i: number, kind?: string) =>
  [0, 1, 2].map((k) => `/products/${kind ?? ART[cat]}-${((i + k * 3) % 8) + 1}.svg`);

export const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const SELLERS = [
  { key: "tech", name: "Hakim Abdullah", email: "seller@fsg.test", store: "Gadget Hub FSG", desc: "Pre-loved and new gadgets, chargers and accessories. COD at Block A or postage." },
  { key: "glow", name: "Aina Sofea", email: "glow@fsg.test", store: "Aina Glow Lab", desc: "Small-batch skincare and lip products made by a Health Sciences student." },
  { key: "kopi", name: "Faris Iskandar", email: "kopi@fsg.test", store: "Kopi Siswa", desc: "Iced coffee, cookies and homemade meals. Daily pickup at the cafeteria." },
  { key: "dorm", name: "Mei Ling Tan", email: "dorm@fsg.test", store: "Dorm Essentials", desc: "Everything for your hostel room, plus pre-loved textbooks." },
  { key: "threads", name: "Amir Hamzah", email: "threads@fsg.test", store: "Threads by Amir", desc: "Streetwear, custom tees and handmade gifts." },
  { key: "tutor", name: "Priya Nair", email: "tutor@fsg.test", store: "Tutor Corner", desc: "Peer tutoring and career help from senior students." },
  { key: "fixit", name: "Daniel Lim", email: "fixit@fsg.test", store: "FixIt Siswa", desc: "Phone and laptop repairs, photography and barber services on campus." },
] as const;

type P = {
  seller: (typeof SELLERS)[number]["key"]; cat: string; title: string; brand: string; price: number; compare?: number;
  stock: number; ship: number; pickup?: boolean; aff?: number; desc: string; specs?: Record<string, string>;
  variants?: [string, number | null, number][]; featured?: boolean; deal?: boolean; kind?: string;
};

export const PRODUCTS: P[] = [
  { seller: "tech", cat: "tech", title: "Anker 20W USB-C Fast Charger", brand: "Anker", price: 39, compare: 49, stock: 30, ship: 5, aff: 0.08, deal: true, featured: true,
    desc: "Original Anker charger, sealed box. Charges an iPhone to 50% in about 30 minutes.", specs: { Output: "20W PD", Warranty: "18 months" }, kind: "plug" },
  { seller: "tech", cat: "tech", title: "Pre-loved iPad 9th Gen 64GB", brand: "Apple", price: 950, stock: 1, ship: 10, aff: 0.03, featured: true,
    desc: "Used for one semester for notes. 92% battery health, no scratches, comes with case and charger.", specs: { Condition: "Like new", Battery: "92%" }, kind: "tablet" },
  { seller: "tech", cat: "tech", title: "Wireless Earbuds with ANC", brand: "Soundcore", price: 129, compare: 159, stock: 12, ship: 6, aff: 0.1, deal: true,
    desc: "Noise cancelling earbuds, perfect for studying in the library. 1 month seller warranty.", kind: "headphones",
    variants: [["Black", null, 7], ["White", null, 5]] },
  { seller: "tech", cat: "tech", title: "Scientific Calculator fx-570EX", brand: "Casio", price: 85, stock: 15, ship: 5, aff: 0.05,
    desc: "Exam-approved calculator for engineering and business students.", kind: "tablet" },
  { seller: "tech", cat: "tech", title: "Ergonomic Wireless Mouse", brand: "Logitech", price: 45, stock: 20, ship: 5, aff: 0.08, kind: "gamepad",
    desc: "Silent clicks, so you won't disturb your roommate. 18-month battery." },
  { seller: "fixit", cat: "tech", title: "Tempered Glass Screen Protector (Installed)", brand: "FixIt", price: 15, stock: 100, ship: 0, aff: 0.1, kind: "phone",
    desc: "Price includes free installation at Block C. Available for most iPhone, Samsung and Xiaomi models." },

  { seller: "glow", cat: "skincare", title: "Brightening Niacinamide Serum 30ml", brand: "Aina Glow Lab", price: 29, compare: 35, stock: 40, ship: 6, aff: 0.15, featured: true, deal: true,
    desc: "5% niacinamide with centella. Lightweight and suitable for oily and combination skin. KKM notified.", specs: { Size: "30ml", "Skin type": "Oily / combination" } },
  { seller: "glow", cat: "skincare", title: "Tinted Lip Balm Trio", brand: "Aina Glow Lab", price: 18, stock: 60, ship: 5, aff: 0.15,
    desc: "Three shades of moisturising tinted balm with shea butter.", variants: [["Rose", null, 20], ["Coral", null, 20], ["Berry", null, 20]] },
  { seller: "glow", cat: "skincare", title: "Gentle Foam Cleanser 100ml", brand: "Aina Glow Lab", price: 22, stock: 35, ship: 6, aff: 0.12,
    desc: "pH-balanced daily cleanser, fragrance-free." },
  { seller: "glow", cat: "skincare", title: "SPF50 Sunscreen Gel", brand: "Biore", price: 32, stock: 25, ship: 6, aff: 0.08,
    desc: "Original Biore UV Aqua Rich watery gel. No white cast, great under makeup." },

  { seller: "kopi", cat: "food", title: "Iced Spanish Latte (1L bottle)", brand: "Kopi Siswa", price: 15, stock: 30, ship: 0, aff: 0.1, featured: true,
    desc: "Our best seller. Freshly brewed every morning, keeps for 3 days in the fridge. Campus pickup only.", variants: [["Less sweet", null, 15], ["Normal", null, 15]] },
  { seller: "kopi", cat: "food", title: "Chewy Chocolate Chip Cookies (12 pcs)", brand: "Kopi Siswa", price: 18, compare: 22, stock: 25, ship: 7, aff: 0.1, deal: true,
    desc: "Baked to order with Belgian chocolate. Ships in an airtight tin." },
  { seller: "kopi", cat: "food", title: "Nasi Lemak Ayam Berempah", brand: "Kopi Siswa", price: 9, stock: 40, ship: 0, aff: 0.05,
    desc: "Lunch set with fried chicken, sambal, egg and peanuts. Order before 10am for 12pm pickup." },
  { seller: "kopi", cat: "food", title: "Homemade Sambal Garing (250g)", brand: "Mak Kopi", price: 16, stock: 30, ship: 7, aff: 0.12,
    desc: "Crispy anchovy sambal from Faris's mum. Lasts 2 months unopened." },

  { seller: "dorm", cat: "household", title: "Mini Rice Cooker 1.2L", brand: "Khind", price: 79, compare: 95, stock: 10, ship: 12, aff: 0.06, deal: true,
    desc: "Perfect size for hostel cooking. Includes steaming tray. (Check your hostel rules first!)", kind: "household" },
  { seller: "dorm", cat: "household", title: "Foldable Laundry Basket", brand: "Dorm Essentials", price: 19, stock: 25, ship: 8, aff: 0.1,
    desc: "Collapsible, with handles. Saves space under your bed." },
  { seller: "dorm", cat: "household", title: "LED Desk Lamp with USB Port", brand: "Xiaomi", price: 59, stock: 14, ship: 9, aff: 0.08,
    desc: "3 colour temperatures, eye-care. Charge your phone from the base." },
  { seller: "dorm", cat: "household", title: "Bedsheet Set Single (3 in 1)", brand: "Dorm Essentials", price: 45, stock: 20, ship: 10, aff: 0.1,
    desc: "Fitted sheet, pillowcase and bolster case. Fits standard hostel mattresses.", variants: [["Sage", null, 7], ["Grey", null, 7], ["Navy", null, 6]] },

  { seller: "threads", cat: "fashion", title: "FSG Varsity Oversized Tee", brand: "Threads by Amir", price: 39, stock: 50, ship: 7, aff: 0.15, featured: true,
    desc: "Heavyweight 240gsm cotton tee with a puff-print FSG design.", variants: [["S", null, 10], ["M", null, 15], ["L", null, 15], ["XL", null, 10]] },
  { seller: "threads", cat: "fashion", title: "Bawal Chiffon Tudung", brand: "Threads by Amir", price: 25, compare: 30, stock: 40, ship: 5, aff: 0.12, deal: true,
    desc: "Easy-iron chiffon, 45 inch.", variants: [["Dusty Pink", null, 15], ["Black", null, 15], ["Mocha", null, 10]] },
  { seller: "threads", cat: "fashion", title: "Pre-loved Denim Jacket", brand: "Levi's", price: 70, stock: 1, ship: 8, aff: 0.05,
    desc: "Size M, worn a few times. Original Levi's trucker jacket." },

  { seller: "dorm", cat: "books", title: "Principles of Accounting (Used Textbook)", brand: "Pearson", price: 35, stock: 3, ship: 8, aff: 0.05,
    desc: "Latest edition, some highlights. Required text for ACC101." },
  { seller: "dorm", cat: "books", title: "Pastel Highlighter Set (6 pcs)", brand: "Stabilo", price: 22, stock: 40, ship: 5, aff: 0.1,
    desc: "Make your notes aesthetic. Original Stabilo Swing Cool Pastel." },
  { seller: "tutor", cat: "books", title: "Calculus I Summary Notes (PDF + printed)", brand: "Tutor Corner", price: 12, stock: 99, ship: 0, aff: 0.2,
    desc: "40-page summary with worked past-year questions. Printed copy collected at the library." },

  { seller: "threads", cat: "handmade", title: "Crochet Flower Bouquet", brand: "Threads by Amir", price: 35, stock: 12, ship: 9, aff: 0.15, featured: true,
    desc: "Handmade crochet tulips that never wilt. Perfect for convocation.", variants: [["3 stems", 35, 6], ["6 stems", 60, 6]] },
  { seller: "threads", cat: "handmade", title: "Custom Name Keychain", brand: "Threads by Amir", price: 10, stock: 50, ship: 4, aff: 0.15,
    desc: "Resin keychain with your name or initials. Tell us the text after ordering." },
];

export const SERVICES = [
  { seller: "tutor", title: "Calculus & Statistics Tutoring (1 hour)", price: 25, duration: 60, location: "Library Level 2, Discussion Room 4", aff: 0.1,
    desc: "One-to-one help from a Dean's List senior. Bring your tutorial questions.", hours: [[1, 14, 18], [2, 14, 18], [3, 14, 18], [4, 14, 18]] },
  { seller: "tutor", title: "Resume & LinkedIn Review", price: 20, duration: 30, location: "Online (Google Meet)", aff: 0.1,
    desc: "Get your resume ready for internship applications. Includes a written checklist.", hours: [[1, 20, 22], [3, 20, 22], [6, 10, 13]] },
  { seller: "fixit", title: "Phone Screen Replacement", price: 40, duration: 60, location: "Block C, Room C-2-11", aff: 0.05,
    desc: "Labour charge. Part cost is quoted after checking your model. Most repairs done the same day.", hours: [[1, 10, 17], [2, 10, 17], [3, 10, 17], [4, 10, 17], [5, 10, 12]] },
  { seller: "fixit", title: "Graduation Photoshoot (1 hour)", price: 80, duration: 60, location: "Around campus", aff: 0.1, featured: true,
    desc: "20 edited photos in 3 days. Group shoots welcome (up to 4 people).", hours: [[6, 8, 18], [0, 8, 18]] },
  { seller: "fixit", title: "Student Haircut", price: 12, duration: 30, location: "Hostel B common room", aff: 0.05,
    desc: "Fades, trims and basic styling by a trained student barber.", hours: [[0, 20, 23], [2, 20, 23], [4, 20, 23], [5, 15, 18]] },
];

export const RIDERS = [
  { name: "Hafiz Ismail", email: "rider1@fsg.test", phone: "+60 12-345 6701", area: "Main campus and Taman Sri Muda", vehicle: "Motorcycle (Yamaha Y15)", rates: "RM3 within campus, RM5 nearby", about: "Final-year engineering student. Fast food and parcel runs, 8am to 11pm." },
  { name: "Nurul Huda", email: "rider2@fsg.test", phone: "+60 13-222 8802", area: "Hostels and nearby malls", vehicle: "Motorcycle", rates: "RM4 flat within 3km", about: "Female rider, happy to help other female students. Weekends all day." },
  { name: "Arjun Kumar", email: "rider3@fsg.test", phone: "+60 16-777 1203", area: "Campus to LRT station", vehicle: "Car (Perodua Myvi, 4 seats)", rates: "RM6 per trip, share with friends", about: "Rides to the LRT and grocery runs. Book early for 8am classes." },
  { name: "Siti Aminah", email: "rider4@fsg.test", phone: "+60 11-555 9904", area: "Within campus only", vehicle: "Bicycle", rates: "RM2 per delivery", about: "Eco-friendly deliveries of food and documents between faculties." },
];

export const FACULTIES = [
  { name: "Faculty of Business & Management", shortName: "FBM", location: "Block A, Level 3", phone: "+60 3-1234 5601", email: "fbm@fsg.edu.my", officeHours: "Mon–Fri, 8:30am–5:00pm",
    programmes: ["Diploma in Business Studies", "BBA (Hons) Marketing", "BBA (Hons) Finance", "BBA (Hons) Entrepreneurship"],
    description: "Builds future entrepreneurs and managers through practical projects, industry talks and the campus marketplace incubator." },
  { name: "Faculty of Computing & IT", shortName: "FCIT", location: "Block C, Level 2", phone: "+60 3-1234 5602", email: "fcit@fsg.edu.my", officeHours: "Mon–Fri, 8:30am–5:00pm",
    programmes: ["Diploma in Computer Science", "BSc (Hons) Software Engineering", "BSc (Hons) Data Science", "BSc (Hons) Cybersecurity"],
    description: "Hands-on computing degrees with labs for AI, cybersecurity and mobile app development." },
  { name: "Faculty of Engineering", shortName: "FOE", location: "Engineering Complex, Block E", phone: "+60 3-1234 5603", email: "foe@fsg.edu.my", officeHours: "Mon–Fri, 8:30am–5:00pm",
    programmes: ["BEng (Hons) Mechanical", "BEng (Hons) Electrical & Electronic", "BEng (Hons) Civil"],
    description: "Accredited engineering programmes with workshops, maker space and final-year industry projects." },
  { name: "Faculty of Health Sciences", shortName: "FHS", location: "Block H, Ground Floor", phone: "+60 3-1234 5604", email: "fhs@fsg.edu.my", officeHours: "Mon–Fri, 8:00am–5:00pm",
    programmes: ["Diploma in Nursing", "BSc (Hons) Biomedical Science", "BSc (Hons) Nutrition"],
    description: "Clinical and lab-based programmes preparing students for careers in healthcare and wellness." },
  { name: "Faculty of Education & Social Sciences", shortName: "FESS", location: "Block B, Level 4", phone: "+60 3-1234 5605", email: "fess@fsg.edu.my", officeHours: "Mon–Fri, 8:30am–5:00pm",
    programmes: ["BEd (Hons) TESL", "BA (Hons) Psychology", "BA (Hons) Mass Communication"],
    description: "Teaching, psychology and communication programmes with strong community engagement." },
  { name: "Faculty of Art & Design", shortName: "FAD", location: "Creative Hub, Block D", phone: "+60 3-1234 5606", email: "fad@fsg.edu.my", officeHours: "Mon–Fri, 9:00am–5:30pm",
    programmes: ["Diploma in Graphic Design", "BA (Hons) Fashion Design", "BA (Hons) Animation"],
    description: "Studios for design, fashion and animation. Student work is showcased at the yearly FSG Creative Fest." },
];

export const AFFILIATES = [
  { name: "Jason Lim", email: "siswa1@fsg.test", code: "JASON10", phone: "+60 12-888 1001" },
  { name: "Farah Zainal", email: "siswa2@fsg.test", code: "FARAHFSG", phone: "+60 19-888 2002" },
];

export const VOUCHERS = [
  { code: "WELCOME5", description: "RM5 off your first order above RM30", type: "CASH", kind: "FIXED", value: 500, minSpend: 3000, perUserLimit: 1, usageLimit: 500 },
  { code: "SISWA10", description: "10% off, up to RM15", type: "CASH", kind: "PERCENT", value: 10, maxDiscount: 1500, minSpend: 2000, perUserLimit: 3 },
  { code: "FREEPOS", description: "Free postage, minimum spend RM25", type: "SHIPPING", kind: "PERCENT", value: 100, minSpend: 2500, perUserLimit: 2, usageLimit: 300 },
] as const;

export const POSTS: { kind: PostKind; author: string; faculty?: string; title: string; body: string; price?: number; contact?: string; pinned?: boolean }[] = [
  { kind: "NOTICE", author: "admin", title: "Welcome to the FSG student marketplace!", pinned: true,
    body: "Buy, sell and offer services to fellow students. Use voucher WELCOME5 for RM5 off your first order. Always meet in public campus areas for COD." },
  { kind: "NOTICE", author: "admin", faculty: "FCIT", title: "FCIT Hackathon 2027 registration open",
    body: "Teams of 3–4. Theme: campus life apps. Register at the FCIT office before 15 January. Prizes worth RM5,000." },
  { kind: "NOTICE", author: "admin", faculty: "FBM", title: "Entrepreneurship Week: free booth for student sellers",
    body: "FBM is giving 20 free booths to student businesses during Entrepreneurship Week. Apply at Block A, Level 3 office." },
  { kind: "AD", author: "kopi@fsg.test", title: "Kopi Siswa now delivers to Hostel B!", price: 1500, contact: "WhatsApp 012-345 6702",
    body: "Order our iced Spanish latte before 9pm and a SiswaRunner will bring it to your room. Use code JASON10 for affiliate support 💛" },
  { kind: "AD", author: "dorm@fsg.test", faculty: "FBM", title: "Selling: ACC101 + MGT201 textbooks (bundle)", price: 6000, contact: "DM on the marketplace or 016-222 3303",
    body: "Both in good condition with some notes. Bundle price RM60, or RM35 each." },
  { kind: "DISCUSSION", author: "siswa1@fsg.test", faculty: "FCIT", title: "Any tips for the Data Structures final?",
    body: "Which chapters came out most in past years? Thinking of forming a study group at the library on Thursday night." },
  { kind: "EVENT", author: "threads@fsg.test", faculty: "FAD", title: "Pop-up thrift market this Saturday",
    body: "10am–4pm at the Creative Hub foyer. 15 student sellers, preloved clothes from RM5. See you there!" },
  { kind: "LOST_FOUND", author: "customer@fsg.test", title: "Found: blue water bottle at Lecture Hall 3",
    body: "Found after the 10am class on Monday. It has a sticker that says 'Hydrate'. Collect from me at the student lounge." },
];

/** Creates any demo users, stores, listings, services, riders, affiliates, vouchers, faculties and posts that are missing. Idempotent. */
export async function installStudentDemo(prisma: PrismaClient, passwordHash: string) {
  const categories = new Map<string, string>();
  for (const c of CATEGORIES) {
    const row = await prisma.category.upsert({ where: { slug: c.slug }, update: { name: c.name, icon: c.icon, description: c.description }, create: { ...c } });
    categories.set(c.slug, row.id);
  }

  const sellerIds = new Map<string, string>();
  for (const s of SELLERS) {
    const user = await prisma.user.upsert({ where: { email: s.email }, update: {}, create: { name: s.name, email: s.email, passwordHash, role: "SELLER" } });
    const existing = await prisma.seller.findUnique({ where: { userId: user.id } });
    const seller = existing ?? (await prisma.seller.create({
      data: { userId: user.id, storeName: s.store, slug: slug(s.store), description: s.desc, status: "APPROVED", phone: "+60 12-345 6700" },
    }));
    sellerIds.set(s.key, seller.id);
  }

  let i = 0;
  for (const p of PRODUCTS) {
    i++;
    const s = slug(p.title);
    if (await prisma.product.findUnique({ where: { slug: s } })) continue;
    await prisma.product.create({
      data: {
        title: p.title, slug: s, brand: p.brand, description: p.desc, categoryId: categories.get(p.cat)!, sellerId: sellerIds.get(p.seller)!,
        price: p.price * 100, compareAtPrice: p.compare ? p.compare * 100 : null, images: art(p.cat, i, p.kind), specs: p.specs ?? {},
        stock: p.variants ? p.variants.reduce((n, v) => n + v[2], 0) : p.stock, status: "ACTIVE", featured: Boolean(p.featured),
        shippingFee: p.ship * 100, pickupAvailable: p.pickup ?? true, affiliateRate: p.aff ?? 0,
        dealEndsAt: p.deal ? new Date(Date.now() + (2 + (i % 5) * 0.4) * 864e5) : null,
        variants: p.variants ? { create: p.variants.map(([name, price, stock]) => ({ name, price: price ? price * 100 : null, stock })) } : undefined,
      },
    });
  }

  for (const [j, sv] of SERVICES.entries()) {
    const s = slug(sv.title);
    if (await prisma.product.findUnique({ where: { slug: s } })) continue;
    await prisma.product.create({
      data: {
        type: "SERVICE", title: sv.title, slug: s, brand: SELLERS.find((x) => x.key === sv.seller)!.store, description: sv.desc,
        categoryId: categories.get("services")!, sellerId: sellerIds.get(sv.seller)!, price: sv.price * 100, images: art("services", j),
        stock: 0, shippingFee: 0, status: "ACTIVE", durationMins: sv.duration, location: sv.location, affiliateRate: sv.aff,
        featured: Boolean((sv as { featured?: boolean }).featured),
        availability: { create: sv.hours.map(([weekday, from, to]) => ({ weekday, startMin: from * 60, endMin: to * 60 })) },
      },
    });
  }

  for (const r of RIDERS) {
    const user = await prisma.user.upsert({ where: { email: r.email }, update: {}, create: { name: r.name, email: r.email, passwordHash } });
    await prisma.rider.upsert({
      where: { userId: user.id }, update: {},
      create: { userId: user.id, name: r.name, phone: r.phone, whatsapp: r.phone, area: r.area, vehicle: r.vehicle, rates: r.rates, about: r.about, status: "APPROVED" },
    });
  }

  for (const a of AFFILIATES) {
    const user = await prisma.user.upsert({ where: { email: a.email }, update: {}, create: { name: a.name, email: a.email, passwordHash } });
    if (!(await prisma.affiliate.findUnique({ where: { code: a.code } }))) {
      await prisma.affiliate.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id, code: a.code, phone: a.phone } });
    }
  }

  for (const v of VOUCHERS) {
    await prisma.voucher.upsert({ where: { code: v.code }, update: {}, create: { ...v, expiresAt: new Date(Date.now() + 120 * 864e5) } });
  }

  const facultyIds = new Map<string, string>();
  for (const f of FACULTIES) {
    const row = await prisma.faculty.upsert({ where: { slug: slug(f.shortName) }, update: {}, create: { ...f, slug: slug(f.shortName) } });
    facultyIds.set(f.shortName, row.id);
  }

  if ((await prisma.post.count()) === 0) {
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" } });
    for (const [k, post] of POSTS.entries()) {
      const author = post.author === "admin" ? admin : await prisma.user.findUnique({ where: { email: post.author } });
      if (!author) continue;
      await prisma.post.create({
        data: {
          kind: post.kind, authorId: author.id, title: post.title, body: post.body, price: post.price, contact: post.contact,
          pinned: Boolean(post.pinned), facultyId: post.faculty ? facultyIds.get(post.faculty) : null,
          createdAt: new Date(Date.now() - (POSTS.length - k) * 5 * 36e5),
        },
      });
    }
  }

  return { categories, sellerIds };
}
