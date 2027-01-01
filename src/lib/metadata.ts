import type { Metadata } from "next";
import { database } from "@/lib/database";
import { defaultShareImage, getSeo, siteSeo } from "@/data/seo";
import { aboutImages, contactImages, faqImages, homeImages, pageImageAlt, productsImages, storyImages, wholesaleImages } from "@/data/page-images";
import type { PageSeo } from "./seo-data";

const pagePhotos: Record<string, string> = {
  "/": homeImages.home_image_coffee_cherry_harvest,
  "/ve-chung-toi/": aboutImages.about_image_ripe_coffee_cherries,
  "/cau-chuyen/": storyImages.story_image_lam_dong_coffee_farm,
  "/san-pham/": productsImages.products_image_coffee_drinks_assortment,
  "/cung-cap/": wholesaleImages.wholesale_image_hero,
  "/faq/": faqImages.faq_image_intro || homeImages.home_image_journey_drinks,
  "/lien-he/": contactImages.contact_image_intro || homeImages.home_image_lam_dong_coffee_farm_panorama,
};

// Only describe the known WordPress assets. A replacement without alt text
// should never inherit a description of the previous photograph.
const shareAltByMediaId: Record<string, string> = {
  "440": "Giỏ quả cà phê chín đỏ trong vườn",
  "442": "Các tách cà phê đen và cà phê sữa trên bàn gỗ",
  "443": "Các lô cà phê phơi thành từng luống trên sân",
  "444": "Cà phê sau thu hoạch trong chiếc nia tre",
  "447": "Quả và nhân cà phê sau các công đoạn sơ chế",
  "449": "Tưới nước trên những luống cà phê ở Lâm Đồng",
  "450": "Toàn cảnh vườn cà phê trên đồi ở Lâm Đồng",
  "451": "Chùm quả cà phê chín đỏ trên cành",
};

export function mediaAlt(src: string, fallback = "") {
  return pageImageAlt[src] || shareAltByMediaId[src.match(/^\/images\/pages\/wp-(\d+)-/)?.[1] ?? ""] || fallback;
}

export function createMetadata({
  title = database.site.title,
  description = database.site.description,
  path = "/",
  image,
  imageAlt,
  page,
}: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  imageAlt?: string;
  page?: PageSeo;
} = {}): Metadata {
  const seo = page ?? getSeo(path);
  const base = new URL(database.site.url);
  const preferred = seo?.canonical && URL.parse(seo.canonical);
  const canonical = preferred && preferred.origin === base.origin ? preferred.href : new URL(path, base).href;
  title = seo?.title || title;
  description = seo?.description || description;
  const shareImage = seo?.image || image || defaultShareImage || pagePhotos[path] || homeImages.home_image_coffee_cherry_sorting_hero_poster;
  const altFor = (src: string) => mediaAlt(src, src === image ? imageAlt : undefined);
  const shareAlt = shareImage && (altFor(shareImage) || title);
  const images = seo?.image || !seo?.ogImages?.length
    ? (shareImage ? [shareAlt
        ? { url: new URL(shareImage, base).href, alt: shareAlt }
        : new URL(shareImage, base).href] : undefined)
    : seo.ogImages.map(ogImage => ({
        ...ogImage, url: new URL(ogImage.url, base).href,
        alt: ogImage.alt || altFor(ogImage.url) || title,
      }));
  const locale = seo?.ogLocale?.split(/[_-]/)[0] === database.site.language ? seo.ogLocale : database.site.locale;
  const limits = seo?.robots;
  const preview = limits?.["max-image-preview"]?.split(":").at(-1);
  const snippet = limits?.["max-snippet"]?.split(":").at(-1);
  const video = limits?.["max-video-preview"]?.split(":").at(-1);
  const twitterExtras = Object.fromEntries((seo?.twitterFields ?? []).slice(0, 2).flatMap(([label, data], i) => [[`twitter:label${i + 1}`, label], [`twitter:data${i + 1}`, data]]));

  return {
    title,
    description,
    keywords: database.site.keywords,
    ...(seo?.author ? { authors: [{ name: seo.author }] } : {}),
    robots: {
      index: false, follow: false, googleBot: { index: false, follow: false },
      ...(preview === "none" || preview === "standard" || preview === "large" ? { "max-image-preview": preview } : {}),
      ...(snippet && /^-?\d+$/.test(snippet) ? { "max-snippet": Number(snippet) } : {}),
      ...(video && /^-?\d+$/.test(video) ? { "max-video-preview": Number(video) } : {}),
      ...(limits?.nosnippet ? { nosnippet: true } : {}),
      ...(limits?.noarchive ? { noarchive: true } : {}),
      ...(limits?.noimageindex ? { noimageindex: true } : {}),
      ...(limits?.notranslate ? { notranslate: true } : {}),
    },
    alternates: {
      canonical,
    },
    openGraph: siteSeo.openGraph === false ? null : {
      type: "website",
      locale,
      url: canonical,
      siteName: seo?.ogSiteName || database.site.name,
      title: seo?.ogTitle || title,
      description: seo?.ogDescription || description,
      images,
    },
    twitter: siteSeo.twitter === false ? null : {
      card: seo?.twitterCard || (images ? "summary_large_image" : "summary"),
      title: seo?.twitterTitle || title,
      description: seo?.twitterDescription || description,
      creator: seo?.twitterCreator,
      site: seo?.twitterSite,
      images: seo?.twitterImage ? [new URL(seo.twitterImage, base).href] : images,
    },
    other: {
      ...siteSeo.customMeta,
      ...seo?.customMeta,
      ...(siteSeo.twitter !== false ? twitterExtras : {}),
    },
  };
}
