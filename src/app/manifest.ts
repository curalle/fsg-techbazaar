import type { MetadataRoute } from "next";

// Web app manifest: lets phones "install" the store and is what the Android app is built from.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "FSG TechBazaar",
    short_name: "TechBazaar",
    description: "Genuine electronics from trusted sellers across Malaysia.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#1d53f1",
    categories: ["shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
