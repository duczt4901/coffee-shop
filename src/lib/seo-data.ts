import { wordPressText } from "./wordpress-content";
import type { YoastHead } from "./wordpress";

export type Breadcrumb = { name: string; path?: string };

export type PageSeo = {
    customMeta?: Record<string, string>;
    sitemapImages?: string[];
    title?: string;
    description?: string;
    ogTitle?: string;
    ogDescription?: string;
    twitterTitle?: string;
    twitterDescription?: string;
    canonical?: string;
    author?: string;
    ogLocale?: string;
    ogType?: string;
    ogSiteName?: string;
    ogImages?: { url: string; width?: number; height?: number; type?: string; alt?: string }[];
    publishedTime?: string;
    modifiedTime?: string;
    articleAuthor?: string;
    articlePublisher?: string;
    articleSection?: string;
    articleTags?: string[];
    twitterCard?: "summary" | "summary_large_image";
    twitterImage?: string;
    twitterCreator?: string;
    twitterSite?: string;
    twitterFields?: [string, string][];
    robots?: NonNullable<YoastHead["robots"]>;
    schemaPageType?: string;
    image?: string;
    noindex?: boolean;
    breadcrumbs?: Breadcrumb[];
};

export type SiteSeo = {
    customMeta?: Record<string, string>;
    icon?: string;
    organization?: string;
    logo?: string;
    breadcrumbs?: boolean;
    separator?: string;
    sitemap?: boolean;
    openGraph?: boolean;
    twitter?: boolean;
    sameAs?: string[];
};

export function seoHttpsUrl(value: string | undefined): string | undefined {
    const url = value && URL.parse(value);
    return url && url.protocol === "https:" && !url.username && !url.password ? url.href : undefined;
}

function seoDate(value: string | undefined): string | undefined {
    return value && Number.isFinite(Date.parse(value)) ? value : undefined;
}

export function yoastMetadata(head?: YoastHead | null, useIndexing = true, publicOrigin?: string): PageSeo {
    if (!head) return {};
    const metadata = Object.fromEntries(Object.entries({
        title: head.title,
        description: head.description,
        ogTitle: head.og_title,
        ogDescription: head.og_description,
        twitterTitle: head.twitter_title,
        twitterDescription: head.twitter_description,
        author: head.author,
        ogLocale: head.og_locale,
        ogType: head.og_type,
        ogSiteName: head.og_site_name,
        articleSection: head.article_section,
    }).flatMap(([key, value]) => value ? [[key, wordPressText(value)]] : []));
    const graph = head.schema?.["@graph"] ?? [];
    const page = graph.find(node => [node["@type"]].flat().some(type => type === "WebPage" || /^(?:About|Contact|Collection|Checkout|Item|Profile|SearchResults|FAQ|Q&A)Page$/.test(type)));
    const ogImages = head.og_image?.flatMap(image => {
        const url = seoHttpsUrl(image.url);
        return url ? [{ ...image, url, alt: wordPressText(image.alt ?? "") }] : [];
    });
    const canonical = seoHttpsUrl(head.canonical);
    const { index, follow, ...previewLimits } = head.robots ?? {};
    return {
        ...metadata,
        canonical: canonical && new URL(canonical).origin === publicOrigin ? canonical : undefined,
        ogImages: ogImages?.length ? ogImages : undefined,
        publishedTime: seoDate(head.article_published_time ?? page?.datePublished),
        modifiedTime: seoDate(head.article_modified_time ?? page?.dateModified),
        articleAuthor: seoHttpsUrl(head.article_author),
        articlePublisher: seoHttpsUrl(head.article_publisher),
        articleTags: head.article_tag ? [head.article_tag].flat().map(wordPressText).filter(Boolean) : undefined,
        twitterCard: head.twitter_card,
        twitterImage: seoHttpsUrl(head.twitter_image),
        twitterCreator: head.twitter_creator && wordPressText(head.twitter_creator),
        twitterSite: head.twitter_site && wordPressText(head.twitter_site),
        twitterFields: head.twitter_misc && Object.entries(head.twitter_misc).map(([label, value]) => [wordPressText(label), wordPressText(value)]),
        robots: useIndexing ? { ...previewLimits, index, follow } : previewLimits,
        ...(useIndexing && index === "noindex" ? { noindex: true } : {}),
        schemaPageType: page && [page["@type"]].flat().find(type => type !== "WebPage") || undefined,
    };
}

export function yoastBreadcrumbs(head: YoastHead | null | undefined, resolvePath: (item: string | undefined, last: boolean) => string | undefined): Breadcrumb[] {
    const list = head?.schema?.["@graph"].find(node => [node["@type"]].flat().includes("BreadcrumbList"))?.itemListElement ?? [];
    return list.flatMap(({ name, item }, index) => {
        const path = resolvePath(item, index === list.length - 1);
        const label = wordPressText(name);
        return label && path ? [{ name: label, path }] : [];
    });
}
