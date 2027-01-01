import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const styles = new Proxy({}, { get: (_, name) => name });
const Link = ({ children, ...props }) => React.createElement("a", { ...props, prefetch: undefined }, children);
const Pass = ({ children }) => children;
const modules = {
    "@/components/seo/json-ld": { BreadcrumbSchema: () => null },
    "@/components/ui/Toast": { useToast: () => () => {} },
    "@/app/faq/FaqContent": { FaqItem: Pass },
    "@/lib/analytics": { measure() {}, commerceEvent() {} },
    "@/lib/analytics": { measure() {}, commerceEvent() {}, orderMeasurement() {} },
    "@/components/ui/AnalyticsConsent": { PrivacyOptions: () => null },
    react: React,
    "react/jsx-runtime": jsxRuntime,
    "next/link": { default: Link, __esModule: true },
    "next/image": { default: (props) => React.createElement("img", { ...props, priority: undefined }), __esModule: true },
    "next/navigation": { usePathname: () => "/" },
    "lenis/react": { useLenis: () => undefined },
    "@/lib/smooth-scroll": { getSmoothScroll: () => undefined },
    "@/lib/enhance-when-visible": { enhanceWhenVisible: () => () => {} },
    "@/lib/utils": { cn: (...names) => names.filter(Boolean).join(" ") },
    "@/lib/image-load-reveal": { revealLoadedImage() {} },
    "@/data/image-placeholders.json": JSON.parse(readFileSync("src/data/image-placeholders.json", "utf8")),
    "@/data/responsive-images.json": JSON.parse(readFileSync("src/data/responsive-images.json", "utf8")),
    "@/lib/database": { database: { site: { name: "Là Vườn Coffee" }, header: { href: "/", ariaLabel: "Là Vườn", headerItems: [{ href: "/san-pham/", ariaLabel: "Sản phẩm" }] } } },
    "@/lib/native-motion": { observeScroll: () => () => {} },
    "@/lib/scroll-viewport": { getScrollViewportHeight: () => 800 },
    "@/data/contact": { ZALO_PHONE: "0356597539", ZALO_URL: "https://zalo.me/0356597539", PHONE_HREF: "tel:0356597539", CONTACT_ADDRESS: ["Lorem ipsum dolor sit amet", "Consectetur adipiscing elit"], CONTACT_EMAIL: "lorem@example.com" },
    "@/components/ui/ScribbleText": { ScribbleText: { Root: Pass, Item: ({ href, text }) => React.createElement("a", { href }, text) } },
    "@/components/commerce/CartLink": { CartLink: () => React.createElement("a", { href: "/thanh-toan/" }, "Giỏ hàng") },
    "@/components/commerce/cart-drawer": { openCartDrawer() {} },
    "./cart-drawer": { openCartDrawer() {} },
    "@/components/ui/EditorialReveal": {
        EditorialReveal: ({ as, children, step, ...props }) => as ? React.createElement(as, { ...props, "data-editorial-reveal": true, "data-reveal-step": step }, children) : children,
        RevealLink: Link,
        RevealLine: () => null,
    },
    "./Chevron": { ChevronDownIcon: () => React.createElement("svg") },
};
modules["@/lib/database"].database.site.url = "https://lavuon.cafe";
modules["@/lib/site-config"] = { siteConfig: modules["@/lib/database"].database };
modules["@/data/page-content"] = load("src/data/page-content.ts");
modules["@/data/page-images"] = load("src/data/page-images.ts");
modules["@/data/products"] = load("src/data/products.ts");
modules["@/lib/wholesale"] = load("src/lib/wholesale.ts");
modules["@/components/sections/home-page/BenefitsSection"] = { BenefitsSection: () => null };
modules["@/lib/product-url"] = load("src/lib/product-url.ts");
modules["@/lib/commerce"] = load("src/lib/commerce.ts", { "../data/products": load("src/data/products.ts") });
modules["@/lib/checkout-config"] = load("src/lib/checkout-config.ts", { "../data/page-content": modules["@/data/page-content"] });
modules["@/lib/shipping-copy"] = load("src/lib/shipping-copy.ts");
modules["@/lib/product-copy"] = load("src/lib/product-copy.ts");
modules["@/data/faq"] = load("src/data/faq.ts", { "./page-content": modules["@/data/page-content"] });
modules["@/components/ui/useButtonFeedback"] = load("src/components/ui/useButtonFeedback.ts");

function load(file, overrides = {}, globals = {}) {
    const compiled = ts.transpileModule(readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    const exports = {};
    vm.runInNewContext(compiled, {
        exports, URL, URLSearchParams,
        ...globals,
        require(name) {
            if (name === "react-dom") return { preload() {} };
            if (name === "./SelectField") return load("src/components/ui/SelectField.tsx", overrides, globals);
            if (name.endsWith("/Chevron")) return load("src/components/ui/Chevron.tsx", overrides, globals);
            if (name.endsWith(".css")) return { default: styles, __esModule: true };
            if (name in overrides) return overrides[name];
            if (name === "./RollingLabel") return load("src/components/ui/RollingLabel.tsx", overrides, globals);
            if (name in modules) return modules[name];
            if (name === "@/components/ui/SkeletonImage") return load("src/components/ui/SkeletonImage.tsx", overrides, globals);
            if (name === "@/components/commerce/ProductCard") return load("src/components/commerce/ProductCard.tsx", overrides, globals);
            if (name === "@/lib/scroll-lock") return load("src/lib/scroll-lock.ts", overrides, globals);
            if (name === "./smooth-scroll") return overrides["@/lib/smooth-scroll"] ?? modules["@/lib/smooth-scroll"];
            if (name === "@/components/ui/useEnhancedDisclosure") return load("src/components/ui/useEnhancedDisclosure.ts", overrides, globals);
            if (name === "@/components/layout/BrandIntro") return load("src/components/layout/BrandIntro.tsx", overrides, globals);
            if (name === "./SiteMenu") return load("src/components/layout/SiteMenu.tsx", overrides, globals);
            throw new Error(`Unexpected import: ${name}`);
        },
    });
    return exports;
}

test("server header has a native menu, centered wordmark and cart without a Zalo header button", () => {
    const { SiteHeader } = load("src/components/layout/SiteHeader.tsx");
    const html = renderToStaticMarkup(React.createElement(SiteHeader));
    assert.match(html, /<header[^>]*data-scroll-hidden="false"[^>]*class="header"/);
    assert.doesNotMatch(html, /data-site-notice|Đóng thông báo/);
    assert.doesNotMatch(html, /data-scroll-ready/);
    assert.match(html, /<details[^>]*class="menu"[^>]*><summary/);
    const menu = html.slice(html.indexOf("<details"), html.indexOf("</details>"));
    assert.equal((menu.match(/href="\/san-pham\/"/g) ?? []).length, 1);
    assert.equal((menu.match(/href="\/faq\/"/g) ?? []).length, 1);
    assert.match(menu, /href="\/faq\/"[^>]*>Câu hỏi thường gặp<\/a>/);
    assert.doesNotMatch(menu, /<div[^>]*class="panel"[^>]*aria-hidden="true"|<a[^>]*tabindex="-1"/);
    assert(!html.includes("Điều hướng nhanh") && !html.includes("VI-VN"));
    assert(html.includes('class="toggleLabel">Menu</span>'));
    assert(html.includes('data-menu-close="true"'));
    assert.match(html, /class="logo"/);
    assert(!html.includes("data-page-reveal-logo"));
    assert(!menu.includes("zalo.me") && !menu.includes("tel:") && !menu.includes("facebook.com"));
    assert(!html.slice(html.indexOf('class="actions"')).includes("zalo.me"));

    const { siteConfig } = modules["@/lib/site-config"];
    const { SiteHeader: HeaderWithoutProducts } = load("src/components/layout/SiteHeader.tsx", {
        "@/lib/site-config": { siteConfig: { ...siteConfig, header: { ...siteConfig.header, headerItems: [] } } },
    });
    const fallback = renderToStaticMarkup(React.createElement(HeaderWithoutProducts));
    assert.equal((fallback.match(/href="\/san-pham\/"/g) ?? []).length, 1);
    assert.match(fallback, /href="\/san-pham\/"[^>]*>Tất cả sản phẩm<\/a>/);
});

function renderHome(products = load("src/data/products.ts").products) {
    const { ImmersivePage } = load("src/components/layout/ImmersivePage.tsx", { "@/lib/native-motion": {} });
    const { HomeImmersivePage } = load("src/components/sections/home-page/HomeImmersivePage.tsx", {
        "@/components/layout/ImmersivePage": { ImmersivePage },
    });
    const editorial = load("src/app/ve-chung-toi/EditorialHero.tsx", {
        "@/components/layout/ImmersivePage": { ImmersivePage },
        "@/components/ui/ImageReveal": { ImageReveal: Pass },
        "@/components/ui/SkeletonImage": { SkeletonImage: ({ src, alt }) => React.createElement("img", { src, alt }) },
    });
    const experience = load("src/components/experience/CoffeeBagExperience.tsx", {
        "./CoffeeParallaxScene": { CoffeeParallaxScene: () => null },
    });
    const featured = load("src/components/sections/home-page/FeaturedProductsSection.tsx", {
        "@/data/products": { products },
        "@/lib/commerce": { ...modules["@/lib/commerce"], formatListingPrice: value => `${value} vnđ` },
        "@/components/ui/SkeletonImage": { SkeletonImage: ({ src, alt }) => React.createElement("img", { src, alt }) },
    });
    const opening = load("src/app/HomeOpeningSections.tsx", {
        "./ve-chung-toi/EditorialHero": editorial, "@/components/sections/home-page": featured,
    });
    const processGallery = load("src/components/sections/home-page/ProcessGallerySection.tsx", {
        "@/components/ui/ImageReveal": { ImageReveal: Pass },
        "@/components/ui/SkeletonImage": { SkeletonImage: ({ src, alt }) => React.createElement("img", { src, alt }) },
    });
    const { default: HomePage } = load("src/app/page.tsx", {
        "@/components/experience/CoffeeBagExperience": experience,
        "@/components/sections/home-page/BenefitsSection": load("src/components/sections/home-page/BenefitsSection.tsx"),
        "@/components/sections/home-page/CoffeeOriginSection": { CoffeeOriginSection: () => React.createElement("section", { "data-coffee-origin": true }) },
        "@/components/sections/home-page/ProcessGallerySection": processGallery,
        "@/components/sections/home-page": { HomeImmersivePage, ...featured },
        "@/components/ui/Button": { Button: Link },
        "@/lib/metadata": { createMetadata: () => ({}) },
        "./HomeOpeningSections": opening,
    });
    return renderToStaticMarkup(React.createElement(HomePage));
}

test("home keeps its poster/video and owns the three-line brand outside the header", () => {
    const html = renderHome();
    assert(html.includes('data-hero-media="true"'));
    assert(html.includes(`poster="${modules["@/data/page-images"].homeImages.home_image_coffee_cherry_sorting_hero_poster}"`));
    assert(!html.includes(".mp4"));
    assert(!html.includes("data-hero-title-line"));
    assert(!html.includes("heroTitle"));
    assert.match(html, /data-hero-content="true"[^>]*class="heroContent"/);
    assert.match(html, /data-hero-media="true"[^>]*class="heroMedia shadedMedia"/);
    assert(!html.includes("data-coffee-origin"));
    assert.match(html, /data-hero="[\s\S]*data-home-benefits="[\s\S]*id="about-everyday-title"[\s\S]*data-product-card[\s\S]*storyDivider[\s\S]*data-section-text-split[\s\S]*data-section-four-images[\s\S]*data-process-gallery/);
    assert.doesNotMatch(html, /Mang một chút Vườn về nhà/);
    const journey = html.match(/<section[^>]*aria-labelledby="home-journey-title"[\s\S]*?<\/section>/)?.[0] ?? "";
    assert.match(journey, /<header[^>]*data-section-text-split[^>]*>[\s\S]*id="home-journey-title"[\s\S]*<\/header><div[^>]*data-section-four-images[^>]*data-image-reveal-sequence[^>]*role="group"[^>]*aria-label=/);
    assert.equal((journey.match(/<figure\b/g) ?? []).length, 4);
    assert.equal((journey.match(/<figcaption\b[^>]*data-editorial-reveal[^>]*><h3\b/g) ?? []).length, 4);
    const processing = html.match(/<section[^>]*data-section="coffee-processing"[\s\S]*?<\/section>/)?.[0] ?? "";
    assert.match(processing, /^<section[^>]*data-image-reveal-skip="true"/);
    assert.equal((processing.match(/<img\b/g) ?? []).length, 6);
    assert.match(processing, /<h3[^>]*data-reveal="words"/);
    assert.match(html, /data-process-gallery[\s\S]*data-coffee-experience/);
    assert(html.includes('data-hero-brand="true"'));
    const hero = html.match(/<section data-hero="true"[\s\S]*?<\/section>/)?.[0] ?? "";
    assert.equal((hero.match(/data-brand-line="true"/g) ?? []).length, 3);
    assert.match(hero, /aria-labelledby="home-title"[\s\S]*<h1[^>]*id="home-title"[^>]*>Chậm một chút, đậm một ngày\.<\/h1>/);
    assert.match(hero, /<a[^>]*href="\/san-pham\/"[^>]*>Khám phá cà phê<\/a>/);
    assert.doesNotMatch(hero, /data-hero-video-control/);
    assert.equal((html.match(/>Khám phá cà phê<\/a>/g) ?? []).length, 1);
    assert.match(html, /<div data-page="home" class="pageFrame">/);
    assert.deepEqual([...html.matchAll(/[\s]data-section="([^"]+)"/g)].map(([, name]) => name), [
        "hero", "benefits", "coffee-intro", "coffee-journey", "coffee-processing",
    ]);
    const levels = [...html.matchAll(/<h([1-6])\b/g)].map(([, level]) => Number(level));
    assert.equal(levels.filter(level => level === 1).length, 1);
    assert(levels.every((level, index) => index === 0 || level <= levels[index - 1] + 1));
});

test("home places four products and a catalog link between the introduction and journey", () => {
    const products = load("src/data/products.ts").products;
    const html = renderHome([...products, { ...products[0], slug: "extra-product" }]);
    const section = html.slice(html.indexOf("featuredShelf"), html.indexOf("home-journey-title"));
    assert.match(section, /<ul[^>]*role="list"[^>]*data-editorial-reveal[^>]*><li\b/);
    assert.equal((section.match(/<li\b/g) ?? []).length, 4);
    assert.equal((section.match(/href="\/san-pham\/?"/g) ?? []).length, 1);
    assert.match(section.slice(section.lastIndexOf("</ul>")), /href="\/san-pham\/?"/);
    assert.doesNotMatch(html, /Bầu ơi thương lấy bí cùng|khác giống|chung một giàn|extra-product/);
});

test("catalog and featured products group each complete card for reveal", () => {
    const catalog = load("src/data/products.ts");
    const imports = {
        "@/data/products": catalog,
        "@/lib/commerce": { ...modules["@/lib/commerce"], formatListingPrice: value => `${value} vnđ` },
        "@/lib/metadata": { createMetadata: () => ({}) },
        "@/components/seo/json-ld": { BreadcrumbSchema: () => null, JsonLd: () => null },
        "@/components/ui/ImageReveal": { ImageReveal: Pass },
        "@/components/ui/SkeletonImage": { SkeletonImage: ({ src, alt }) => React.createElement("img", { src, alt }) },
    };
    for (const [file, name, tag] of [
        ["src/app/san-pham/page.tsx", "default", "li"],
        ["src/components/sections/home-page/FeaturedProductsSection.tsx", "FeaturedProductsSection", "li"],
    ]) {
        const Component = load(file, imports)[name];
        const html = renderToStaticMarkup(React.createElement(Component));
        const cards = [...html.matchAll(new RegExp(`<${tag}\\b[^>]*data-reveal-wrap="true"[^>]*>([\\s\\S]*?)</${tag}>`, "g"))];
        assert.equal(cards.length, catalog.products.length, file);
        cards.forEach(([, card], index) => {
            assert.equal((card.match(/<a\b/g) ?? []).length, 1, "each card has one link");
            assert.match(card, /data-product-card/);
            assert(card.includes(`href="/san-pham/${catalog.products[index].slug}/"`));
            assert(card.includes("data-product-details"), "image, name and price share the card's step");
        });
    }
});

test("benefits use a labeled strip, empty icon slots and a native modal dialog", () => {
    const { BenefitsSection } = load("src/components/sections/home-page/BenefitsSection.tsx", {
    });
    const html = renderToStaticMarkup(React.createElement(BenefitsSection));
    assert.match(html, /<div[^>]*data-home-benefits[^>]*><ul role="list" aria-label="Quyền lợi khi mua trực tiếp"/);
    assert.doesNotMatch(html, /home-benefits-title|Quyền lợi khi mua trực tiếp:/);
    assert(!html.includes("data-editorial-reveal"));
    assert.equal((html.match(/data-benefit-icon="true" aria-hidden="true" class="icon"><\/span>/g) ?? []).length, 3);
    assert(!html.includes("<img") && !html.includes("<svg"));
    assert.match(html, /<dialog[^>]*id="home-benefits-details"[^>]*aria-labelledby="home-benefits-details-title"[^>]*closedby="any"/);
    assert.equal((html.match(/commandfor="home-benefits-details" command="show-modal"/g) ?? []).length, 3);
    assert.match(html, /<form method="dialog"><button type="submit" autofocus=""/);
    const { homeContent } = modules["@/data/page-content"];
    const shippingCopy = modules["@/lib/shipping-copy"].formatShippingCopy(homeContent.home_benefit_2_description);
    assert(html.includes(renderToStaticMarkup(React.createElement("dd", null, shippingCopy))), "the dialog renders the CMS shipping policy copy");
});

test("header slides independently without animating document or viewport dimensions", () => {
    const header = readFileSync("src/components/layout/SiteHeader.module.css", "utf8");
    const global = readFileSync("src/styles/globals.css", "utf8");
    assert(header.includes('.header:not([data-over-hero]):has(~ main [data-hero-media])'));
    assert(header.includes('translate: 0 -100%'));
    assert(header.includes('details[open], :focus-visible'));
    assert.doesNotMatch(global, /--visible-header-height|--site-header-translate/);
});

test("footer places contact information below navigation and keeps a separate consultation form", () => {
    const button = load("src/components/ui/Button.tsx", { "./RollingLabel": load("src/components/ui/RollingLabel.tsx") });
    const { SiteFooter } = load("src/components/layout/SiteFooter.tsx", {
        "@/components/ui/Button": button,
        "@/components/ui/ContactChannels": load("src/components/ui/ContactChannels.tsx", {
            "@/data/seo": { businessContact: { addressText: "Lâm Hà", mapUrl: "https://www.google.com/maps/", schedule: [] } },
            "@/data/contact": { ...modules["@/data/contact"], ZALO_HANDLE: "/0356597539", FACEBOOK_URL: "#" },
        }),
        "@/components/ui/ContactForm": load("src/components/ui/ContactForm.tsx", {
            "./Button": button,
            "next/navigation": { usePathname: () => "/", useSearchParams: () => new URLSearchParams() },
            "@/lib/wholesale": { wholesaleSelection: () => "" },
            "@/lib/contact-topics": load("src/lib/contact-topics.ts"),
            "@/lib/checkout-turnstile": {},
        }, { process: { env: {} } }),
        "@/components/ui/SkeletonImage": { SkeletonImage: ({ src, alt }) => React.createElement("img", { src, alt }) },
        "@/lib/site-config": load("src/lib/site-config.ts", { "@/data/db.json": JSON.parse(readFileSync("src/data/db.json", "utf8")) }),
    });
    const html = renderToStaticMarkup(React.createElement(SiteFooter));
    const [footer, afterFooter] = html.split("</footer>");
    assert.doesNotMatch(footer, /lavuon-wordmark/);
    const footerLinks = title => {
        const nav = footer.match(new RegExp(`<nav aria-labelledby="${title}"[\\s\\S]*?<\\/nav>`))?.[0] ?? "";
        return [...nav.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);
    };
    const primary = ["/ve-chung-toi/", "/cau-chuyen/", "/san-pham/", "/cung-cap/", "/lien-he/"];
    assert.deepEqual(footerLinks("footer-explore-title"), primary);
    assert.deepEqual(footerLinks("footer-menu-title"), ["/", "/faq/", "/tra-cuu-don-hang/", "/chinh-sach/", "/bao-mat/"]);
    assert.match(footer, /href="\/tra-cuu-don-hang\/">Tra cứu đơn hàng<\/a>/);
    const consultation = footer.match(/<section class="consultation" aria-labelledby="footer-consultation-title">[\s\S]*?<\/section>/)?.[0] ?? "";
    assert.match(consultation, /Cùng Vườn chọn hạt phù hợp\.[\s\S]*?<form[^>]*>[\s\S]*?name="name"[\s\S]*?name="contactInfo"[\s\S]*?Chủ đề liên hệ[\s\S]*?Nhận tư vấn[\s\S]*?<\/form>/);
    assert.match(footer, /<div class="navigationColumn"><nav aria-labelledby="footer-menu-title"[\s\S]*?<\/nav><address[^>]+aria-label="Liên hệ"/);
    assert.match(footer, /© Là Vườn Coffee/);
    assert.doesNotMatch(footer, /Chậm một chút, đậm một ngày/);
    assert.match(footer, /<address[^>]*>[\s\S]*lorem@example\.com[\s\S]*Lâm Hà[\s\S]*href="https:\/\/zalo\.me\/0356597539"[\s\S]*<\/address>/);
    assert.doesNotMatch(html, /data-footer-coffee/);
    assert.doesNotMatch(afterFooter, /<(nav|section|a)\b/);
    assert(!html.includes("data-reveal-pending"));
});

test("shared cart items preserve quantity and removal controls inside checkout and the drawer", () => {
    const { Button } = load("src/components/ui/Button.tsx");
    const { CartItems } = load("src/components/commerce/CartItems.tsx", {
        "@/components/ui/Button": { Button },
        "@/components/ui/LinkMarker": { LinkMarker: () => null },
        "@/lib/commerce": { ...modules["@/lib/commerce"], formatPrice: value => `${value} ₫` },
        "./Quantity": { Quantity: () => null },
        "./useCart": { useCart: () => ({ ready: true, count: 1, items: [{ slug: "coffee", quantity: 1 }], subtotal: 119000, lines: [{ slug: "coffee", quantity: 1, lineTotal: 119000, product: { slug: "coffee", name: "Là Vườn Coffee Robusta", image: "/coffee.webp", priceVnd: 119000, sizeLabel: "200 g" } }] }) },
    });
    const html = renderToStaticMarkup(React.createElement(CartItems));
    assert(html.includes("Là Vườn Coffee Robusta"));
    assert(html.includes('data-cart-item="coffee"'));
    assert(html.includes('aria-label="Xóa Là Vườn Coffee Robusta"'));
    assert.doesNotMatch(html, /type="checkbox"/);
    const drawer = renderToStaticMarkup(React.createElement(CartItems, { onSelect() {} }));
    assert.match(drawer, /type="checkbox" aria-label="Chọn Là Vườn Coffee Robusta · 200 g"[^>]*><\/label><a[^>]+class="itemImage"/);
    assert.doesNotMatch(drawer, /Chọn thanh toán/);
    assert(!html.includes('href="/gio-hang/"'));
});

test("checkout keeps its static entry point when availability is managed by WooCommerce", () => {
    const { default: Page } = load("src/app/thanh-toan/page.tsx", {
        "@/components/commerce/CheckoutPage": { CheckoutPage: () => React.createElement("form", { "data-checkout": true }) },
    });
    assert.match(renderToStaticMarkup(React.createElement(Page)), /data-checkout/);
});

test("header hides when scrolling down from 80% of the stable viewport and tracks the home hero separately", () => {
    for (const pathname of ["/", "/san-pham/ca-phe-robusta-lam-dong/"]) {
        let effect, sync, stopped = false, state, bottom = 900, renders = 0;
        const events = { scrollY: 0, innerHeight: 900 };
        const { SiteHeader } = load("src/components/layout/SiteHeader.tsx", {
            react: { ...React, useRef: value => ({ current: value }), useLayoutEffect: setup => { effect ??= setup; }, useEffect() {}, useState(initial) {
                state = initial;
                return [initial, update => { renders++; state = typeof update === "function" ? update(state) : update; }];
            } },
            "@/components/ui/useEnhancedDisclosure": { useEnhancedDisclosure: () => ({ detailsRef: {}, panelRef: {}, enhanced: false, open: false, nativeOpen: false, setOpen() {} }) },
            "@/lib/native-motion": { observeScroll(update) { sync = update; update(); return () => { stopped = true; }; } },
            "next/navigation": { usePathname: () => pathname },
        }, { document: { documentElement: { scrollHeight: 3000 }, querySelector: selector => selector.includes("hero-media")
            ? (pathname === "/" ? { getBoundingClientRect: () => ({ top: 0, bottom }) } : null)
            : pathname.startsWith("/san-pham/") ? {} : null }, window: events, getComputedStyle: () => ({ fontSize: "16px" }) });
        const tree = SiteHeader();
        tree.props.ref.current = { offsetHeight: 100 };
        const cleanup = effect();
        for (const [scrollY, hidden] of [[200, false], [639, false], [640, true], [700, true], [698, true], [680, false], [700, true], [639, false], [0, false]]) {
            events.scrollY = scrollY;
            sync();
            assert.equal(state.hidden, pathname === "/" && hidden, `at scrollY=${scrollY} on ${pathname}`);
            const previous = renders;
            sync();
            assert.equal(renders, previous, "Unchanged scroll state does not schedule another render");
        }
        assert.equal(state.overHero, pathname === "/");
        if (pathname === "/") {
            for (const scrollY of [0, 80, 81, 80]) {
                events.scrollY = scrollY;
                sync();
                assert.equal(state.blurred, scrollY > 80);
            }
            events.scrollY = 800;
            bottom = 101;
            sync();
            assert.equal(state.overHero, true);
            assert.equal(state.blurred, true);
            bottom = 100;
            sync();
            assert.equal(state.overHero, false);
            assert.equal(state.blurred, false);
        }
        cleanup();
        assert.equal(stopped, true);
    }
});
test("FAQ answers are behind native disclosures rather than JS-only inert panels", () => {
    const { Dropdown } = load("src/components/ui/Dropdown.tsx");
    const { FaqContent } = load("src/app/faq/FaqContent.tsx", { "@/components/ui/Dropdown": { Dropdown } });
    const html = renderToStaticMarkup(React.createElement(FaqContent));
    assert.match(html, /<details[^>]*><summary id="ca-phe-0-question"/);
    assert.match(html, /id="ca-phe-0-answer"[^>]*class="answer "/);
    assert.doesNotMatch(html, /id="[^"]*-answer"[^>]*(?:inert|aria-hidden="true")/);
    assert.match(html, /href="#cach-pha"/);
    assert.match(html, /Bộ sưu tập hiện có cà phê Robusta và Arabica/);
});

test("dropdown fallback exposes real variant URLs without waiting for event handlers", () => {
    const { Dropdown } = load("src/components/ui/Dropdown.tsx");
    const html = renderToStaticMarkup(React.createElement(Dropdown, {
        value: "250", label: "Khối lượng", onChange() {},
        options: [{ value: "250", label: "250g", href: "/san-pham/250/" }, { value: "500", label: "500g", href: "/san-pham/500/" }],
    }));
    assert.match(html, /<details/);
    assert.match(html, /<summary/);
    assert.match(html, /href="\/san-pham\/250\/"/);
    assert.match(html, /href="\/san-pham\/500\/"/);
    assert.doesNotMatch(html, /<button|role="listbox"/);
});

test("FAQ navigation shares a URL and keyboard destination across layouts", () => {
    for (const reduced of [false, true]) {
        const calls = [];
        const location = { hash: "" };
        const { FaqContent } = load("src/app/faq/FaqContent.tsx", {
            react: { ...React, useRef: () => ({ current: null }), useState: (initial) => [initial], useEffect() {} },
            "@/components/ui/Dropdown": { Dropdown() {} },
            "@/lib/smooth-scroll": {
                getSmoothScroll: () => ({ isScrolling: "smooth", stop: () => calls.push("stop"), start: () => calls.push("start") }),
            },
        }, {
            document: { getElementById: (id) => ({
                "cach-pha": { scrollIntoView: (options) => calls.push({ ...options }) },
                "cach-pha-title": { focus: (options) => calls.push(["focus", { ...options }]) },
            })[id] },
            window: {
                location,
                history: { pushState: (_state, _unused, hash) => { location.hash = hash; calls.push(["hash", hash]); } },
                matchMedia: () => ({ matches: reduced }),
            },
        });
        const [, mobileNav, layout] = FaqContent().props.children.props.children;
        const desktopNav = layout.props.children[0];
        const desktopLink = desktopNav.props.children.find((link) => link.props.href === "#cach-pha");
        const expected = [["focus", { preventScroll: true }], { behavior: "instant", block: "start" }];
        const click = { button: 0, preventDefault: () => calls.push("prevent") };
        assert.equal(desktopLink.props["data-transition-ignore"], "true");
        desktopLink.props.onClick({ ...click, ctrlKey: true });
        assert.deepEqual(calls, []);
        desktopLink.props.onClick(click);
        assert.deepEqual(calls.splice(0), ["prevent", ["hash", "#cach-pha"], ...expected]);
        desktopLink.props.onClick(click);
        assert.deepEqual(calls.splice(0), ["prevent", ...expected]);
        location.hash = "";
        mobileNav.props.children[1].props.onChange("cach-pha");
        assert.deepEqual(calls, [["hash", "#cach-pha"], ...expected]);
    }
});

test("dropdown enhancement preserves native focus and the active option without scrolling", () => {
    for (const focused of ["summary", "option", "outside"]) {
        const slots = [];
        const effects = [];
        let cursor = 0;
        let focusOptions;
        const react = {
            ...React,
            useId: () => "variant",
            useRef(value) { const key = cursor++; return slots[key] ??= { current: value }; },
            useState(initial) {
                const key = cursor++;
                if (!(key in slots)) slots[key] = typeof initial === "function" ? initial() : initial;
                return [slots[key], (value) => { slots[key] = value; }];
            },
            useEffect() {},
            useLayoutEffect(callback, deps) {
                const key = cursor++;
                if (!slots[key] || deps.some((dep, index) => dep !== slots[key][index])) effects.push(callback);
                slots[key] = deps;
            },
        };
        const activeElement = {};
        const { Dropdown } = load("src/components/ui/Dropdown.tsx", { react }, { document: { activeElement } });
        const props = { value: "250", label: "Khối lượng", onChange() {}, options: [
            { value: "250", label: "250g", href: "/250/" }, { value: "500", label: "500g", href: "/500/" },
        ] };
        const native = Dropdown(props);
        native.props.ref.current = {
            open: focused === "option",
            contains: (element) => element === activeElement && focused !== "outside",
            querySelector: () => focused === "option" ? { dataset: { optionIndex: "1" } } : null,
        };
        effects.splice(0).forEach((effect) => effect());
        cursor = 0;
        const enhanced = Dropdown(props);
        const trigger = enhanced.props.children[0];
        trigger.props.ref.current = { focus: (options) => { focusOptions = options; } };
        effects.splice(0).forEach((effect) => effect());
        assert.equal(focusOptions?.preventScroll, focused === "outside" ? undefined : true);
        assert.equal(trigger.props["aria-activedescendant"], focused === "option" ? "variant-1" : undefined);
        assert.equal(trigger.props["aria-expanded"], focused === "option");
        if (focused === "option") {
            focusOptions = undefined;
            trigger.props.onKeyDown({ key: "Enter", preventDefault() {} });
            assert.equal(focusOptions?.preventScroll, true);
        }
    }
});

test("purchase controls require a ready cart and an available build-time product", () => {
    const product = { slug: "coffee-250", name: "Cà phê", category: "Robusta", tagline: "Đậm vị", sizeLabel: "250g", priceVnd: 100000, image: "/coffee.webp", accent: "#fff" };
    const { Button } = load("src/components/ui/Button.tsx");
    for (const [ready, available] of [[false, true], [true, true], [true, false]]) {
        const { ProductPurchase } = load("src/components/commerce/ProductPurchase.tsx", {
            "@/data/products": { products: [product] },
            "@/lib/commerce": { ...modules["@/lib/commerce"], formatPrice: (value) => `${value}đ` },
            "@/components/ui/Button": { Button },
            "@/components/ui/LinkMarker": { LinkMarker: () => null },
            "./ProductGallery": { ProductMainImage: () => React.createElement("div", { "data-product-media": true }) },
            "next/navigation": { useSearchParams: () => new URLSearchParams() },
            "next-transition-router": { useTransitionRouter: () => ({}) },
            "@/components/ui/RollingLabel": load("src/components/ui/RollingLabel.tsx"),
            "./cart-drawer": { openCartDrawer() {} },
            "./Quantity": load("src/components/commerce/Quantity.tsx"),
            "./useCart": { useCart: () => ({ ready, items: [], add() {} }) },
        });
        const html = renderToStaticMarkup(React.createElement(ProductPurchase, { product: { ...product, available } }));
        const controls = html.match(/<button[^>]*data-product-(?:add|buy)[^>]*>/g) ?? [];
        assert.equal(controls.length, available ? 2 : 0);
        controls.forEach((control) => assert.equal(control.includes('disabled=""'), !ready));
        assert.equal(html.includes("Tạm hết hàng"), !available);
        assert.doesNotMatch(html, /aria-label="Đường dẫn"/);
        assert.match(html, /data-header-hero[\s\S]*data-product-media[\s\S]*data-product-purchase-hero[\s\S]*<\/h1>[\s\S]*Đậm vị[\s\S]*Khối lượng<\/legend>[\s\S]*250g<\/span>[\s\S]*data-product-purchase-bar/);
        if (available) {
            assert.match(html, /data-product-price="true"[\s\S]*100000đ[\s\S]*Khối lượng[\s\S]*data-product-add[\s\S]*Mua ngay/);
        } else {
            assert.match(html, /data-product-purchase-bar[\s\S]*Tạm hết hàng/);
            assert.doesNotMatch(html, /data-product-add|Mua ngay|100000đ/);
        }
        assert.equal(html.includes('aria-label="Số lượng"'), available);
        assert.doesNotMatch(html, /purchase-dialog|aria-haspopup="dialog"/);
        assert.match(html, /Giỏ hàng cần JavaScript để thêm sản phẩm/);
        assert.match(html, /href="\/lien-he\/"/);
    }
});

function menuLock({ alreadyStopped = false, failStop = false } = {}) {
    let effect, starts = 0, closed;
    const root = { style: { overflow: "scroll" } };
    const background = [{ inert: false }, { inert: true }];
    const doc = Object.assign(new EventTarget(), { documentElement: root, querySelector: () => null, querySelectorAll: () => background, activeElement: null });
    const controls = Array.from({ length: 2 }, () => ({ getClientRects: () => [{}], hasAttribute: () => false, focus() { doc.activeElement = this; } }));
    const backdrop = { ...controls[0], tabIndex: -1, focus() { throw new Error("Backdrop must stay out of the Tab sequence"); } };
    const panel = { querySelector: () => controls[0], querySelectorAll: () => [...controls, backdrop], contains: element => controls.includes(element) };
    const header = {};
    const lenis = { isStopped: alreadyStopped, stop() { this.isStopped = true; if (failStop) throw new Error("stop failed"); }, start() { starts++; this.isStopped = false; } };
    const { SiteHeader } = load("src/components/layout/SiteHeader.tsx", {
        react: { ...React, useState: value => [value, () => {}], useRef: value => ({ current: value }), useLayoutEffect() {}, useEffect(setup) { effect ??= setup; } },
        "@/lib/smooth-scroll": { getSmoothScroll: () => lenis },
        "@/components/ui/useEnhancedDisclosure": { useEnhancedDisclosure: () => ({ detailsRef: {}, panelRef: { current: panel }, enhanced: true, open: true, nativeOpen: true, setOpen(value) { closed = value; } }) },
    }, { document: doc, getComputedStyle: () => ({ visibility: "visible" }) });
    const tree = SiteHeader();
    tree.props.ref.current = header;
    const cleanup = effect();
    return { root, lenis, background, doc, controls, cleanup, starts: () => starts, closed: () => closed };
}

test("menu releases its own scroll/inert lock and preserves a pre-existing Lenis stop", () => {
    for (const alreadyStopped of [false, true]) {
        const mounted = menuLock({ alreadyStopped });
        assert.equal(mounted.root.style.overflow, "hidden");
        assert(mounted.background.every(element => element.inert));
        mounted.cleanup();
        assert.equal(mounted.root.style.overflow, "scroll");
        assert.deepEqual(mounted.background.map(element => element.inert), [false, true]);
        assert.equal(mounted.lenis.isStopped, alreadyStopped);
        assert.equal(mounted.starts(), alreadyStopped ? 0 : 1);
    }
});

test("menu setup failures cannot strand scroll or background controls", () => {
    const mounted = menuLock({ failStop: true });
    assert.equal(mounted.root.style.overflow, "scroll");
    assert.equal(mounted.lenis.isStopped, false);
    assert.equal(mounted.closed(), false);
    mounted.cleanup();
    assert.equal(mounted.starts(), 1);
});

test("menu closes with Escape and wraps keyboard focus inside its own panel", () => {
    const mounted = menuLock();
    mounted.doc.activeElement = mounted.controls[1];
    const tab = Object.assign(new Event("keydown", { cancelable: true }), { key: "Tab", shiftKey: false });
    mounted.doc.dispatchEvent(tab);
    assert.equal(tab.defaultPrevented, true);
    assert.equal(mounted.doc.activeElement, mounted.controls[0]);
    mounted.doc.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
    assert.equal(mounted.closed(), false);
    mounted.cleanup();
});
