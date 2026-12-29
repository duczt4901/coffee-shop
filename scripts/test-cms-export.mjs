import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { configuredPageIds, pageFields } from "./generate-pages.mjs";

const post = {
    id: 42,
    slug: "ca-phe-moc",
    status: "publish",
    categories: [7],
    featured_media: 501,
    tags: [],
    title: { rendered: "Cà phê &amp; vườn" },
    excerpt: { rendered: "<p>Từ nông trại đến tách.</p>", protected: false },
    content: {
        rendered: '<p>Nội dung kiểm thử <strong>cà phê</strong>.</p><script>CMS_UNSAFE_SCRIPT()</script><img src="https://example.com/coffee.jpg" alt="Cà phê" onerror="CMS_UNSAFE_SCRIPT()">',
        protected: false,
    },
};
const category = { id: 7, slug: "vuon", name: "Vườn", description: "", count: 2 };
const product = JSON.parse(readFileSync("tests/fixtures/woocommerce-product.json", "utf8"));
const weights = [{ id: 101, value: "200 g", price: "123000", inStock: true }, { id: 102, value: "500 g", price: "235000", inStock: false }];
const variableProduct = {
    ...product, id: 27, slug: "ca-phe-bien-the", type: "variable",
    attributes: [{ name: "Khối lượng", terms: weights.map(({ value }) => ({ name: value, slug: value })) }, ...product.attributes.slice(1)],
    variations: weights.map(({ id, value }) => ({ id, attributes: [{ name: "Khối lượng", value }] })),
};
const productImage = readFileSync("public/images/products/trung-toan-robusta-200g.webp");
const galleryImage = readFileSync("public/images/coffee/coffee-cherry-harvest.webp");
// An interrupted test must never leave fixture content in public/, out/ or the storefront data.
const project = process.cwd();
const next = fileURLToPath(import.meta.resolve("next/dist/bin/next"));
await mkdir("output", { recursive: true });
const fixture = await mkdtemp(resolve("output/cms-export-"));
const hits = [];
const pageEnv = { WORDPRESS_SITE_PAGE_ID: "91", WORDPRESS_WHOLESALE_PAGE_ID: "92", WORDPRESS_SITE_SETTINGS: "true" };
const pageIds = configuredPageIds(pageEnv);
const server = createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    const route = url.searchParams.get("rest_route") ?? url.pathname.replace("/index.php/wp-json", "");
    hits.push(route);
    if (route === "/") {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ site_icon: 501 }));
        return;
    }
    if (route === "/lavuon/v1/site-settings" || route.startsWith("/lavuon/v1/product-seo/")) {
        const payload = route === "/lavuon/v1/site-settings" ? {
            fields: { site_address_1: "CMS Địa chỉ chung", site_email: "hello@lavuon.example", site_nav_order: ["wholesale", "products"], site_contact_title: "CMS Liên hệ toàn site", site_explore_title: "CMS Khám phá" },
            images: { site_image_share: 501, site_image_explore_about: 501 },
            seo: { name: "CMS Là Vườn", description: "Tagline WordPress", organization: "CMS Là Vườn", breadcrumbs: true, separator: "›", sitemap: true, public: true },
        } : {
            title: "CMS SEO sản phẩm riêng", description: "CMS mô tả sản phẩm riêng",
            robots: { index: route.endsWith(`/${variableProduct.id}`) ? "noindex" : "index" },
            schema: { "@graph": [{ "@type": "BreadcrumbList", itemListElement: [{ name: "CMS Trang chủ", item: `http://${request.headers.host}/` }, { name: "CMS Nhãn sản phẩm" }] }] },
        };
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify(payload));
        return;
    }
    const binding = Object.entries(pageIds).find(([, id]) => route === `/wp/v2/pages/${id}`);
    if (binding) {
        const [name, id] = binding;
        const config = pageFields[name];
        const acf = Object.fromEntries(Object.entries(config.fields).map(([key, field]) => [key, field.default]));
        if (config.path === "/san-pham/") Object.assign(acf, { products_h1_1: "CMS Trang sản phẩm", products_specs_heading: "CMS Thông số hạt", products_gallery_title: "CMS Album", products_promotion_note: "CMS Ưu đãi", products_details_title: "CMS Về hạt", products_info_title: "CMS Chi tiết cà phê", products_returns_title: "CMS Hỗ trợ đổi trả", products_h2_1: "Hành trình CMS đã bỏ" });
        if (name === "faq") Object.assign(acf, { faq_question_answer_26: "CMS giao hàng {shipping_fee}, miễn phí từ {free_shipping}.", faq_question_answer_30: "CMS liên hệ khi nhận hàng có vấn đề." });
        if (name === "home") Object.assign(acf, {
            home_free_shipping_threshold: 645000,
            home_shipping_fee: 27500,
            home_benefit_1_title: "CMS Quyền lợi",
            home_benefit_2_title: "CMS Giao hàng từ {free_shipping}",
            home_benefit_2_description: "CMS phí {shipping_fee} cho đơn dưới {free_shipping}.",
            home_benefit_3_description: "CMS xác nhận COD trước khi giao.",
            home_benefits_label: "Tiêu đề thanh CMS đã bỏ",
        });
        if (name === "about") Object.assign(acf, { about_eyebrow_4: "Dòng giới thiệu CMS đã bỏ", about_eyebrow_3: "Dòng nguồn gốc CMS đã bỏ", about_p_2: "Đoạn văn CMS đã bỏ khỏi divider", about_image_coffee_cherry_harvest: 4041 });
        if (name === "site") Object.assign(acf, { site_address_1: "CMS Địa chỉ chung", site_email: "hello@lavuon.example", site_image_share: 501, site_nav_order: ["wholesale", "products"], site_contact_title: "CMS Liên hệ toàn site" });
        if (name === "contact") acf.contact_email_2 = null;
        if (name === "wholesale") {
            Object.assign(acf, { wholesale_title_1: "CMS Bán sỉ", wholesale_benefit_3_title: "CMS Thử hạt", wholesale_benefit_4_description: "CMS Giá theo sản lượng", wholesale_benefits_title: "CMS Lợi ích hợp tác", wholesale_faq_selection: ["q25"] });
            delete acf.wholesale_standards_title;
            delete acf.wholesale_standards_intro;
        }
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ id, status: "publish", acf, ...(name === "site" ? {} : { yoast_head_json: { title: `CMS SEO ${config.title}`, description: "Mô tả SEO từ WordPress", canonical: "https://cms.example/", robots: { index: "noindex" } } }) }));
        return;
    }
    if (route === "/wp/v2/media/501") {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ id: 501, slug: "cover", source_url: `http://${request.headers.host}/cover.webp`, alt_text: "CMS Ảnh đại diện", title: { rendered: "Ảnh cà phê" }, media_details: { width: 1200, height: 630 } }));
        return;
    }
    if (["/fixture-product.webp", "/fixture-variable.webp", "/fixture-description.webp", "/fixture-gallery.webp", "/cover.webp"].includes(route)) {
        response.writeHead(200, { "Content-Type": "image/webp" });
        response.end(route === "/fixture-gallery.webp" ? galleryImage : productImage);
        return;
    }
    const items = route === "/wp/v2/posts" ? [post, { ...post, id: 43, slug: "c%C3%A0-ph%C3%AA" }] : route === "/wp/v2/categories" ? [category]
        : route === "/wc/store/v1/products" && url.searchParams.get("type") === "variation" && url.searchParams.get("parent[]") === String(variableProduct.id) ? weights.map(({ id, price, inStock }) => ({
            id, parent: variableProduct.id, type: "variation", prices: { ...product.prices, price },
            is_in_stock: inStock, is_purchasable: true, is_password_protected: false,
        })) : route === "/wc/store/v1/products" ? [{
            ...product,
            description: `${product.description}<h2>Cách pha</h2><p>Thử với <strong>phin</strong>.</p><figure><img src="/fixture-description.webp" alt="Phin cà phê"><figcaption>CMS Ảnh mô tả</figcaption></figure>`,
            images: [
                { src: `http://${request.headers.host}/fixture-product.webp` },
                { src: `http://${request.headers.host}/fixture-gallery.webp`, alt: "CMS Ảnh bộ sưu tập" },
            ],
        }, { ...variableProduct, images: [{ src: `http://${request.headers.host}/fixture-variable.webp` }] }] : null;
    response.writeHead(items ? 200 : 404, { "Content-Type": "application/json", "X-WP-Total": String(items?.length ?? 0), "X-WP-TotalPages": items ? "1" : "0" });
    response.end(JSON.stringify(items ?? { code: "rest_no_route" }));
});
await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
});
function run(args, env = process.env) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, args, { stdio: "inherit", env });
        child.once("error", reject);
        child.once("exit", (code) => (code === 0 ? resolve() : reject(new Error(`Command failed with exit ${code}`))));
    });
}
try {
    // Dependencies resolve from the enclosing project. Don't copy env files or generated CMS media.
    for (const name of ["src", "public", "scripts", "wordpress", "package.json", "next.config.ts", "postcss.config.mjs", "tsconfig.json"]) {
        await cp(name, join(fixture, name), {
            recursive: true,
            filter: path => !/^wp-\d+-[0-9a-f]{16}[.-]/.test(basename(path)),
        });
    }
    process.chdir(fixture);
    const { port } = server.address();
    const env = { ...process.env, ...pageEnv, WORDPRESS_BLOG_PUBLIC: "true", WORDPRESS_API_BASE_URL: `http://127.0.0.1:${port}/index.php/wp-json/`, WOOCOMMERCE_API_BASE_URL: `http://127.0.0.1:${port}/index.php/wp-json/` };
    await run(["scripts/generate-products.mjs"], env);
    await run(["scripts/generate-pages.mjs"], env);
    const stale = "/images/products/wp-999-0123456789abcdef.webp";
    await writeFile(`public${stale}`, productImage);
    await run(["scripts/generate-image-placeholders.mjs"], env);
    for (const manifest of ["image-placeholders", "responsive-images"]) {
        assert.ok(!readFileSync(`src/data/${manifest}.json`, "utf8").includes(stale));
    }
    await run([next, "build"], env);
    await run(["scripts/finalize-static-export.mjs"], env);
    const icon = readFileSync("out/index.html", "utf8").match(/<link rel="icon" href="(\/images\/pages\/wp-501-[a-f0-9]{16}\.png)"/)?.[1];
    assert.ok(icon, "The WordPress Site Icon must replace the fallback");
    const iconBytes = readFileSync(`out${icon}`);
    assert.deepEqual([iconBytes.readUInt32BE(16), iconBytes.readUInt32BE(20)], [64, 64]);
    assert.ok(!existsSync(`out${stale}`) && existsSync(`public${stale}`));
    await run(["scripts/check-static-export.mjs"]);
    assert.ok(hits.includes("/wp/v2/posts") && hits.includes("/wp/v2/categories"));
    const html = readFileSync("out/bai-viet/ca-phe-moc/index.html", "utf8");
    assert.ok(html.includes("<strong>cà phê</strong>"));
    assert.ok(html.includes('alt="CMS Ảnh đại diện"'));
    assert.ok(!html.includes("CMS_UNSAFE_SCRIPT"));
    assert.ok(html.includes('href="https://lavuon.cafe/bai-viet/ca-phe-moc/"'));
    assert.ok(existsSync("out/bai-viet/chuyen-muc/vuon/index.html"));
    const accentedPostPath = ["out/bai-viet/cà-phê/index.html", "out/bai-viet/c%C3%A0-ph%C3%AA/index.html"].find(existsSync);
    assert.ok(accentedPostPath, "Missing static article with an accented slug");
    const accentedPost = readFileSync(accentedPostPath, "utf8");
    assert.ok(accentedPost.includes("<strong>cà phê</strong>"), "The accented article must render its content in static HTML");
    assert.ok(accentedPost.includes('href="https://lavuon.cafe/bai-viet/c%C3%A0-ph%C3%AA/"'));
    const productHtml = readFileSync(`out/san-pham/${product.slug}/index.html`, "utf8");
    assert.match(productHtml, /<title>CMS SEO sản phẩm riêng<\/title>/);
    const feed = readFileSync("out/merchant.xml", "utf8");
    assert.match(feed, /<g:price>27500 VND<\/g:price>/);
    assert.match(feed, /<g:price_threshold>645000 VND<\/g:price_threshold>/);
    assert.doesNotMatch(feed, /ca-phe-bien-the/, "Exclude products marked noindex by Yoast");
    assert.match(productHtml, /BreadcrumbList[\s\S]+CMS Trang chủ[\s\S]+CMS Nhãn sản phẩm/);
    assert.doesNotMatch(productHtml, /purchaseBreadcrumb|product-story-title/);
    assert.doesNotMatch(readFileSync("out/sitemap.xml", "utf8"), /ca-phe-bien-the/);
    assert.ok(productHtml.includes(product.name) && productHtml.includes("123.000"), "WooCommerce name and price must already be in static HTML");
    const productHero = productHtml.match(/<section[^>]*data-header-hero[\s\S]*?<\/section>/)?.[0];
    assert.ok(productHero);
    assert.match(productHero, /data-product-media[\s\S]*data-product-purchase-hero[\s\S]*data-product-wholesale/);
    assert.match(productHtml, /CMS Thông số hạt[\s\S]*data-product-specs[\s\S]*Xuất xứ[\s\S]*data-product-information[\s\S]*data-section="explore"[\s\S]*CMS Khám phá[\s\S]*data-section="faq"[\s\S]*data-section="related-products"/);
    const explore = productHtml.match(/<section[^>]*data-section="explore"[\s\S]*?<\/section>/)?.[0];
    assert.match(explore, /href="\/ve-chung-toi\/"[\s\S]*CMS Ảnh đại diện[\s\S]*href="\/cau-chuyen\/"[\s\S]*href="\/cung-cap\/"/);
    const gallery = productHtml.match(/<ul\b[^>]*data-product-gallery[^>]*>[\s\S]*?<\/ul>/)?.[0];
    assert.ok(gallery && productHtml.indexOf(gallery) > productHtml.indexOf("data-product-description"), "The album follows the description");
    assert.match(gallery, /aria-label="CMS Album"/);
    assert.equal(gallery.match(/<img\b/g)?.length, 1, "Only the WooCommerce album photo should appear");
    assert.match(gallery, /<li>[\s\S]*<img\b[^>]*alt="CMS Ảnh bộ sưu tập"/);
    const albumSrc = gallery.match(/<img\b[^>]* src="(\/images\/products\/wp-17-[a-f0-9]+\.webp)"/)?.[1];
    assert.ok(albumSrc && readFileSync("out" + albumSrc).equals(galleryImage), "Export the original WooCommerce album photo");
    assert.equal(productHero.match(/<details name="product-purchase"/g)?.length, 3);
    assert.match(productHero, /href="\/lien-he\/\?hat=robusta&amp;sp=17#footer-consultation-title"[\s\S]*Nhận báo giá sỉ[\s\S]*CMS Giá theo sản lượng[\s\S]*href="\/lien-he\/\?hat=robusta&amp;sp=17&amp;mau-thu=1#footer-consultation-title"[\s\S]*CMS Thử hạt/);
    assert.match(productHero, /data-product-price="true"[\s\S]*123\.000 ₫[\s\S]*Khối lượng[\s\S]*aria-label="Số lượng"[\s\S]*data-product-add[\s\S]*Mua ngay/);
    assert.match(productHero, /data-product-purchase-bar[\s\S]*data-purchase-notices[\s\S]*CMS Giao hàng từ 645\.000 ₫[\s\S]*CMS Ưu đãi[\s\S]*<dialog\b[\s\S]*CMS xác nhận COD trước khi giao[\s\S]*<\/dialog>[\s\S]*data-product-add/);
    assert.doesNotMatch(productHero, /CMS Về hạt|product-details-title/);
    const actions = productHero.match(/<button\b[^>]*data-product-(?:add|buy)[^>]*>[\s\S]*?<\/button>/g);
    assert.equal(actions?.length, 2);
    for (const action of actions) assert.doesNotMatch(action, /<svg|aria-haspopup="dialog"/);
    assert.doesNotMatch(productHero, /purchase-dialog|name="product-weight"|href="\/san-pham\/ca-phe-bien-the\//);
    const variableHtml = readFileSync(`out/san-pham/${variableProduct.slug}/index.html`, "utf8");
    const fallbackGallery = variableHtml.match(/<ul\b[^>]*data-product-gallery[^>]*>[\s\S]*?<\/ul>/)?.[0];
    assert.equal(fallbackGallery?.match(/<img\b/g)?.length, 1);
    assert.match(fallbackGallery, /src="\/images\/coffee\/sun-dried-coffee-cherries\.webp"/);
    assert.match(variableHtml, /type="radio"[^>]*name="product-weight"[^>]*value="102"[\s\S]*500 g<small>Tạm hết hàng<\/small><\/span>/);
    const radios = [...variableHtml.matchAll(/<input type="radio"[^>]*name="product-weight"[^>]*>/g)].map(match => match[0]);
    assert.equal(radios.length, 2);
    const inStock = radios.find(tag => tag.includes('value="101"'));
    const outOfStock = radios.find(tag => tag.includes('value="102"'));
    assert.ok(inStock?.includes('checked=""') && !inStock.includes('disabled=""'), "200 g remains selectable");
    assert.ok(outOfStock?.includes('disabled=""'), "500 g is disabled");
    assert.doesNotMatch(variableHtml, /id="purchase-dialog"|name="size"/);
    assert.match(variableHtml, /<dd>200 g, 500 g<\/dd>/);
    const productInformation = productHtml.match(/<section[^>]*data-product-information[\s\S]*?<\/section>/)?.[0];
    assert.ok(productInformation);
    assert.match(productInformation, /<h2\b[^>]*id="product-information-title"[^>]*>Mô tả sản phẩm<\/h2>/);
    assert.doesNotMatch(productHero, /Thông số sản phẩm|Thông tin sản phẩm/);
    assert.ok(productHtml.indexOf(productInformation) > productHtml.indexOf("data-product-purchase-bar"));
    assert.doesNotMatch(productInformation, /CMS Chi tiết cà phê/);
    assert.match(productInformation, /data-product-description[\s\S]*<h2>Cách pha<\/h2><p>Thử với <strong>phin<\/strong>\.<\/p>/);
    assert.doesNotMatch(productInformation, /<details/);
    const inlinePhoto = productInformation.match(/<img src="(\/images\/products\/wp-17-[a-f0-9]+\.webp)" alt="Phin cà phê" width="\d+" height="\d+" loading="lazy"/)?.[1];
    assert.ok(inlinePhoto && existsSync(`out${inlinePhoto}`), "Product description images must be copied into the static export");
    assert.match(productHtml, /data-section="faq"[\s\S]*id="product-faq-returns-question"[\s\S]*CMS Hỗ trợ đổi trả[\s\S]*CMS liên hệ khi nhận hàng có vấn đề\./);
    assert.match(productHero, /CMS phí 27\.500 ₫ cho đơn dưới 645\.000 ₫/);
    assert.ok(productHtml.includes("BEST SELLER") || readFileSync("out/san-pham/index.html", "utf8").includes("BEST SELLER"));
    assert.ok(!productHtml.includes("UNSAFE_CATALOG_SCRIPT") && !productHtml.includes(`127.0.0.1:${port}`), "No unsafe content or CMS assets may reach HTML");
    assert.equal(hits.filter(route => route === "/wc/store/v1/products").length, 2, "Only the prebuild may fetch the catalog and its variations");
    assert.equal(hits.filter(route => route === "/fixture-product.webp").length, 1, "Images are mirrored once during prebuild");
    assert.equal(hits.filter(route => route === "/fixture-description.webp").length, 1, "Inline product images are mirrored during prebuild");
    const listing = readFileSync("out/san-pham/index.html", "utf8");
    const cards = [...listing.matchAll(/<a\b[^>]*data-product-card[^>]*>[\s\S]*?<\/a>/g)];
    assert.equal(cards.length, 2);
    for (const [card] of cards) {
        assert.match(card, /data-product-details[\s\S]*Cà phê build[\s\S]*Đậm &amp; thơm\.[\s\S]*123\.000/);
        assert.doesNotMatch(card, /Lâm Đồng, Việt Nam/);
    }
    assert.match(listing, /id="bo-suu-tap"[\s\S]*?<\/section><section[^>]*aria-labelledby="coffee-ritual-title"/);
    assert.doesNotMatch(listing, /journey-title|Hành trình CMS đã bỏ/);
    assert.ok(listing.includes("CMS Trang sản phẩm") && listing.includes("CMS SEO Sản phẩm") && listing.includes("Mô tả SEO từ WordPress"), "Page copy and Yoast must be present in exported HTML");
    assert.ok(!listing.includes("cms.example"), "CMS canonical must not override the public frontend");
    assert.match(listing, /name="robots" content="noindex, nofollow(?:, [^"]+)?"/, "Frontend indexing remains disabled");
    for (const [name, id] of Object.entries(pageIds)) assert.equal(hits.filter(route => route === `/wp/v2/pages/${id}`).length, name === "site" ? 0 : 1, "Only editorial Pages are fetched during prebuild");
    const home = readFileSync("out/index.html", "utf8");
    const contact = readFileSync("out/lien-he/index.html", "utf8");
    const wholesale = readFileSync("out/cung-cap/index.html", "utf8");
    const about = readFileSync("out/ve-chung-toi/index.html", "utf8");
    assert.match(home, /CMS Quyền lợi/);
    assert.match(home, /CMS phí 27\.500 ₫ cho đơn dưới 645\.000 ₫/);
    assert.doesNotMatch(home, /Tiêu đề thanh CMS đã bỏ|Dòng giới thiệu CMS đã bỏ/);
    assert.doesNotMatch(about, /Dòng nguồn gốc CMS đã bỏ|Đoạn văn CMS đã bỏ khỏi divider|overlapPhoto|leftPhotos|rightPhotos|widePhoto|Trò chuyện cùng Là Vườn/);
    assert.doesNotMatch(about, /Hẹn nhau một tách/);
    assert.match(about, /aria-labelledby="about-values-title"[\s\S]*aria-labelledby="about-origin-title"[\s\S]*aria-labelledby="about-intro-title"/);
    assert.match(about, /Soạn tin nhắn Zalo/);
    assert.match(home, /property="og:image" content="https:\/\/lavuon\.cafe\/images\/pages\//);
    for (const html of [home, contact, wholesale]) assert.match(html, /CMS Địa chỉ chung/);
    for (const html of [home, contact, wholesale, about]) {
        const consultationRegion = html === contact ? html.match(/<main\b[\s\S]*?<\/main>/) : html.match(/<footer data-site-footer="true"[\s\S]*?<\/footer>/);
        assert.match(consultationRegion?.[0] ?? "", /id="footer-consultation-title"[^>]*>CMS Liên hệ toàn site<\/h2>[\s\S]*?<form\b/);
        assert.doesNotMatch(html, /data-site-contact="true"/);
    }
    assert.equal((contact.match(/<form\b/g) ?? []).length, 1);
    assert.match(contact, /mailto:hello@lavuon\.example/);
    assert.doesNotMatch(contact, /mailto:ipsum@example\.com/);
    assert.match(wholesale, /CMS Bán sỉ/);
    assert.match(wholesale, /id="wholesale-benefits-title"[^>]*>CMS Lợi ích hợp tác<\/h2>[\s\S]*id="wholesale-process-title"[\s\S]*id="wholesale-standards-title"[\s\S]*id="wholesale-faq-title"/);
    const standardsTitle = wholesale.match(/<h2 id="wholesale-standards-title"[^>]*>(.*?)<\/h2>/)?.[1];
    assert.equal(standardsTitle, pageFields.wholesale.fields.wholesale_standards_title.default);
    for (const html of [productHtml, wholesale, readFileSync("out/faq/index.html", "utf8")]) {
        assert.match(html, /CMS giao hàng 27\.500 ₫, miễn phí từ 645\.000 ₫/);
    }
    console.log("CMS fixture static export passed in isolation.");
} finally {
    process.chdir(project);
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(fixture, { recursive: true, force: true, maxRetries: 3 });
}
