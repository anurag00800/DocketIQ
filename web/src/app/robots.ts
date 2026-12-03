// robots.ts — serves /robots.txt: tells Google (and other search engines) it may read the whole
// public site, and where the sitemap is. The /app demo pages are allowed too (they're the product).
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://docket-iq-psi.vercel.app/sitemap.xml",
    host: "https://docket-iq-psi.vercel.app",
  };
}
