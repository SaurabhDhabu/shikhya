import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://shikhya.vercel.app";
  return ["", "/ask", "/practice", "/proof", "/visit"].map((p) => ({ url: `${base}${p}`, changeFrequency: "daily", priority: p ? 0.8 : 1 }));
}
