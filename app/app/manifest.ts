import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shikhya for ASHA",
    short_name: "Shikhya",
    description:
      "Odia training and home-visit support for ASHA workers. ଆଶା କର୍ମୀଙ୍କ ପାଇଁ ଓଡ଼ିଆରେ ତାଲିମ ଓ ଗୃହ ପରିଦର୍ଶନ ସହାୟତା। A training aid, not a diagnosis tool.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "or",
    dir: "ltr",
    background_color: "#FAF6EE",
    theme_color: "#0f6b5f",
    categories: ["education", "health", "medical"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/brand/logo-mark.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
