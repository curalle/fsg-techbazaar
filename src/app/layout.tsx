import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { BASE_URL } from "@/lib/url";
import { BRAND, TAGLINE } from "@/lib/brand";
import { RegisterServiceWorker } from "@/components/register-sw";

const url = BASE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: `${BRAND} | ${TAGLINE}`, template: `%s | ${BRAND}` },
  description:
    `${BRAND}: ${TAGLINE}. The FSG community marketplace for products and services by students and staff. Secure FPX payments, campus pickup or postage across Malaysia.`,
  keywords: ["FSG LOKA", "FSG", "UiTM", "student marketplace", "campus services", "Malaysia"],
  openGraph: { type: "website", siteName: BRAND, url },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  applicationName: BRAND,
  appleWebApp: { capable: true, title: BRAND, statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#1d53f1", width: "device-width", initialScale: 1 };

// Every page reads live data (stock, prices, sessions).
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <Providers>{children}</Providers>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
