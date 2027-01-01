import type { MetadataRoute } from "next";
import { siteSeo } from "@/data/seo";
import { database } from "@/lib/database";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const preview = process.env.NEXT_PUBLIC_LAVUON_PREVIEW === "true" || process.env.LAVUON_RELEASE_TARGET === "preview";
  return {
    sitemap: siteSeo.sitemap !== false && !preview
      ? new URL("/sitemap.xml", database.site.url).href : undefined,
    rules: {
      userAgent: "*",
      // Crawlers must be able to read the global noindex meta/header.
      allow: "/",
      disallow: ["/api/", "/_next/data/"],
    },
  };
}
