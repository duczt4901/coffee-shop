import type { Metadata } from "next";
import { database } from "@/lib/database";
import { defaultShareImage, pageSeo } from "@/data/page-content";

export function createMetadata({
  title = database.site.title,
  description = database.site.description,
  path = "/",
  image,
}: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
} = {}): Metadata {
  const canonical = new URL(path, database.site.url).toString();
  const seo = pageSeo[path];
  title = seo?.title || title;
  description = seo?.description || description;
  const shareImage = image || seo?.image || defaultShareImage;
  const images = shareImage ? [new URL(shareImage, database.site.url).toString()] : undefined;

  return {
    title,
    description,
    keywords: database.site.keywords,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    alternates: {
      canonical,
    },
    openGraph: {
      type: "website",
      locale: database.site.locale,
      url: canonical,
      siteName: database.site.name,
      title: seo?.ogTitle || title,
      description: seo?.ogDescription || description,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: seo?.twitterTitle || title,
      description: seo?.twitterDescription || description,
      images,
    },
  };
}
