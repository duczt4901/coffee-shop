import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { generateProducts } from "../scripts/generate-products.mjs";
import { importTypeScript, typeScriptModuleURL } from "../scripts/lib/import-typescript.mjs";

const fixture = JSON.parse(await readFile(new URL("fixtures/woocommerce-product.json", import.meta.url), "utf8"));
const image = await readFile(new URL("../public/images/products/trung-toan-robusta-200g.webp", import.meta.url));
const clone = () => structuredClone(fixture);
const page = (items, total = items.length, pages = 1) => Response.json(items, { headers: { "X-WP-Total": String(total), "X-WP-TotalPages": String(pages) } });

async function workspace(t) {
    const directory = await mkdtemp(join(tmpdir(), "coffee-catalog-"));
    t.after(() => rm(directory, { recursive: true, force: true }));
    const root = pathToFileURL(directory + "/");
    await mkdir(new URL("src/data/", root), { recursive: true });
    await writeFile(new URL("src/data/products.ts", root), "previous complete snapshot");
    return root;
}

test("one batch supplies all product metadata when the WordPress plugin advertises support", async t => {
    const root = await workspace(t);
    const ids = [fixture.id, fixture.id + 1];
    let batches = 0;
    await generateProducts({ root, baseUrl: "https://cms.example/wp-json/", env: { WORDPRESS_SITE_SETTINGS: "true" }, fetch: async input => {
        const url = new URL(input);
        if (url.pathname.endsWith("/site-settings")) return Response.json({
            fields: {}, images: {}, seo: { name: "Site", description: "Test", productBatch: true, public: true },
        });
        if (url.pathname.endsWith("/products")) return page([fixture, { ...clone(), slug: "second", id: ids[1] }]);
        if (url.pathname === "/coffee.webp") return new Response(image, { headers: { "Content-Type": "image/webp" } });
        assert.equal(url.pathname, "/wp-json/lavuon/v1/seo");
        assert.equal(url.searchParams.get("products"), ids.join(","));
        batches++;
        return Response.json({ products: { [ids[0]]: null, [ids[1]]: { title: "Yoast", robots: { index: "noindex" } } } });
    } });
    assert.equal(batches, 1);
    const { productSeo } = await importTypeScript(new URL("src/data/products.ts", root));
    assert.equal(productSeo.second.title, "Yoast");
    assert.equal(productSeo.second.noindex, true);
});

test("build fetches every page once, decodes text, mirrors images and shares price/availability with the cart and Worker", async t => {
    const root = await workspace(t);
    const unavailable = { ...clone(), id: 19, slug: "het-hang", is_in_stock: false };
    const expensive = { ...clone(), id: 21, slug: "vuot-gioi-han", prices: { ...fixture.prices, price: String(Number.MAX_SAFE_INTEGER) } };
    const withGallery = {
        ...clone(),
        attributes: [...fixture.attributes, { name: "Bảo quản", terms: [{ name: "Khô &amp; thoáng" }] }],
        description: `${fixture.description}<figure><img src="/gallery.webp" srcset="/another.webp 2x" alt="Ảnh chi tiết" onerror="UNSAFE_CATALOG_SCRIPT()"><figcaption>Nhãn cà phê</figcaption></figure><img src="https://external.example/not-allowed.webp">`,
        images: [{ ...fixture.images[0], alt: "Mặt trước" }, { src: "https://cms.example/gallery.webp", alt: "Mặt sau &amp; nhãn" }],
    };
    const galleryImage = await readFile(new URL("../public/images/products/trung-toan-arabica-200g.webp", import.meta.url));
    const hits = [];
    const result = await generateProducts({ root, baseUrl: "https://cms.example/index.php/wp-json/", fetch: async (input, init) => {
        const url = new URL(String(input));
        hits.push(url.pathname + url.search);
        assert.equal(init.redirect, "error");
        assert(!init.headers.Authorization);
        if (url.pathname === "/coffee.webp") return new Response(image, { headers: { "Content-Type": "image/webp" } });
        if (url.pathname === "/gallery.webp") return new Response(galleryImage, { headers: { "Content-Type": "image/webp" } });
        assert.equal(url.pathname, "/index.php/wp-json/wc/store/v1/products");
        assert.equal(url.searchParams.get("orderby"), "menu_order");
        return page(url.searchParams.get("page") === "2" ? [unavailable, expensive] : [withGallery], 3, 2);
    } });
    assert.equal(hits.filter(hit => hit.includes("/wc/store/")).length, 2);
    assert.equal(result[0].tagline, "Đậm & thơm.");
    assert.equal(result[0].origin, "Lâm Đồng, Việt Nam");
    assert.deepEqual(result[0].labelInfo, { "Bảo quản": "Khô & thoáng" });
    assert.equal(result[1].labelInfo, undefined);
    assert.equal(result[0].varieties, "Catimor, Typica");
    assert.equal(result[0].badge, "BEST SELLER");
    assert.equal(result[0].priceVnd, 123000);
    assert.equal(result[1].available, false);
    assert.deepEqual(await readFile(new URL(`public${result[0].image}`, root)), image);
    assert.equal(result[0].imageAlt, "Mặt trước");
    assert.equal(result[0].gallery[0].alt, "Mặt sau & nhãn");
    assert.equal(hits.filter(hit => hit === "/gallery.webp").length, 1);
    assert.deepEqual(await readFile(new URL(`public${result[0].gallery[0].src}`, root)), galleryImage);
    const generated = await readFile(new URL("src/data/products.ts", root), "utf8");
    assert(!generated.includes("cms.example") && !generated.includes("wc/store/") && !generated.includes("UNSAFE_CATALOG_SCRIPT"));
    const products = typeScriptModuleURL(new URL("src/data/products.ts", root));
    const { productDescriptions } = await import(products);
    const description = productDescriptions[fixture.slug];
    assert.match(description, /^<p>Câu chuyện sản phẩm\.<\/p><figure><img src="\/images\/products\/wp-17-[a-f0-9]+\.webp" alt="Ảnh chi tiết" width="\d+" height="\d+" loading="lazy" \/><figcaption>Nhãn cà phê<\/figcaption><\/figure>$/);
    assert.ok(description.includes(result[0].gallery[0].src));
    const commerce = typeScriptModuleURL(new URL("../src/lib/commerce.ts", import.meta.url), { "../data/products": products });
    const { resolveLines } = await importTypeScript(new URL("../src/lib/orders.ts", import.meta.url), { zod: import.meta.resolve("zod"), "../data/products": products, "./commerce": commerce });
    assert.equal(resolveLines([{ slug: fixture.slug, quantity: 2 }])[0].product_id, fixture.id);
    assert.throws(() => resolveLines([{ slug: unavailable.slug, quantity: 1 }]), /hết hàng/);
    const { readCart, getCartLines } = await import(commerce);
    assert.equal(getCartLines([{slug:fixture.slug,quantity:2}])[0].lineTotal,246000);
    assert.deepEqual(readCart(JSON.stringify([{ slug: unavailable.slug, quantity: 1 }])), []);
    assert.deepEqual(getCartLines([{ slug: unavailable.slug, quantity: 1 }]), []);
});

test("query-style REST base works and a new price replaces the snapshot only on the next build", async t => {
    const root = await workspace(t);
    let price = "123000";
    const send = async input => {
        const url = new URL(String(input));
        if (url.pathname === "/coffee.webp") return new Response(image, { headers: { "Content-Type": "image/webp" } });
        assert.equal(url.searchParams.get("rest_route"), "/wc/store/v1/products");
        return page([{ ...clone(), prices: { ...fixture.prices, price } }]);
    };
    await generateProducts({ root, baseUrl: "https://cms.example/?rest_route=/", fetch: send });
    const before = await readFile(new URL("src/data/products.ts", root), "utf8");
    price = "149000";
    assert.equal(await readFile(new URL("src/data/products.ts", root), "utf8"), before);
    const next = await generateProducts({ root, baseUrl: "https://cms.example/?rest_route=/", fetch: send });
    assert.equal(next[0].priceVnd, 149000);
});

test("four product pages keep their own weights and price each variation through checkout", async t => {
    const root = await workspace(t);
    const weights = [{ id: 101, value: "200-g", name: "200 g", price: 123000 }, { id: 102, value: "500-g", name: "500 g", price: 235000 }, { id: 103, value: "1-kg", name: "1 kg", price: 420000 }];
    const variable = {
        ...clone(), type: "variable",
        attributes: [{ name: "Khối lượng", has_variations: true, terms: weights.map(({ name, value }) => ({ name, slug: value, default: value === "200-g" })) }, ...fixture.attributes.slice(1)],
        variations: weights.map(({ id, value }) => ({ id, attributes: [{ name: "Khối lượng", value }] })),
    };
    const parents = [variable, ...[18, 19, 20].map(id => ({ ...clone(), id, slug: `ca-phe-${id}` }))];
    const variants = weights.map(({ id, price }) => ({
        id, parent: variable.id, type: "variation", prices: { ...fixture.prices, price: String(price) },
        is_in_stock: id !== 103, is_purchasable: true, is_password_protected: false,
    }));
    const result = await generateProducts({ root, baseUrl: "https://cms.example/wp-json/", fetch: async input => {
        const url = new URL(String(input));
        if (url.pathname === "/coffee.webp") return new Response(image, { headers: { "Content-Type": "image/webp" } });
        if (url.searchParams.get("type") !== "variation") return page(parents);
        assert.equal(url.searchParams.get("parent[]"), String(variable.id));
        return page(variants);
    } });
    assert.deepEqual(result.map(item => item.slug), parents.map(item => item.slug));
    assert.deepEqual(result[0].variations, weights.map(({ id, name, price }) => ({ id, sizeLabel: name, priceVnd: price, available: id !== 103 })));
    assert.equal(result[1].variations, undefined);

    const products = typeScriptModuleURL(new URL("src/data/products.ts", root));
    const commerce = typeScriptModuleURL(new URL("../src/lib/commerce.ts", import.meta.url), { "../data/products": products });
    const { getCartLines, getCheckoutHref, getCheckoutItems, readCart } = await import(commerce);
    const { orderSchema, resolveLines } = await importTypeScript(new URL("../src/lib/orders.ts", import.meta.url), { zod: import.meta.resolve("zod"), "../data/products": products, "./commerce": commerce });
    const first = { slug: variable.slug, variationId: 101, quantity: 1 };
    const second = { slug: variable.slug, variationId: 102, quantity: 2 };
    const legacy = { slug: parents[1].slug, quantity: 1 };
    const invalid = { slug: parents[1].slug, variationId: 101, quantity: 1 };
    const outOfStock = { ...first, variationId: 103 };
    const cart = readCart(JSON.stringify([first, second, legacy, invalid, outOfStock, { slug: variable.slug, quantity: 1 }]));
    assert.deepEqual(cart, [first, second, legacy]);
    assert.deepEqual(getCartLines(cart).map(({ product, lineTotal }) => [product.sizeLabel, lineTotal]), [["200 g", 123000], ["500 g", 470000], ["200 g", 123000]]);
    const requested = new URL(getCheckoutHref([second]), "https://example.test").searchParams.getAll("item");
    assert.deepEqual(getCheckoutItems(cart, requested), [second]);
    const ordered = orderSchema.shape.items.parse([first, second]);
    assert.deepEqual(resolveLines(ordered).map(({ variation_id, product_id }) => [variation_id, product_id]), [[101, variable.id], [102, variable.id]]);
    assert.throws(() => resolveLines([first, first]), /hết hàng/);
    assert.throws(() => resolveLines([invalid]), /hết hàng/);
    assert.throws(() => resolveLines([outOfStock]), /hết hàng/);
});

test("CMS, validation and media failures preserve the complete previous snapshot", async t => {
    const badPrice = clone(); badPrice.prices.price = "9007199254740992";
    const badCurrency = clone(); badCurrency.prices.currency_code = "USD";
    const missingAttribute = clone(); missingAttribute.attributes = fixture.attributes.filter(attr => attr.name !== "Màu nền");
    const untrustedImage = clone(); untrustedImage.images[0].src = "http://169.254.169.254/private";
    for (const [name, send] of [
        ["HTTP failure", async () => new Response("upstream failed", { status: 503 })],
        ["network failure", async () => { throw new Error("offline"); }],
        ["HTML response", async () => new Response("<html>hosting error</html>")],
        ["missing pagination", async () => Response.json([fixture])],
        ["empty catalog", async () => page([], 0, 0)],
        ["duplicate products", async () => page([fixture, fixture])],
        ["SKU collides with another slug", async input => String(input).includes("coffee.webp")
            ? new Response(image, { headers: { "Content-Type": "image/webp" } })
            : page([fixture, { ...fixture, id: fixture.id + 1, slug: "other-product", sku: fixture.slug }])],
        ["invalid price", async input => String(input).includes("coffee.webp") ? new Response(image, { headers: { "Content-Type": "image/webp" } }) : page([badPrice])],
        ["wrong currency", async () => page([badCurrency])],
        ["missing attribute", async input => String(input).includes("coffee.webp") ? new Response(image, { headers: { "Content-Type": "image/webp" } }) : page([missingAttribute])],
        ["untrusted image", async () => page([untrustedImage])],
        ["invalid image", async input => String(input).includes("coffee.webp") ? new Response("not an image", { headers: { "Content-Type": "text/html" } }) : page([fixture])],
        ["pagination changes", async input => page([fixture], new URL(String(input)).searchParams.get("page") === "2" ? 3 : 2, 2)],
    ]) await t.test(name, async subtest => {
        const root = await workspace(subtest);
        await assert.rejects(generateProducts({ root, baseUrl: "https://cms.example/wp-json/", fetch: send }));
        assert.equal(await readFile(new URL("src/data/products.ts", root), "utf8"), "previous complete snapshot");
    });
});
