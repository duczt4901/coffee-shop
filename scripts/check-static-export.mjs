import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { importTypeScript, typeScriptModuleURL } from "./lib/import-typescript.mjs";

const root = resolve("out");
const origin = "https://lavuon.cafe";
assert.ok(existsSync(join(root, "index.html")), "Run the production build first");
const { routes, getSeo, siteSeo, business } = await importTypeScript(new URL("../src/data/seo.ts", import.meta.url));
const tabIcon = siteSeo.icon || "/images/brand/lavuon-sun.svg";
for (const route of ["/", "/lien-he/", "/cung-cap/"]) {
    const html = readFileSync(join(root, route, "index.html"), "utf8");
    const entities = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map(match => JSON.parse(match[1]));
    const nodes = type => entities.filter(entity => entity["@type"] === type);
    assert.equal(nodes("Organization").length, business.organization ? 1 : 0, route);
    assert.equal(nodes("Store").length, route === "/lien-he/" && business.store ? 1 : 0, route);
    assert.equal(nodes("Service").length, route === "/cung-cap/" ? business.services.length : 0, route);
    for (const node of [...nodes("Service"), ...nodes("Store")]) {
        assert.equal((node.provider ?? node.parentOrganization)["@id"], business.organization["@id"]);
        assert.doesNotMatch(JSON.stringify(node), /lorem ipsum|@example\.com|\[trống\]/i);
    }
}
assert.ok(existsSync(join(root, tabIcon)), "Missing local Site Icon");
const sitemapFile = join(root, "sitemap.xml");
const publishSitemap = siteSeo.sitemap !== false && process.env.LAVUON_RELEASE_TARGET !== "preview";
assert.equal(existsSync(sitemapFile), publishSitemap, "Sitemap publication must match Yoast and release target");
const sitemap = publishSitemap ? readFileSync(sitemapFile, "utf8") : "";
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]));
const imageUrls = [...sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(match => new URL(match[1]));
for (const url of imageUrls) {
    assert.equal(url.origin, origin);
    assert.ok(url.pathname.startsWith("/images/") && existsSync(join(root, url.pathname)), "Missing image " + url.pathname);
}
const redirects = new Map();
for (const line of readFileSync(join(root, "_redirects"), "utf8").trim().split(/\r?\n/).filter(Boolean)) {
    const [source, target, status] = line.split(" ");
    assert.equal(status, "301");
    assert(!redirects.has(source) && !source.startsWith("//") && !target.startsWith("//"));
    assert(existsSync(join(root, target, "index.html")), "Missing redirect target " + target);
    redirects.set(source, target);
}
for (const target of redirects.values()) assert(!redirects.has(target), "Redirect chain " + target);
console.log("SEO export:", new Set(imageUrls.map(url => url.href)).size, "unique sitemap images,", redirects.size, "redirects.");
assert.ok(!publishSitemap || locations.length >= 2, "Sitemap must contain public pages");
assert.equal(new Set(locations.map(url => url.href)).size, locations.length, "Duplicate sitemap URL");
for (const url of locations) {
    assert.equal(url.origin, origin, "Sitemap must use the public domain");
    assert.ok(!/^\/(gio-hang|thanh-toan|tra-cuu-don-hang|api)(\/|$)/.test(url.pathname), "Private commerce pages must not enter the sitemap");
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
assert.ok(robots.includes("Allow: /") && robots.includes("Disallow: /api/"));
assert.deepEqual(robots.match(/^Sitemap: .+$/gm) ?? [], publishSitemap ? [`Sitemap: ${origin}/sitemap.xml`] : []);
assert.ok(readFileSync(join(root, "_headers"), "utf8").includes("X-Robots-Tag: noindex, nofollow"), "Missing noindex response header");
const { products } = await importTypeScript(new URL("../src/data/products.ts", import.meta.url));
for (const path of Object.keys(routes)) {
    const html = readFileSync(join(root, path, "index.html"), "utf8");
    assert.ok(html.includes('name="description"') && html.includes(`href="${getSeo(path)?.canonical ?? origin + path}"`), `Missing page SEO: ${path}`);
    const robots = html.match(/name="robots" content="([^"]+)"/)?.[1].split(", ") ?? [];
    assert.ok(robots.includes("noindex") && robots.includes("nofollow"), `Missing noindex: ${path}`);
}
const { productHref } = await importTypeScript(new URL("../src/lib/product-url.ts", import.meta.url));
const feed = readFileSync(join(root, "merchant.xml"), "utf8");
const offers = [...feed.matchAll(/<item>([\s\S]+?)<\/item>/g)].map(match => match[1]);
assert.equal(new Set(offers.map(item => item.match(/<g:id>(\d+)<\/g:id>/)?.[1])).size, offers.length);
const checkout = readFileSync(join(root, "thanh-toan/index.html"), "utf8");
assert.doesNotMatch(checkout, /rel="canonical" href="https:\/\/lavuon\.cafe\/"/);
assert.match(checkout, /name="robots" content="noindex, nofollow/);
assert.doesNotMatch(feed, /<g:price>0 VND/);
for (const product of products) {
    const productDir = join(root, "san-pham", product.slug);
    const url = origin + `/san-pham/${product.slug}/`;
    assert.equal(origin + productHref(product), url, "The storefront must use the WooCommerce slug");
    const html = readFileSync(join(productDir, "index.html"), "utf8");
    assert.ok(html.includes(`rel="canonical" href="${getSeo(productHref(product))?.canonical ?? url}"`), `Wrong canonical for ${url}`);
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
        assert.equal(feed.includes(`<g:link>${href}</g:link>`), option.priceVnd > 0 && !getSeo(productHref(product))?.noindex);
        if (option.priceVnd > 0 && !getSeo(productHref(product))?.noindex) {
            const item = offers.find(entry => entry.includes(`<g:link>${href}</g:link>`));
            assert(item.includes(`<g:id>${option.id ?? product.wooId}</g:id>`));
            assert(item.includes(`<g:price>${option.priceVnd} VND</g:price>`));
            if (/^\d+ g$/.test(option.sizeLabel)) {
                assert.equal(variant.weight?.value, parseInt(option.sizeLabel, 10));
                assert(item.includes(`<g:product_weight>${option.sizeLabel}</g:product_weight>`));
            }
        }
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
                for (const [, href] of contents.matchAll(/<a\b[^>]*?\shref="(\/[^"]*)"/g)) {
                    const url = new URL(href, origin);
                    if (url.origin !== origin || !url.pathname.endsWith("/")) continue;
                    assert(existsSync(join(root, url.pathname, "index.html")), "Broken internal link " + href + " in " + path);
                }
                const icons = [...contents.matchAll(/<link\b[^>]*rel="icon"[^>]*href="([^"]+)"/g)];
                assert.deepEqual(icons.map(match => match[1]), [tabIcon], `Wrong or duplicate favicon in ${path}`);
                for (const canonical of contents.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/g)) {
                    assert.equal(new URL(canonical[1]).origin, origin, `Wrong canonical in ${path}`);
                }
                const articleSchemas = [...contents.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
                    .map((match) => JSON.parse(match[1]))
                    .filter((schema) => schema["@type"] === "Article");
                assert.ok(articleSchemas.length === 0, `Unexpected Article schema in ${path}`);
            }
        }
    }
}
inspect(root);
console.log(`Static export verified: ${pages} HTML files, ${locations.length} sitemap URLs, public canonical domain, no WooCommerce key patterns.`);
