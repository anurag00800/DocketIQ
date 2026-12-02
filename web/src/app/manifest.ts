// manifest.ts — lets phones and laptops "install" DocketIQ like an app (and open it offline).
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DocketIQ · Legal-aid triage & dynamic cause lists",
    short_name: "DocketIQ",
    description: "Legal-aid case triage and clash-free cause lists for Odisha's district courts. The judge always decides.",
    start_url: "/app/list",
    display: "standalone",
    background_color: "#F4F6FA",
    theme_color: "#0F1B33",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
