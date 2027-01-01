import rawDatabase from "@/data/db.json";
import { siteContent as content } from "@/data/page-content";
import type { Database } from "@/schemas/database.schema";

export const mainLinks: Record<string, Database["header"]["headerItems"][number]> = {
    about: { href: "/ve-chung-toi/", ariaLabel: content.site_nav_about },
    story: { href: "/cau-chuyen/", ariaLabel: content.site_nav_story },
    products: { href: "/san-pham/", ariaLabel: content.site_nav_products },
    wholesale: { href: "/cung-cap/", ariaLabel: content.site_nav_wholesale },
};

export const siteConfig: Database = {
    ...rawDatabase,
    site: {
        ...rawDatabase.site,
        name: content.site_name,
        shortName: content.site_short_name,
        title: content.site_title,
        description: content.site_description || rawDatabase.site.description,
    },
    header: {
        ...rawDatabase.header,
        ariaLabel: content.site_name,
        headerItems: [
            ...content.site_nav_order.map(key => mainLinks[key]),
            { href: "/lien-he/", ariaLabel: content.site_nav_contact },
        ],
    },
    footer: { copyright: content.site_footer_copyright || rawDatabase.footer.copyright },
};
