import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { generatePages, pageFields, pageImageFields, retryDelay } from "../scripts/generate-pages.mjs";
import { importTypeScript, typeScriptModuleURL } from "../scripts/lib/import-typescript.mjs";

test("Retry-After respects seconds and HTTP dates without bypassing the minimum backoff", () => {
    const now = Date.UTC(2026, 11, 1);
    assert.equal(retryDelay("3", 1, now), 3000);
    assert.equal(retryDelay(new Date(now + 5000).toUTCString(), 2, now), 5000);
    for (const value of ["0", null, "invalid", new Date(now - 1000).toUTCString()]) {
        assert.equal(retryDelay(value, 2, now), 500);
    }
});

function fixture() {
    return Object.fromEntries(Object.values(pageFields).filter(config => config.id).map(config => [config.id, {
        id: config.id, status: "publish",
        acf: Object.fromEntries(Object.entries(config.fields).map(([key, field]) => [key, field.default])),
        yoast_head_json: { title: `${config.title} | Là Vườn Coffee`, description: "Mô tả &amp; cà phê", canonical: "https://cms.example/", robots: { index: "noindex" } },
    }]));
}

test("WooCommerce shipping settings override older ACF fields, including a custom fixed fee", async () => {
    const directory = await mkdtemp(join(tmpdir(), "coffee-fees-"));
    const root = pathToFileURL(`${directory}/`);
    const pages = fixture();
    const storefront = {
        version: 2, threshold: 600000, shippingFee: 24000,
        faq: [
            { id: "q25", topic: "dat-hang", question: "Phí giao hàng?", answer: "Phí {shipping_fee}, miễn phí từ {free_shipping}." },
            { id: "q29", topic: "dat-hang", question: "Đổi trả?", answer: "Test" },
        ],
        selection: { wholesale: [], products: [] },
    };
    const send = async url => {
        const path = new URL(url).pathname;
        if (path === "/wp-json/") return Response.json({ site_icon: 0 });
        if (path.endsWith("/site-settings")) return Response.json({
            fields: { ...Object.fromEntries(Object.entries(pageFields.site.fields).map(([key, field]) => [key, field.default])),
                ...pages[pageFields.home.id].acf },
            images: {}, seo: { name: "Test", description: "Test" }, storefront,
        });
        return Response.json(pages[Number(path.split("/").pop())]);
    };
    try {
        const sync = () => generatePages({ root, baseUrl: "https://cms.example/wp-json/", fetch: send, env: { WORDPRESS_SITE_SETTINGS: "true" } });
        await sync();
        const data = await readFile(new URL("src/data/page-content.ts", root), "utf8");
        assert.match(data, /"home_free_shipping_threshold": 600000/);
        assert.match(data, /"home_shipping_fee": 24000/);
        assert(data.includes(storefront.faq[0].answer), "sync must preserve shipping placeholders in the FAQ library");
        storefront.shippingFee = -1;
        await assert.rejects(sync);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("page copy and Yoast change only on sync; invalid CMS data preserves the complete snapshot", async () => {
    const directory = await mkdtemp(join(tmpdir(), "coffee-pages-"));
    const root = pathToFileURL(`${directory}/`);
    const pages = fixture();
    const hits = [];
    const send = async url => {
        if (new URL(url).pathname === "/wp-json/") return Response.json({ site_icon: 0 });
        hits.push(String(url));
        return Response.json(pages[Number(new URL(url).pathname.split("/").pop())]);
    };
    const options = { root, baseUrl: "https://cms.example/wp-json/", fetch: send, env: {} };
    try {
        const story = pages[pageFields.story.id].acf;
        for (const key of Object.keys(story)) {
            if (key.startsWith("story_step_")) delete story[key];
        }
        story.story_step_2_title = "Đợi quả chín";
        story.story_step_dispatch_title = "Soạn đơn và giao hàng";
        story.story_strong_1 = "3–4";
        story.story_span_2 = "lượt hái theo độ chín của quả";
        pages[pageFields.products.id].acf.products_h1_1 = '<script>UNSAFE()</script>Hương vị &amp; Vườn';
        delete pages[pageFields.products.id].acf.products_returns_title;
        pages[pageFields.products.id].acf.products_details_title = "Tiêu đề thông số đã bỏ";
        pages[pageFields.products.id].acf.products_info_title = "Tiêu đề mô tả đã bỏ";
        pages[pageFields.products.id].acf.products_title_1 = "Field cũ của hành trình đã bỏ";
        delete pages[pageFields.home.id].acf.home_shipping_fee;
        delete pages[pageFields.contact.id].acf.contact_message_label;
        pages[pageFields.contact.id].acf.contact_intro_1 = "Để chọn hạt, hãy kể Vườn nghe bạn uống đen hay thêm sữa và dùng dụng cụ gì.";
        pages[pageFields.contact.id].acf.contact_email_1 = "contact@legacy.example";
        pages[pageFields.contact.id].acf.contact_address_1 = "Địa chỉ nguồn cũ";
        await generatePages(options);
        const file = new URL("src/data/page-content.ts", root);
        const first = await readFile(file, "utf8");
        assert.match(first, /"home_shipping_fee": 30000/);
        assert.match(first, /"contact_message_label": "Nội dung"/);
        assert(first.includes(pageFields.contact.fields.contact_intro_1.default));
        assert.equal(first.match(/"story_step_[a-z]+_description":/g)?.length, 7);
        assert.match(first, /"story_step_brew_title": "Pha và thưởng thức"/);
        assert.doesNotMatch(first, /story_strong_1|story_span_2|story_step_2_title|story_step_dispatch_title/);
        assert.match(first, /"site_email": "contact@legacy\.example"/);
        assert.match(first, /"site_address_1": "Địa chỉ nguồn cũ"/);
        assert.match(first, /"products_returns_title": "Đổi trả và hỗ trợ"/);
        assert.match(first, /home_benefits_details/);
        assert.doesNotMatch(first, /home_benefits_label|about_eyebrow_4|products_title_1|products_details_title|products_info_title|contact_email_1|contact_address_1/);
        assert.match(first, /Hương vị & Vườn/);
        assert.doesNotMatch(first, /UNSAFE|cms\.example|noindex/);
        assert.equal(hits.length, 6);
        pages[pageFields.products.id].acf.products_h1_1 = "Nội dung mới";
        assert.equal(await readFile(file, "utf8"), first);
        await generatePages(options);
        assert.match(await readFile(file, "utf8"), /Nội dung mới/);
        const valid = await readFile(file, "utf8");
        delete pages[pageFields.faq.id].acf.faq_h1_1;
        await assert.rejects(generatePages(options), /Missing or invalid field/);
        assert.equal(await readFile(file, "utf8"), valid);
        pages[pageFields.faq.id].acf.faq_h1_1 = ""; // Intentional empty copy is supported.
        pages[pageFields.contact.id].acf.contact_email_1 = "bad-email";
        await assert.rejects(generatePages(options), /Invalid contact email/);
        assert.equal(await readFile(file, "utf8"), valid);
        pages[pageFields.contact.id].acf.contact_email_1 = "contact@example.com";
        delete pages[pageFields.faq.id].yoast_head_json;
        await assert.rejects(generatePages(options), /Missing SEO or WordPress title/);
        assert.equal(await readFile(file, "utf8"), valid);
        pages[pageFields.faq.id].title = { rendered: "Tiêu đề WordPress" };
        pages[pageFields.faq.id].excerpt = { rendered: "Mô tả WordPress" };
        await generatePages(options);
        const current = await readFile(file, "utf8");
        assert.match(current, /"title": "Tiêu đề WordPress"/);
        assert.match(current, /"description": "Mô tả WordPress"/);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("metadata uses page Yoast text with the public frontend canonical", async () => {
    const { createMetadata } = await importTypeScript(new URL("../src/lib/metadata.ts", import.meta.url), {
        "@/data/page-images": typeScriptModuleURL(new URL("../src/data/page-images.ts", import.meta.url)),
        "@/lib/database": `data:text/javascript,export const database=${encodeURIComponent(JSON.stringify({ site: { url: "https://lavuon.cafe", name: "Là Vườn Coffee", title: "Fallback", description: "Fallback", language: "vi", locale: "vi_VN", keywords: [] } }))}`,
        "@/data/seo": `data:text/javascript,export const getSeo=path=>pageSeo[path];export const defaultShareImage="/default.webp";export const siteSeo={};export const pageSeo=${encodeURIComponent(JSON.stringify({ "/san-pham/": { title: "Yoast title", description: "Yoast description", ogTitle: "Social title", image: "/product-list.webp", twitterCreator: "@lavuon", ogLocale: "vi_VN", canonical: "https://lavuon.cafe/san-pham/" } }))}`,
    });
    const metadata = createMetadata({ path: "/san-pham/", title: "Old title" });
    assert.equal(metadata.title, "Yoast title");
    assert.equal(metadata.description, "Yoast description");
    assert.equal(metadata.alternates.canonical, "https://lavuon.cafe/san-pham/");
    assert.equal(metadata.openGraph.title, "Social title");
    assert.equal(metadata.twitter.title, "Yoast title");
    assert.equal(metadata.twitter.creator, "@lavuon");
    assert.deepEqual(metadata.openGraph.images, [{ url: "https://lavuon.cafe/product-list.webp", alt: "Yoast title" }]);
    assert.deepEqual(createMetadata().openGraph.images, [{ url: "https://lavuon.cafe/default.webp", alt: "Fallback" }]);
    assert.equal(metadata.robots.index, false);
    assert.equal(metadata.robots.follow, false);
});

test("page image selections are mirrored locally at build time and invalid media preserves the snapshot", async t => {
    const directory = await mkdtemp(join(tmpdir(), "coffee-page-images-"));
    t.after(() => rm(directory, { recursive: true, force: true }));
    const root = pathToFileURL(`${directory}/`);
    const pages = fixture();
    const key = Object.keys(pageImageFields.about)[0];
    pages[pageFields.about.id].acf[key] = 501;
    pages[pageFields.home.id].acf.home_video_hero = 502;
    const bytes = await readFile(new URL("../public/images/products/trung-toan-robusta-200g.webp", import.meta.url));
    const video = await readFile(new URL("../public/videos/coffee/coffee-cherry-sorting-hero.mp4", import.meta.url));
    let mediaUrl = "https://cms.example/photo.webp";
    let mime = "image/webp";
    let image = bytes;
    let timedOut = false;
    let limited = false;
    const hits = [];
    const options = { root, baseUrl: "https://cms.example/wp-json/", env: {}, fetch: async (input, init) => {
        const url = new URL(input);
        hits.push(url.pathname);
        assert.equal(init.redirect, "error");
        if (url.pathname === "/wp-json/") return Response.json({});
        if (url.pathname === "/photo.webp") {
            if (limited) return new Response(null, { status: 429, headers: { "Retry-After": "60" } });
            if (!timedOut) {
                timedOut = true;
                throw new DOMException("The request timed out", "TimeoutError");
            }
            return new Response(image, { headers: { "Content-Type": mime } });
        }
        if (url.pathname.endsWith("/media/501")) return Response.json({ id: 501, slug: "photo", source_url: mediaUrl, alt_text: "Vườn &amp; hạt", title: { rendered: "Photo" } });
        if (url.pathname === "/hero.mp4") return new Response(video, { headers: { "Content-Type": "video/mp4" } });
        if (url.pathname.endsWith("/media/502")) return Response.json({ id: 502, slug: "hero", source_url: "https://cms.example/hero.mp4", alt_text: "", title: { rendered: "Hero" } });
        return Response.json(pages[Number(url.pathname.split("/").pop())]);
    } };
    await generatePages(options);
    const file = new URL("src/data/page-images.ts", root);
    const valid = await readFile(file, "utf8");
    assert.doesNotMatch(valid, /cms\.example/);
    assert.match(valid, /Vườn & hạt/);
    const src = valid.match(/\/images\/pages\/wp-501-[a-f0-9]+\.webp/)[0];
    assert((await readFile(new URL(`public${src}`, root))).length > 0);
    const videoSrc = valid.match(/\/videos\/pages\/wp-502-[a-f0-9]+\.mp4/)[0];
    assert.equal((await readFile(new URL(`public${videoSrc}`, root))).length, video.length);
    assert.equal(hits.filter(path => path === "/photo.webp").length, 2);
    limited = true;
    await assert.rejects(generatePages(options), /HTTP 429/);
    assert.equal(hits.filter(path => path === "/photo.webp").length, 3);
    limited = false;
    for (const badUrl of ["https://evil.example/private", "http://169.254.169.254/private"]) {
        mediaUrl = badUrl;
        await assert.rejects(generatePages(options), /Untrusted image origin/);
        assert.equal(await readFile(file, "utf8"), valid);
    }
    mediaUrl = "https://cms.example/photo.webp";
    mime = "image/svg+xml";
    await assert.rejects(generatePages(options), /Invalid image content type/);
    mime = "image/webp";
    image = Buffer.alloc(10 * 1024 * 1024 + 1);
    await assert.rejects(generatePages(options), /exceeds 10 MB/);
    image = bytes;
    pages[pageFields.about.id].acf[key] = "https://cms.example/photo.webp";
    await assert.rejects(generatePages(options), /Invalid image attachment ID/);
    assert.equal(await readFile(file, "utf8"), valid);
});
