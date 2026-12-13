import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shikhya (ଶିକ୍ଷା) — ASHA Field & Training Aid",
    short_name: "Shikhya",
    description:
      "Offline-ready Odia home-visit checklist, adaptive practice quiz, and doubt desk for ASHA workers in Odisha.",
    start_url: "/visit",
    display: "standalone",
    background_color: "#f7f5f0",
    theme_color: "#0f6b5f",
    lang: "or",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
