import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { importTypeScript } from "./lib/import-typescript.mjs";

const require = createRequire(import.meta.url);
const nextRequire = createRequire(require.resolve("next/package.json"));
const sharp = nextRequire("sharp");
const { createWordPressClient } = await importTypeScript(new URL("../src/lib/wordpress.ts", import.meta.url), { zod: import.meta.resolve("zod") });
const { productSchema } = await importTypeScript(new URL("../src/schemas/product.ts", import.meta.url), { zod: import.meta.resolve("zod") });
const { sanitizeWordPressHtml, wordPressText } = await importTypeScript(new URL("../src/lib/wordpress-content.ts", import.meta.url), { "sanitize-html": import.meta.resolve("sanitize-html") });
const defaultBase = "https://lavuon.cu.ma/index.php/wp-json/";

export async function generateProducts({ baseUrl = process.env.WOOCOMMERCE_API_BASE_URL || defaultBase, fetch: send = fetch, root = new URL("../", import.meta.url) } = {}) {
    const client = createWordPressClient({ baseUrl, fetch: send });
    async function readAll(getPage, label) {
        const first = await getPage({ perPage: 100 });
        assert(first.total > 0 && first.totalPages > 0, `WooCommerce returned no ${label}; keeping the previous snapshot`);
        const records = [...first.items];
        for (let page = 2; page <= first.totalPages; page++) {
            const next = await getPage({ perPage: 100, page });
            assert(next.total === first.total && next.totalPages === first.totalPages, `${label} changed during pagination; retry the build`);
            records.push(...next.items);
        }
        assert.equal(records.length, first.total, `WooCommerce ${label} count differs from pagination headers`);
        assert.equal(new Set(records.map(item => item.id)).size, records.length, `Duplicate WooCommerce ID in ${label}`);
        return records;
    }
    const items = await readAll(client.getProducts, "catalog products");
    assert.equal(new Set(items.map(item => item.slug)).size, items.length, "Duplicate WooCommerce product slug");

    const cmsOrigin = new URL(baseUrl).origin;
    const assets = new Map();
    async function mirrorImage(src, item) {
        const imageUrl = new URL(src);
        assert(imageUrl.origin === cmsOrigin && !imageUrl.username && !imageUrl.password && !imageUrl.hash, `Untrusted image origin for ${item.slug}`);
        const response = await send(imageUrl, { headers: { Accept: "image/webp,image/png,image/jpeg", Connection: "close" }, redirect: "error", signal: AbortSignal.timeout(15000) });
        assert(response.ok, `Image for ${item.slug} returned HTTP ${response.status}`);
        assert(/^image\/(webp|png|jpeg)(?:;|$)/i.test(response.headers.get("Content-Type") ?? ""), `Invalid image content type for ${item.slug}`);
        const chunks = [];
        let size = 0;
        for await (const chunk of response.body) {
            size += chunk.length;
            assert(size <= 10 * 1024 * 1024, `Image for ${item.slug} exceeds 10 MB`);
            chunks.push(chunk);
        }
        const bytes = Buffer.concat(chunks);
        const { format, width, height } = await sharp(bytes, { limitInputPixels: 40000000 }).metadata();
        const extension = { webp: "webp", png: "png", jpeg: "jpg" }[format];
        assert(extension && width > 0 && height > 0, `Unsupported image for ${item.slug}`);
        const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
        const image = `/images/products/wp-${item.id}-${digest}.${extension}`;
        assets.set(image, bytes);
        return { src: image, width, height };
    }

    const products = [];
    const descriptions = {};
    for (const item of items) {
        const available = item.is_in_stock && item.is_purchasable;
        const weight = item.attributes.find(attr => wordPressText(attr.name) === "Khối lượng");
        let variations;
        let defaultVariation;
        if (item.type === "variable") {
            assert(weight?.terms.length, `Missing Khối lượng attribute for ${item.slug}`);
            const records = await readAll(options => client.getProductVariations(item.id, options), `variations for ${item.slug}`);
            const byId = new Map(records.map(record => [record.id, record]));
            assert.equal(byId.size, item.variations.length, `Variation list differs for ${item.slug}; retry the build`);
            assert.equal(new Set(item.variations.map(({ id }) => id)).size, byId.size, `Duplicate variation IDs for ${item.slug}`);
            variations = item.variations.map(({ id, attributes }) => {
                const record = byId.get(id);
                assert(record?.parent === item.id, `Unexpected parent of variation ${id} for ${item.slug}`);
                const [attribute] = attributes;
                assert(attributes.length === 1 && wordPressText(attribute.name) === "Khối lượng" && attribute.value, `Variation ${id} for ${item.slug} needs one explicit weight`);
                const term = weight.terms.find(option => option.slug === attribute.value || option.name === attribute.value);
                assert(term, `Unknown weight in variation ${id} for ${item.slug}`);
                return { id, sizeLabel: wordPressText(term.name), priceVnd: Number(record.prices.price), available: available && record.is_in_stock && record.is_purchasable };
            });
            assert.equal(new Set(variations.map(option => option.sizeLabel)).size, variations.length, `Duplicate variation weights for ${item.slug}`);
            const defaultSize = wordPressText(weight.terms.find(term => term.default)?.name ?? "");
            defaultVariation = variations.find(option => option.available && option.sizeLabel === defaultSize)
                ?? variations.find(option => option.available)
                ?? variations[0];
        }
        const mirrored = new Map();
        const imageFor = (source) => {
            if (!mirrored.has(source)) mirrored.set(source, mirrorImage(source, item));
            return mirrored.get(source);
        };
        const descriptionImageUrl = (src) => {
            if (!src || src.startsWith("//")) return;
            const url = URL.parse(src, cmsOrigin);
            if (url?.origin === cmsOrigin && !url.username && !url.password && !url.hash) return url.href;
        };
        const descriptionImages = new Map();
        sanitizeWordPressHtml(item.description, ({ src }) => {
            const url = descriptionImageUrl(src);
            if (url) descriptionImages.set(url, undefined);
        });
        for (const url of descriptionImages.keys()) descriptionImages.set(url, await imageFor(url));
        const descriptionHtml = sanitizeWordPressHtml(item.description, ({ src, alt }) => {
            const photo = descriptionImages.get(descriptionImageUrl(src));
            if (photo) return { src: photo.src, alt: alt ?? "", width: String(photo.width), height: String(photo.height), loading: "lazy" };
        });

        const attribute = name => wordPressText(item.attributes.find(attr => attr.name === name)?.terms.map(term => term.name).join(", ") ?? "");
        const [primary, ...rest] = item.images;
        const { src: image } = await imageFor(primary.src);
        const imageAlt = wordPressText(primary.alt ?? "");
        const known = new Set([primary.src]);
        const gallery = [];
        for (const photo of rest) {
            if (known.has(photo.src)) continue;
            known.add(photo.src);
            const { src } = await imageFor(photo.src);
            if (src !== image && !gallery.some(photo => photo.src === src)) gallery.push({ src, alt: wordPressText(photo.alt ?? "") });
        }
        const product = productSchema.parse({
            slug: item.slug,
            name: wordPressText(item.name),
            category: wordPressText(item.categories[0].name),
            tagline: wordPressText(item.short_description),
            sizeLabel: defaultVariation?.sizeLabel ?? attribute("Khối lượng"),
            priceVnd: defaultVariation?.priceVnd ?? Number(item.prices.price),
            ...(variations ? { variations } : {}),
            image,
            ...(imageAlt ? { imageAlt } : {}),
            ...(gallery.length ? { gallery } : {}),
            accent: attribute("Màu nền"),
            origin: attribute("Xuất xứ"),
            process: attribute("Sơ chế"),
            varieties: attribute("Giống"),
            altitude: attribute("Độ cao"),
            roast: attribute("Mức rang"),
            available: defaultVariation?.available ?? available,
            ...(attribute("Nhãn") ? { badge: attribute("Nhãn") } : {}),
        });
        products.push(product);
        descriptions[product.slug] = descriptionHtml;
    }

    // Commit only a complete validated snapshot; a failed build must never publish a partial catalog.
    await mkdir(new URL("public/images/products/", root), { recursive: true });
    for (const [path, bytes] of assets) await writeFile(new URL(`public${path}`, root), bytes);
    const target = new URL("src/data/products.ts", root);
    const source = `// Generated by scripts/generate-products.mjs. Edit products in WooCommerce.\nimport type { Product } from "../schemas/product";\nexport type { Product } from "../schemas/product";\n\nexport const products: Product[] = ${JSON.stringify(products, null, 4)};\n\nexport const productDescriptions: Record<string, string> = ${JSON.stringify(descriptions, null, 4)};\n\nexport function getProduct(slug: string): Product | undefined {\n    return products.find((product) => product.slug === slug);\n}\n`;
    await mkdir(new URL("src/data/", root), { recursive: true });
    await writeFile(new URL(`${target.href}.tmp`), source);
    await rename(new URL(`${target.href}.tmp`), target);
    console.log(`Built ${products.length} WooCommerce products and ${assets.size} local images; no runtime CMS requests.`);
    return products;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const { loadEnvConfig } = nextRequire("@next/env");
    loadEnvConfig(process.cwd());
    await generateProducts();
}
