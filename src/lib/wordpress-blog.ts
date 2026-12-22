import { cache } from "react";
import { isWordPressConfigured, WordPressApiError, wordpress } from "./wordpress";
import { wordPressText } from "./wordpress-content";

export const getWordPressBlog = cache(async () => {
    if (process.env.WORDPRESS_BLOG_PUBLIC !== "true" || !isWordPressConfigured()) return null;
    const first = await wordpress.getPosts({ perPage: 100 });
    const posts = [...first.items];
    for (let page = 2; page <= first.totalPages; page++) {
        posts.push(...(await wordpress.getPosts({ perPage: 100, page })).items);
    }
    const firstCategories = await wordpress.getCategories({ perPage: 100 });
    const categories = [...firstCategories.items];
    for (let page = 2; page <= firstCategories.totalPages; page++) {
        categories.push(...(await wordpress.getCategories({ perPage: 100, page })).items);
    }
    function exportSlug(slug: string) {
        const decoded = decodeURIComponent(slug);
        if (!decoded || decoded === "." || decoded === ".." || /[/\\?#\s%]/.test(decoded) || [...decoded].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) {
            throw new Error("WordPress returned a slug that cannot be exported safely");
        }
        return decoded;
    }
    return {
        posts: posts.filter((post) => (!post.status || post.status === "publish") && !post.content?.protected && !post.excerpt?.protected).map((post) => ({ ...post, slug: exportSlug(post.slug) })),
        categories: categories.map((term) => ({ ...term, slug: exportSlug(term.slug) })),
    };
});

export const blogPostPath = (slug: string) => `/bai-viet/${encodeURIComponent(slug)}/`;
export const blogCategoryPath = (slug: string) => `/bai-viet/chuyen-muc/${encodeURIComponent(slug)}/`;

export const getWordPressFeaturedMedia = cache(async (id: number) => {
    if (!id) return null;
    const media = await wordpress.getMediaItem(id).catch(error => {
        if (error instanceof WordPressApiError && error.status === 404) return null;
        throw error;
    });
    if (!media || media.id !== id) return null;
    const url = new URL(media.source_url);
    const base = new URL(process.env.WORDPRESS_API_BASE_URL!);
    if (url.origin !== base.origin || url.username || url.password || url.hash) return null;
    const { width, height } = media.media_details ?? {};
    if (!width || !height || !Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) return null;
    return { src: url.href, alt: wordPressText(media.alt_text), width, height };
});
