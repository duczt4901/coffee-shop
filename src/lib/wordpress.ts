import { z } from "zod";

// A fresh key per build process avoids stale Next fetch-cache entries across static builds.
const buildRequestKey = Date.now().toString(36);
const rendered = z.object({ rendered: z.string(), protected: z.boolean().optional() });
const id = z.number().int().positive();
const yoastImage = z.object({ url: z.string(), width: z.number().positive().optional(), height: z.number().positive().optional(), type: z.string().optional(), alt: z.string().optional() });
// Only explicitly public, named SEO fields may cross into the static export.
// Never pass the entire WordPress object (or raw yoast_head HTML) through.
function withPublicSeo<T extends z.ZodRawShape>(shape: T, source: string) {
    const schema = z.object({ ...shape, publicSeo: z.record(z.string(), z.unknown()).optional() });
    return z.preprocess(value => {
        if (!value || typeof value !== "object" || Array.isArray(value)) return value;
        const data = value as Record<string, unknown>;
        const extra = Object.entries(data).filter(([key]) => key.startsWith("seo_meta_"));
        const unknown = Object.keys(data).filter(key => key !== "yoast_head" && !Object.hasOwn(shape, key)
            && !key.startsWith("seo_meta_") && (source === "Yoast" || /^seo_|^yoast_/i.test(key)));
        if (unknown.length) console.warn("[SEO] Unmapped fields in " + source + ": " + unknown.join(", "));
        return { ...data, publicSeo: extra.length ? Object.fromEntries(extra) : undefined };
    }, schema);
}

const yoastHead = withPublicSeo({
    og_url: z.string().optional(), // The storefront uses its own public canonical.
    title: z.string().optional(),
    description: z.string().optional(),
    canonical: z.string().optional(),
    author: z.string().optional(),
    og_locale: z.string().optional(),
    og_type: z.string().optional(),
    og_site_name: z.string().optional(),
    og_title: z.string().optional(),
    og_description: z.string().optional(),
    og_image: z.array(yoastImage).optional().catch(undefined),
    article_publisher: z.string().optional(),
    article_author: z.string().optional(),
    article_published_time: z.string().optional(),
    article_modified_time: z.string().optional(),
    article_section: z.string().optional(),
    article_tag: z.union([z.string(), z.array(z.string())]).optional().catch(undefined),
    twitter_card: z.enum(["summary", "summary_large_image"]).optional().catch(undefined),
    twitter_title: z.string().optional(),
    twitter_description: z.string().optional(),
    twitter_image: z.string().optional(),
    twitter_creator: z.string().optional(),
    twitter_site: z.string().optional(),
    twitter_misc: z.record(z.string(), z.string()).optional().catch(undefined),
    lavuon_share_image_id: z.number().int().nonnegative().optional(),
    robots: z.object({ index: z.string().optional(), follow: z.string().optional(), "max-snippet": z.string().optional(), "max-image-preview": z.string().optional(), "max-video-preview": z.string().optional(), noarchive: z.string().optional(), noimageindex: z.string().optional(), nosnippet: z.string().optional(), notranslate: z.string().optional() }).optional(),
    schema: z.object({
        "@graph": z.array(z.object({
            "@type": z.union([z.string(), z.array(z.string())]),
            "@id": z.string().optional(),
            datePublished: z.string().optional(),
            dateModified: z.string().optional(),
            sameAs: z.array(z.string()).optional().catch(undefined),
            itemListElement: z.array(z.object({ name: z.string(), item: z.string().optional() })).optional().catch(undefined),
        })),
    }).nullish().catch(undefined),
}, "Yoast");
export type YoastHead = z.infer<typeof yoastHead>;
const optionalSeo = { yoast_head_json: yoastHead.nullish(), lavuon_share_image_id: z.number().int().nonnegative().optional() };
const slug = z
    .string()
    .min(1)
    .refine((value) => !/[/?#\\\u0000-\u001f]/.test(value) && ![".", ".."].includes(value), "Unsafe WordPress slug");
const postSchema = z.object({
    id,
    slug,
    title: rendered,
    content: rendered,
    excerpt: rendered,
    date: z.string().optional(),
    modified: z.string().optional(),
    date_gmt: z.string().nullish(),
    modified_gmt: z.string().nullish(),
    status: z.string().optional(),
    categories: z.array(id).default([]),
    tags: z.array(id).default([]),
    featured_media: z.number().int().nonnegative().default(0),
    ...optionalSeo,
});
const termSchema = z.object({ id, slug, name: z.string(), description: z.string(), count: z.number().int().nonnegative().optional(), ...optionalSeo });
const contentPageSchema = withPublicSeo({
    id,
    status: z.literal("publish"),
    link: z.string().optional(),
    modified_gmt: z.string().optional(),
    acf: z.record(z.string(), z.unknown()),
    title: rendered.optional(),
    excerpt: rendered.optional(),
    ...optionalSeo,
}, "WordPress page");
const siteSettingsSchema = z.object({
    revision: z.string().uuid().optional(),
    storefront: z.object({
        version: z.literal(2),
        threshold: z.number().int().positive().max(999999999999),
        shippingFee: z.number().int().positive().max(999999999999).optional(),
        faq: z.array(z.object({
            id: z.string().regex(/^(?:q|post-)\d+$/),
            topic: z.enum(["ca-phe", "cach-pha", "bao-quan", "dat-hang", "hop-tac"]),
            question: z.string().trim().min(1).max(10000),
            answer: z.string().trim().min(1).max(10000),
        })).min(1),
        selection: z.object({ wholesale: z.array(z.string()), products: z.array(z.string()) }),
    }).optional(),
    fields: z.record(z.string(), z.unknown()),
    images: z.record(z.string(), z.number().int().nonnegative()),
    seo: withPublicSeo({
        productBatch: z.boolean().optional(),
        name: z.string(), description: z.string(), shortName: z.string().optional(), organization: z.string().optional(),
        breadcrumbs: z.boolean().optional(), separator: z.string().optional(), sitemap: z.boolean().optional(), public: z.boolean().optional(),
        openGraph: z.boolean().optional(), twitter: z.boolean().optional(),
    }, "Yoast"),
});
const mediaSchema = z.object({
    id,
    slug,
    source_url: z.url(),
    alt_text: z.string(),
    title: rendered,
    caption: rendered.optional(),
    description: rendered.optional(),
    media_details: z.object({ width: z.number().optional(), height: z.number().optional() }).optional(),
});
const wooPrices = z.object({
    price: z.string().regex(/^\d+$/),
    currency_code: z.literal("VND"),
    currency_minor_unit: z.literal(0),
});
const wooAvailability = z.object({ is_in_stock: z.boolean(), is_purchasable: z.boolean(), is_password_protected: z.literal(false) });
const wooProductSchema = wooAvailability.extend({
    extensions: z.object({ lavuon: z.record(z.string(), z.unknown()).optional() }).optional().catch(undefined),
    id,
    slug,
    sku: z.string().nullish(),
    type: z.enum(["simple", "variable"]),
    name: z.string(),
    short_description: z.string(),
    description: z.string(),
    prices: wooPrices,
    images: z.array(z.object({ src: z.url(), alt: z.string().optional() })).min(1),
    categories: z.array(z.object({ name: z.string() })).min(1),
    attributes: z.array(z.object({
        name: z.string(),
        terms: z.array(z.object({ name: z.string(), slug: z.string().optional(), default: z.boolean().optional() })),
    })),
    variations: z.array(z.object({ id, attributes: z.array(z.object({ name: z.string(), value: z.string().nullable() })) })).default([]),
});
const wooVariationSchema = wooAvailability.extend({ id, parent: id, type: z.literal("variation"), prices: wooPrices });

export type WordPressPost = z.infer<typeof postSchema>;
export type WordPressTerm = z.infer<typeof termSchema>;
export type WordPressMedia = z.infer<typeof mediaSchema>;
export type WordPressPage<T> = { items: T[]; total: number; totalPages: number };
type Pagination = { page?: number; perPage?: number };
type PostQuery = Pagination & { slug?: string; categories?: number; tags?: number };

export class WordPressApiError extends Error {
    constructor(
        message: string,
        public readonly status?: number,
        public readonly retryAfter?: string | null,
    ) {
        super(message);
        this.name = "WordPressApiError";
    }
}

export function isWordPressConfigured() {
    return Boolean(process.env.WORDPRESS_API_BASE_URL?.trim());
}

export function createWordPressClient(options: { baseUrl?: string; timeoutMs?: number; fetch?: typeof fetch } = {}) {
    const send = options.fetch ?? fetch;
    const timeoutMs = options.timeoutMs ?? 15000;
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) throw new Error("Invalid WordPress request timeout");
    // Cache only within this build client; rejected requests remain retryable.
    const requests = new Map<string, Promise<{ body: unknown; headers: Headers; status: number }>>();

    function urlFor(path: string, query: Record<string, string | number> = {}) {
        const configured = options.baseUrl ?? process.env.WORDPRESS_API_BASE_URL;
        if (!configured?.trim()) throw new WordPressApiError("WORDPRESS_API_BASE_URL is not configured");
        let url: URL;
        try {
            url = new URL(configured);
        } catch {
            throw new WordPressApiError("Invalid WORDPRESS_API_BASE_URL");
        }
        const localHttp = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
        if ((url.protocol !== "https:" && !localHttp) || url.username || url.password || url.hash)
            throw new WordPressApiError("WordPress API requires HTTPS without embedded credentials or fragments");
        if ([...url.searchParams.keys()].some((key) => key !== "rest_route")) throw new WordPressApiError("WordPress API base must not contain credentials or unrelated query parameters");
        if (url.searchParams.has("rest_route")) {
            const base = url.searchParams.get("rest_route")!.replace(/\/$/, "");
            url.searchParams.set("rest_route", `${base}/${path}`.replace(/^\/?/, "/"));
        } else {
            url.pathname = `${url.pathname.replace(/\/$/, "")}/${path}`;
        }
        for (const [key, value] of Object.entries(query)) url.searchParams.set(key, String(value));
        url.searchParams.set("_coffee_build", buildRequestKey);
        return url;
    }

    async function request<T>(path: string, schema: z.ZodType<T>, query?: Record<string, string | number>) {
        const url = urlFor(path, query).toString();
        let pending = requests.get(url);
        if (!pending) {
            pending = send(url, { headers: { Accept: "application/json", Connection: "close" }, signal: AbortSignal.timeout(timeoutMs), redirect: "error", cache: "force-cache" })
                .then(async (response) => {
                    if (!response.ok) {
                        await response.body?.cancel();
                        throw new WordPressApiError(`WordPress API returned HTTP ${response.status} for ${path}`, response.status, response.headers.get("Retry-After"));
                    }
                    let body: unknown;
                    try {
                        body = await response.json();
                    } catch (error) {
                        if (!(error instanceof SyntaxError)) throw error;
                        throw new WordPressApiError("WordPress API returned invalid JSON", response.status);
                    }
                    return { body, headers: response.headers, status: response.status };
                })
                .catch((error: unknown) => {
                    requests.delete(url);
                    if (error instanceof WordPressApiError) throw error;
                    const failure = new WordPressApiError("WordPress API network request failed or timed out");
                    failure.cause = error;
                    throw failure;
                });
            requests.set(url, pending);
        }
        const response = await pending;
        const parsed = schema.safeParse(response.body);
        if (!parsed.success) {
            requests.delete(url);
            throw new WordPressApiError("WordPress API response did not match its public schema", response.status);
        }
        return { data: parsed.data, headers: response.headers };
    }

    function pagination(input: Pagination = {}) {
        const page = input.page ?? 1;
        const per_page = input.perPage ?? 20;
        if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(per_page) || per_page < 1 || per_page > 100) throw new Error("Invalid WordPress pagination");
        return { page, per_page };
    }

    async function list<T>(path: string, schema: z.ZodType<T>, query: Record<string, string | number>): Promise<WordPressPage<T>> {
        const { data, headers } = await request(path, z.array(schema), query);
        const totals = [headers.get("X-WP-Total"), headers.get("X-WP-TotalPages")];
        if (totals.some((value) => value === null || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))) {
            requests.delete(urlFor(path, query).toString());
            throw new WordPressApiError("WordPress API pagination headers are missing or invalid");
        }
        return { items: data, total: Number(totals[0]), totalPages: Number(totals[1]) };
    }

    function positiveId(value: number) {
        return id.parse(value);
    }

    return {
        getPage(pageId: number) {
            return request(`wp/v2/pages/${positiveId(pageId)}`, contentPageSchema).then(({ data }) => data);
        },
        getSiteSettings(build?: { lv_build: string; lv_target: string; lv_commit: string }) {
            return request("lavuon/v1/site-settings", siteSettingsSchema, build).then(({ data }) => data);
        },
        getSiteIcon() {
            return request("", z.object({ site_icon: z.number().int().nonnegative().nullish() }), { _fields: "site_icon" })
                .then(({ data }) => data.site_icon ?? 0);
        },
        getProductSeoBatch(ids: number[]) {
            return request("lavuon/v1/seo", z.object({ products: z.record(z.string(), yoastHead.nullable()) }),
                { products: ids.map(id => positiveId(id)).join(",") }).then(({ data }) => data.products);
        },
        getProductSeo(productId: number) {
            return request(`lavuon/v1/product-seo/${positiveId(productId)}`, yoastHead.nullable()).then(({ data }) => data);
        },
        getProducts(input: Pagination = {}) {
            return list("wc/store/v1/products", wooProductSchema, { ...pagination(input), orderby: "menu_order", order: "asc", catalog_visibility: "visible" });
        },
        getProductVariations(parentId: number, input: Pagination = {}) {
            return list("wc/store/v1/products", wooVariationSchema, { ...pagination(input), type: "variation", "parent[]": positiveId(parentId) });
        },
        getPosts(input: PostQuery = {}) {
            const query: Record<string, string | number> = { ...pagination(input), status: "publish" };
            if (input.slug !== undefined) query.slug = slug.parse(input.slug);
            if (input.categories !== undefined) query.categories = positiveId(input.categories);
            if (input.tags !== undefined) query.tags = positiveId(input.tags);
            return list("wp/v2/posts", postSchema, query);
        },
        async getPost(postId: number) {
            return (await request(`wp/v2/posts/${positiveId(postId)}`, postSchema)).data;
        },
        getCategories(input: Pagination = {}) {
            return list("wp/v2/categories", termSchema, pagination(input));
        },
        getTags(input: Pagination = {}) {
            return list("wp/v2/tags", termSchema, pagination(input));
        },
        getMedia(input: Pagination = {}) {
            return list("wp/v2/media", mediaSchema, pagination(input));
        },
        async getMediaItem(mediaId: number) {
            return (await request(`wp/v2/media/${positiveId(mediaId)}`, mediaSchema)).data;
        },
    };
}

export const wordpress = createWordPressClient();
