import { pageSeo } from "@/data/page-content";
import { database } from "@/lib/database";
import type { Breadcrumb, PageSeo } from "@/lib/seo-data";

type JsonLdProps = {
  data: Record<string, unknown> | Array<Record<string, unknown>>;
};

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

const pageTypes: Record<string, string> = {
  "/ve-chung-toi/": "AboutPage",
  "/lien-he/": "ContactPage",
  "/san-pham/": "CollectionPage",
};

export function BreadcrumbSchema({ path, items, seo = pageSeo[path] }: { path: string; items?: Breadcrumb[]; seo?: PageSeo }) {
  const crumbs = items ?? seo?.breadcrumbs;
  const base = database.site.url;
  const url = new URL(path, base).href;
  const breadcrumbId = `${url}#breadcrumb`;
  const breadcrumb = crumbs && crumbs.length > 1 ? {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": breadcrumbId,
    itemListElement: crumbs.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      ...(path ? { item: new URL(path, base).href } : {}),
    })),
  } : undefined;
  const page = seo ? {
    "@context": "https://schema.org",
    "@type": seo.schemaPageType || pageTypes[path] || (path.startsWith("/san-pham/") ? "ItemPage" : "WebPage"),
    isPartOf: { "@id": new URL("/#website", base).href },
    inLanguage: database.site.language,
    "@id": url,
    url,
    name: seo.title,
    description: seo.description,
    datePublished: seo.publishedTime,
    dateModified: seo.modifiedTime,
    ...(breadcrumb ? { breadcrumb: { "@id": breadcrumbId } } : {}),
  } : undefined;
  return <>{page && <JsonLd data={page} />}{breadcrumb && <JsonLd data={breadcrumb} />}</>;
}
