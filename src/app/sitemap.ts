import type { MetadataRoute } from "next";
import { database } from "@/lib/database";
import { products, productSeo } from "@/data/products";
import { pageSeo, siteSeo } from "@/data/page-content";
import { blogCategoryPath, blogPostPath, getWordPressBlog } from "@/lib/wordpress-blog";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    if (siteSeo.sitemap === false) return [];
    const blog = await getWordPressBlog();
    const paths = ["/", "/faq/", "/ve-chung-toi/", "/cau-chuyen/", "/lien-he/", "/san-pham/", "/cung-cap/"].filter(path => !pageSeo[path]?.noindex);
    paths.push(...products.filter(product => !productSeo[product.slug]?.noindex).map(({ slug }) => `/san-pham/${slug}/`));
    if (blog) {
        paths.push("/bai-viet/");
        paths.push(...blog.posts.filter(post => post.yoast_head_json?.robots?.index !== "noindex").map(({ slug }) => blogPostPath(slug)));
        paths.push(...blog.categories.filter(term => term.yoast_head_json?.robots?.index !== "noindex").map(({ slug }) => blogCategoryPath(slug)));
    }
    return paths.map(path => {
        const product = path.match(/^\/san-pham\/([^/]+)\/$/)?.[1];
        const lastModified = (product ? productSeo[product]?.modifiedTime : pageSeo[path]?.modifiedTime)
            || blog?.posts.find(post => blogPostPath(post.slug) === path)?.modified;
        return { url: new URL(path, database.site.url).toString(), ...(lastModified ? { lastModified } : {}) };
    });
}
