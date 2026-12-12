# FSG LOKA

_Dari Warga FSG, Untuk Semua._ (Formerly FSG TechBazaar.)

The FSG student marketplace: students buy and sell innovative products (tech, skincare, household, food and more), book student services by appointment, find SiswaRunner riders, earn as Siswapreneurs with their own referral code, and talk on the student board. It has a separate seller dashboard, an admin panel, and Stripe payments with automatic seller payouts through Stripe Connect.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · PostgreSQL + Prisma · NextAuth · Billplz (FPX) · Recharts · Zod

## Features

### Accounts: public and UiTM
- Anyone can create a free account with any email. Every account must open the verification link sent to its email before it can sign in.
- Public accounts can shop, book Services and view and contact SiswaRunner riders.
- UiTM students and staff choose Student or Staff, enter their student (matric) or staff number, and use their university email (`@student.uitm.edu.my` or `@uitm.edu.my`). Only they get the Student board, Siswapreneur (affiliate) and SiswaRunner rider sign-up. Emails in `ADMIN_EMAILS` are exempt.
- Visitors who are not signed in can browse and buy products and read faculty info, but see none of the campus features.

### Student marketplace
- **Categories:** Tech Products, Skincare & Beauty, Household, Food & Drinks, Fashion, Books & Stationery, Handmade & Crafts, and Services
- **Sellers post their own listings**, which wait for admin approval before they appear. Editing the title, description, photos or category of a live listing sends it back for review; price, stock and postage edits stay live.
- **Postage per product:** each seller sets the postage for each item. A cart is charged once per seller (the highest postage among that seller's items). Items can also allow **free campus pickup**.
- **Photo upload** from the phone (Vercel Blob), or paste image links
- **Services with appointments** (`/services`): providers set session length, location and weekly hours; students pick a free slot and request a booking; providers confirm, decline or complete it. Services are paid at the appointment.
- **SiswaRunner** (`/siswarunner`): directory of admin-approved student riders with photo, area, vehicle, rates, availability, and WhatsApp/call buttons (contact details only for signed-in students)
- **Siswapreneur** (`/siswapreneur`): students get a unique code, share product links (`/r/CODE?to=/products/...`) or let friends type the code at checkout, and earn the commission % each seller sets. The commission comes out of the seller's share; admins record bank payouts.
- **Vouchers** (admin): cash or postage vouchers, fixed RM or %, cap, minimum spend, start/end dates, total and per-student limits. Vouchers are funded by the platform.
- **Student board** (`/board`): ads, discussions, events, lost & found, with replies; official notices are admin-only and pinned
- **Faculty info** (`/faculties`): programmes, office hours, contacts, notices and posts per faculty, managed by the admin

### Storefront
- Landing page with hero, category grid, flash deals with a live countdown, trending products, new arrivals, top stores, trust badges and a newsletter signup
- Catalog with search, category/brand/price/rating/in-stock/on-sale filters, sorting and pagination (works without JavaScript)
- Product page with image gallery, variants (storage, colour), stock levels, specs table, reviews with rating breakdown and "verified purchase" tags, seller card and related products
- Slide-out cart and cart page with free-shipping progress, wishlist, guest or account checkout
- Order history for signed-in customers, and public order tracking by order number and email
- SEO: per-page metadata, Open Graph, Product JSON-LD, `sitemap.xml` and `robots.txt`

### Payments (Billplz)
- Buyers pay on Billplz's hosted page: FPX online banking, cards and e-wallets. Prices are recalculated on the server; client prices are never trusted.
- The cart collects the buyer's name, phone, email (guests) and postage address, which sellers see on their orders.
- Billplz calls `/api/webhooks/billplz` and redirects the buyer to `/checkout/billplz`. Both check the **X Signature** (HMAC-SHA256), then re-read the bill from the Billplz API and check the amount before marking the order paid. Marking paid is idempotent, so retries never double-decrement stock.
- **Seller payouts:** Billplz has no automatic split, so each seller adds their bank account under **Earnings & payouts**. After each paid order the admin transfers the seller's share and clicks **Mark paid** in **Admin → Payouts**.
- Stripe is still in the code (`src/lib/payments/`). Set `PAYMENT_GATEWAY=stripe` to switch back.

### Seller dashboard (`/seller`)
- Seller application → admin approval flow
- Overview: 30-day earnings chart, orders per day, top products, low-stock alerts, period-over-period change
- Product management: create/edit with multiple images, variants with their own price and stock, specs, draft or submit for review
- Orders: "to ship / shipped / delivered" queues, courier and tracking number entry
- Earnings & payouts: Stripe Connect onboarding button, paid/pending/failed totals, payout history
- Store profile settings

### Admin panel (`/admin`)
- Platform revenue (commission) and GMV charts, top sellers
- Approve, reject or suspend sellers
- Moderate products (approve, reject, feature on the homepage)
- All orders with commission per order
- Payouts: retry through Stripe or mark as paid manually
- Listing approvals, vouchers, Siswapreneur payouts, SiswaRunner approvals, board moderation (pin, remove, restore) and faculty pages
- Platform commission rate

### Security
- Rate limits (stored in Postgres, so they work on serverless) on sign-in, sign-up, verification emails, checkout, uploads, order tracking, board posts, bookings and Siswapreneur clicks
- Security headers on every page: Content-Security-Policy, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy
- New and changed listings go to admin review, and listings mentioning vapes, alcohol, weapons, drugs, fake goods, exam/assignment cheating, gambling or money scams are flagged for the admin
- Uploaded files are checked to be real JPG/PNG/WebP images; sessions expire after 7 days; passwords need letters and numbers
- Role-based access (customer, seller, admin) enforced in middleware **and** on every server page and action
- Sellers can only see and change their own products and orders
- Zod validation on every API route and server action
- Passwords hashed with bcrypt; JWT sessions via NextAuth

## Getting started

### 1. Prerequisites
- Node.js 20+
- PostgreSQL 14+ (local, or a free hosted database from [Neon](https://neon.tech), Supabase or Vercel Postgres)
- A free [Stripe](https://dashboard.stripe.com/register) account (test mode)

### 2. Install
```bash
npm install
cp .env.example .env
```
Fill in `.env`:

| Variable | Where to get it |
| --- | --- |
| `DATABASE_URL` | Your Postgres connection string |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` |
| `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` locally, your domain in production |
| `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe Dashboard → Developers → API keys (test mode) |
| `STRIPE_WEBHOOK_SECRET` | From `stripe listen` (local) or the webhook endpoint you create (production) |
| `NEXT_PUBLIC_CURRENCY` | `myr` by default |

### 3. Database and demo data
```bash
npm run db:push    # create tables
npm run db:seed    # student stores, products, services, riders, faculties, board posts, orders (resets data)
```

Demo logins (password `password123`):

| Role | Email |
| --- | --- |
| Customer | `customer@fsg.test` |
| Seller (tech store) | `seller@fsg.test` |
| Seller (skincare) | `glow@fsg.test` |
| Service provider (tutor) | `tutor@fsg.test` |
| Siswapreneur | `siswa1@fsg.test` (code `JASON10`) |
| SiswaRunner rider | `rider1@fsg.test` |
| Admin | `admin@fsg.test` |
| Seller awaiting approval | `newseller@fsg.test` |

### 4. Run
```bash
npm run dev
```
In a second terminal, forward Stripe webhooks with the [Stripe CLI](https://docs.stripe.com/stripe-cli):
```bash
npm run stripe:listen   # copy the whsec_... it prints into STRIPE_WEBHOOK_SECRET
```
Pay with the test card `4242 4242 4242 4242`, any future expiry and any CVC.

> Without the CLI, the order confirmation page also verifies the payment with Stripe directly, so local testing still works. The webhook remains the source of truth in production.

### 5. Enable Stripe Connect (seller payouts)
1. In the Stripe Dashboard, open **Connect** and finish the platform setup (choose "Express" accounts).
2. Sign in as a seller, open **Earnings & payouts**, and click **Connect with Stripe**. Complete test onboarding using Stripe's test data.
3. New orders now transfer each seller's share automatically. Transfers use `source_transaction`, so they work even before the charge settles.

## Deploying to Vercel
1. Push this repo to GitHub and import it in Vercel.
2. Add a Postgres database (Neon via Vercel → Storage) and set `NEXTAUTH_SECRET` and `ADMIN_EMAILS` (your email) in Vercel → Settings → Environment Variables. The first deploy creates the tables and loads the demo catalogue automatically.
3. **Verification emails (needed for sign-ups):** the site sends the email verification link by SMTP. The easiest option is a Gmail account: turn on 2-Step Verification, create an **App password** (Google Account → Security → App passwords), then add these Vercel environment variables and redeploy: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=<the gmail address>`, `SMTP_PASS=<the 16-letter app password>`, and optionally `MAIL_FROM="FSG LOKA <the gmail address>"`. Until this is set, new members wait in Admin → Members for you to verify them.
4. Optional, for photo upload: in Vercel → Storage, create a **Blob** store and connect it to the project. This adds `BLOB_READ_WRITE_TOKEN`; redeploy. Without it, sellers paste image links instead.
5. Sign up on the live site with the email in `ADMIN_EMAILS`; that account becomes the admin. The seeded demo accounts can't sign in on a live site unless you set `NEXT_PUBLIC_SHOW_DEMO_LOGINS=true`.
6. **Billplz (payments):** see "Setting up Billplz" below.

Each deploy runs `prisma db push`, then `prisma/seed.ts --if-empty` and `prisma/sync.ts`. The sync step is safe to repeat: it moves products from the old electronics categories into Tech Products and adds the student categories and demo content (stores, services, riders, faculties, vouchers, posts) if they are missing. Set `SKIP_DEMO_CONTENT=true` to add only the categories.

## Email notifications
Uses the same SMTP settings as the verification emails. Emails go into an outbox table and are sent right after each request, so a slow mail server never slows the site, and failures are retried.

- **Always sent (about the person's own activity):** order receipt to the buyer and "new order" to each seller; shipped (with tracking) and delivered; one "payment pending" reminder for orders left unpaid for over an hour; booking requests, confirmations, declines and cancellations; listing approved or rejected; store approved, rejected or suspended; seller payout sent.
- **Marketing (can be turned off):** announcements from **Admin → Announcements & email**, and a weekly new-products email every Monday at 9 AM. Each has an unsubscribe link and one-click unsubscribe headers. People manage both under **Email settings** in their account menu (PDPA).
- **Daily job:** `vercel.json` runs `/api/cron/daily` at 9 AM Malaysia time. It sends payment reminders, the Monday email, and anything still waiting in the outbox. Add a `CRON_SECRET` environment variable in Vercel (any long random text) so only Vercel can run it.
- Gmail allows about 500 emails a day. For bigger lists, use an email service's SMTP (for example Brevo or Amazon SES) in the same `SMTP_*` settings.

## Setting up Billplz
1. Create an account at [billplz.com](https://www.billplz.com) (live money) or [billplz-sandbox.com](https://www.billplz-sandbox.com) (test money, try this first).
2. **Collection ID:** Billing → Collections → Create a collection (e.g. "FSG LOKA orders"). Open it and copy its ID from the address bar or details.
3. **API Secret Key:** Settings → Keys & Integration → copy the API Secret Key.
4. **X Signature Key:** on the same page, tick **Enable X Signature Payment Completion**, save, and copy the X Signature Key.
5. In Vercel → Settings → Environment Variables add `BILLPLZ_API_KEY`, `BILLPLZ_COLLECTION_ID`, `BILLPLZ_X_SIGNATURE_KEY`, and `BILLPLZ_SANDBOX=true` while testing (delete it, and swap in the live keys, when you go live). Redeploy.
6. Nothing else to register: each bill tells Billplz its own callback and redirect address.

Until all three keys are set, checkout says online payment isn't switched on yet.

## Project structure
```
prisma/            schema.prisma, seed.ts
public/products/   illustrated demo product images (scripts/generate-product-art.mjs)
src/app/(shop)/    storefront: home, products, cart, checkout, track, account, auth
src/app/seller/    (onboarding) register/pending · (dashboard) overview, products, orders, payouts, settings
src/app/admin/     overview, sellers, products, orders, payouts, settings
src/app/api/       auth, register, checkout, webhooks/billplz, webhooks/stripe, seller/connect, wishlist, newsletter
src/app/actions/   server actions (seller, admin, reviews)
src/lib/           prisma, auth, orders (pricing, commission, payouts), payments/, validators
src/components/    UI components
```

## Scripts
| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Generate Prisma client and build for production |
| `npm run typecheck` | TypeScript check |
| `npm run db:push` / `db:migrate` | Sync schema / create a migration |
| `npm run db:seed` | Reset and load demo data |
| `npm run db:studio` | Browse the database |
| `npm run stripe:listen` | Forward Stripe webhooks to localhost |

## Next steps
- Image uploads (Vercel Blob, Cloudinary or S3) instead of image URLs
- Transactional emails (order confirmation, shipping updates) with Resend or Postmark
- Google/Apple sign-in through additional NextAuth providers
- Returns and refunds workflow from the seller dashboard
