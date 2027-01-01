import type { MetadataRoute } from "next";
import { database } from "@/lib/database";
import { getSeo, routes, siteSeo } from "@/data/seo";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    if (siteSeo.sitemap === false || process.env.NEXT_PUBLIC_LAVUON_PREVIEW === "true" || process.env.LAVUON_RELEASE_TARGET === "preview") return [];
    const paths = Object.keys(routes).filter(path => {
        const seo = getSeo(path);
        return !seo?.noindex && (!seo?.canonical || seo.canonical === new URL(path, database.site.url).href);
    });
    return paths.map(path => {
        const lastModified = getSeo(path)?.modifiedTime;
        const seo = getSeo(path);
        const images = seo?.robots?.noimageindex ? undefined : seo?.sitemapImages;
        return { url: new URL(path, database.site.url).toString(), ...(lastModified ? { lastModified } : {}), ...(images?.length ? { images } : {}) };
    });
}
