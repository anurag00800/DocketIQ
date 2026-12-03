// sitemap.ts — serves /sitemap.xml: the list of public pages we want Google to show.
// Litigant case pages (/case/...) are left out on purpose: they're personal lookups.
import type { MetadataRoute } from "next";

const SITE = "https://docket-iq-psi.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/about`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/app/list`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
