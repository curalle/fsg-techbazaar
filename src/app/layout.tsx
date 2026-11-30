import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

const url = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "FSG TechBazaar | Genuine electronics from trusted sellers", template: "%s | FSG TechBazaar" },
  description:
    "Shop smartphones, laptops, audio, wearables and gaming gear from verified sellers. Secure Stripe checkout, buyer protection and fast delivery across Malaysia.",
  keywords: ["electronics", "marketplace", "smartphones", "laptops", "Malaysia", "online shopping"],
  openGraph: { type: "website", siteName: "FSG TechBazaar", url },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#1d53f1", width: "device-width", initialScale: 1 };

// Every page reads live data (stock, prices, sessions).
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
