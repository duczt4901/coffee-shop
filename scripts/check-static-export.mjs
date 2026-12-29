import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { importTypeScript } from "./lib/import-typescript.mjs";

const root = resolve("out");
const origin = "https://lavuon.cafe";
assert.ok(existsSync(join(root, "index.html")), "Run the production build first");
const { pageSeo, siteSeo } = await importTypeScript(new URL("../src/data/page-content.ts", import.meta.url));
const tabIcon = siteSeo.icon || "/images/brand/lavuon-sun.svg";
assert.ok(existsSync(join(root, tabIcon)), "Missing local Site Icon");
const sitemapFile = join(root, "sitemap.xml");
assert.equal(existsSync(sitemapFile), siteSeo.sitemap !== false, "Sitemap publication must match Yoast");
const sitemap = siteSeo.sitemap === false ? "" : readFileSync(sitemapFile, "utf8");
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]));
assert.ok(locations.length >= 2 || siteSeo.sitemap !== undefined, "Sitemap must contain public pages");
for (const url of locations) {
    assert.equal(url.origin, origin, "Sitemap must use the public domain");
    assert.ok(!/^\/(gio-hang|thanh-toan)(\/|$)/.test(url.pathname), "Private commerce pages must not enter the sitemap");
    const paths = [url.pathname, decodeURIComponent(url.pathname)].map((path) => resolve(root, `.${path}`, "index.html"));
    assert.ok(
        paths.some((path) => path.startsWith(root + "/") || path.startsWith(root + "\\")),
        "Export path must stay inside out",
    );
    assert.ok(
        paths.some((path) => existsSync(path)),
        `Missing static page for ${url.pathname}`,
    );
}
const robots = readFileSync(join(root, "robots.txt"), "utf8");
assert.ok(robots.includes("Allow: /") && !robots.includes("Sitemap:"), "Crawlers must read noindex; sitemap promotion stays disabled");
assert.ok(readFileSync(join(root, "_headers"), "utf8").includes("X-Robots-Tag: noindex, nofollow"), "Missing noindex response header");
const { products, productSeo } = await importTypeScript(new URL("../src/data/products.ts", import.meta.url));
for (const path of Object.keys(pageSeo)) {
    const html = readFileSync(join(root, path, "index.html"), "utf8");
    assert.ok(html.includes('name="description"') && html.includes(`href="${origin}${path}"`), `Missing page SEO: ${path}`);
    const robots = html.match(/name="robots" content="([^"]+)"/)?.[1].split(", ") ?? [];
    assert.ok(robots.includes("noindex") && robots.includes("nofollow"), `Missing noindex: ${path}`);
}
const { productHref } = await importTypeScript(new URL("../src/lib/product-url.ts", import.meta.url));
const feed = readFileSync(join(root, "merchant.xml"), "utf8");
const checkout = readFileSync(join(root, "thanh-toan/index.html"), "utf8");
assert.doesNotMatch(checkout, /rel="canonical" href="https:\/\/lavuon\.cafe\/"/);
assert.match(checkout, /name="robots" content="noindex, nofollow/);
assert.doesNotMatch(feed, /<g:price>0 VND/);
for (const product of products) {
    const productDir = join(root, "san-pham", product.slug);
    const url = origin + `/san-pham/${product.slug}/`;
    assert.equal(origin + productHref(product), url, "The storefront must use the WooCommerce slug");
    const html = readFileSync(join(productDir, "index.html"), "utf8");
    assert.ok(html.includes(`rel="canonical" href="${url}"`), `Wrong canonical for ${url}`);
    assert.match(html, /name="robots" content="noindex, nofollow/);
    assert.match(html, /name="googlebot" content="noindex, nofollow/);
    const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
    const entity = data.find(node => node["@type"] === (product.variations ? "ProductGroup" : "Product"));
    assert.equal(entity?.url, url);
    assert.equal(entity.sku, product.sku, `WooCommerce SKU mismatch for ${url}`);
    const variants = entity.hasVariant ?? [entity];
    assert.equal(variants.length, product.variations?.length ?? 1);
    for (const option of product.variations ?? [product]) {
        const href = origin + productHref(product, option.id);
        const variant = variants.find(item => item.url === href);
        assert.ok(variant, `Missing product ${href}`);
        if (!option.priceVnd) assert.equal(variant.offers, undefined);
        else {
            assert.equal(variant.offers.price, option.priceVnd);
            assert.equal(variant.offers.priceCurrency, "VND");
            assert.equal(variant.offers.availability, product.available && option.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock");
        }
        assert.equal(feed.includes(`<g:link>${href}</g:link>`), option.priceVnd > 0 && !productSeo[product.slug]?.noindex);
    }

    if (existsSync(join(productDir, "__next._tree.txt"))) {
        assert.ok(existsSync(join(productDir, "__next.san-pham.$d$slug.__PAGE__.txt")), `Missing product prefetch data for ${product.slug}`);
    }
    assert.ok(existsSync(join(productDir, "index.html")), `Missing static product page: ${product.slug}`);
    assert.ok(product.image.startsWith("/images/products/wp-") && existsSync(join(root, product.image)), `Missing mirrored product image: ${product.slug}`);
}

let pages = 0;
function inspect(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) inspect(path);
        else if (/\.(html|js|json|txt)$/.test(entry.name)) {
            const contents = readFileSync(path, "utf8");
            assert.ok(!/\b(?:ck|cs)_[a-f0-9]{40}\b/i.test(contents), "WooCommerce credential-shaped value in public export");
            assert.doesNotMatch(contents, /WOO_CONSUMER_(?:KEY|SECRET)|WOO_ORDER_ENDPOINT|wp-json\/wc\/v3\/orders/, "Worker-only order API leaked into public export");
            if (entry.name.endsWith(".js")) assert.ok(!/wc\/store\/v1|WOOCOMMERCE_API_BASE_URL|wp\/v2\/pages/.test(contents), "Build-only CMS API code leaked into a browser bundle");
            if (entry.name.endsWith(".html")) {
                pages++;
                const icons = [...contents.matchAll(/<link\b[^>]*rel="icon"[^>]*href="([^"]+)"/g)];
                assert.deepEqual(icons.map(match => match[1]), [tabIcon], `Wrong or duplicate favicon in ${path}`);
                for (const canonical of contents.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/g)) {
                    assert.equal(new URL(canonical[1]).origin, origin, `Wrong canonical in ${path}`);
                }
                const articleSchemas = [...contents.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
                    .map((match) => JSON.parse(match[1]))
                    .filter((schema) => schema["@type"] === "Article");
                assert.ok(articleSchemas.length <= 1, `Duplicate Article schema in ${path}`);
            }
        }
    }
}
inspect(root);
console.log(`Static export verified: ${pages} HTML files, ${locations.length} sitemap URLs, public canonical domain, no WooCommerce key patterns.`);
