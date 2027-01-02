import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

function load(file, imports = {}, globals = {}) {
    const code = ts.transpileModule(readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    const exports = {};
    vm.runInNewContext(code, {
        exports, ...globals,
        require(name) {
            if (name.endsWith(".css")) return { default: new Proxy({}, { get: (_, key) => key }), __esModule: true };
            if (name in imports) return imports[name];
            if (name.endsWith("/Chevron")) return { ChevronDownIcon: () => null };
            if (name === "./RollingLabel") return load("src/components/ui/RollingLabel.tsx", imports, globals);
            if (name === "@/components/ui/useButtonFeedback") return load("src/components/ui/useButtonFeedback.ts", imports, globals);
            if (name === "react/jsx-runtime") return jsxRuntime;
            throw new Error(`Unexpected import: ${name}`);
        },
    });
    return exports;
}

const catalog = load("src/data/products.ts");
const commerce = load("src/lib/commerce.ts", { "../data/products": catalog }, { URLSearchParams });
const checkoutConfig = load("src/lib/checkout-config.ts", { "../data/page-content": { homeContent: {} } });
const testPolicy = { enabled: true, freeShippingThreshold: 700000, shippingFee: null, turnstileSiteKey: "mock-site-key" };
const product = catalog.products[0];
const selection = product => ({ slug: product.sku ?? product.slug, variationId: commerce.getInitialProductOption(product).id });
const primary = selection(product);
const variableProduct = { ...product, variations: [
    { id: 101, sizeLabel: "200 g", priceVnd: product.priceVnd, available: true },
    { id: 102, sizeLabel: "450 g", priceVnd: 210000, available: true },
] };
const variationCommerce = load("src/lib/commerce.ts", {
    "../data/products": { products: [variableProduct, ...catalog.products.slice(1)], getProduct: slug => slug === variableProduct.slug ? variableProduct : catalog.getProduct(slug) },
}, { URLSearchParams });
const Link = ({ children, ...props }) => React.createElement("a", props, children);
const Button = ({ children, fullWidth, dark, feedback, inline, ...props }) => React.createElement("button", {
    ...props, "data-dark": dark || undefined, "data-full-width": fullWidth || undefined,
    "data-complete": feedback?.complete, "data-inline": inline,
}, children);
const Quantity = () => null;
const baseImports = {
    "@/lib/analytics": { measure() {}, commerceEvent() {}, orderMeasurement() {} },
    "@/data/sales-policy": load("src/data/sales-policy.ts", { "./page-content": { siteContent: {} } }),
    "next/link": { default: Link, __esModule: true },
    "next/navigation": { useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() {} }) },
    "@/data/products": catalog,
    "@/app/faq/FaqContent": { FaqItem: () => null },
    "@/lib/wholesale": { wholesaleHref: () => "/cung-cap/" },
    "@/components/sections/home-page/BenefitsSection": { BenefitsSection: () => null },
    "@/data/page-content": { wholesaleContent: {}, siteContent: { site_nav_products: "Sản phẩm" } },
    "@/data/contact": { ZALO_PHONE: "0356597539", ZALO_URL: "https://zalo.me/0356597539" },
    "@/lib/commerce": commerce,
    "@/lib/product-url": load("src/lib/product-url.ts"),
    "@/lib/native-motion": { observeScroll: () => () => {} },
    "@/lib/checkout-config": { ...checkoutConfig, loadCheckoutConfig: async () => testPolicy },
    "@/lib/checkout-challenge": load("src/lib/checkout-challenge.ts"),
    "@/lib/smooth-scroll": { getSmoothScroll: () => undefined },
    "@/components/ui/SkeletonImage": { SkeletonImage: () => null },
    "@/components/ui/EditorialReveal": { EditorialReveal: ({ children }) => children, RevealLine: () => null },
    "@/components/ui/Button": { Button },
    "@/components/ui/LinkMarker": { LinkMarker: () => null },
    "@/components/ui/Dropdown": { Dropdown: () => null },
    "./Quantity": { Quantity },
    "@/components/ui/RollingLabel": load("src/components/ui/RollingLabel.tsx"),
    "next-transition-router": { useTransitionRouter: () => ({ push() {} }) },
    "./cart-drawer": { openCartDrawer() {} },
    "./ShippingAddressFields": { ShippingAddressFields() { return null; } },
    "./ProductGallery": { ProductMainImage() { return null; } },
};

function cartStore(items = [], failWrite = false, catalogCommerce = commerce) {
    let raw = JSON.stringify(items);
    const cartModule = load("src/components/commerce/useCart.ts", {
        react: { useMemo: fn => fn(), useSyncExternalStore: (_subscribe, snapshot) => snapshot() },
        "@/lib/commerce": catalogCommerce,
    }, {
        localStorage: { getItem: () => raw, setItem: (_key, value) => { if (failWrite) throw new Error("Storage unavailable"); raw = value; } },
    });
    return { useCart: cartModule.useCart, replace: items => { raw = JSON.stringify(items); } };
}

// Keep hook cells across renders; effects flush after refs attach, like the DOM commit.
function mount(file, exportName, imports, globals = {}) {
    let cursor = 0, effects = [];
    const cells = [];
    const effect = (setup, deps) => {
        const slot = cursor++, previous = cells[slot];
        if (!previous || deps.some((value, index) => !Object.is(value, previous.deps[index]))) {
            effects.push(() => { previous?.cleanup?.(); cells[slot] = { deps, cleanup: setup() }; });
        }
    };
    const hooks = {
        ...React,
        useState(initial) {
            const slot = cursor++;
            if (!(slot in cells)) cells[slot] = typeof initial === "function" ? initial() : initial;
            return [cells[slot], value => { cells[slot] = typeof value === "function" ? value(cells[slot]) : value; }];
        },
        useRef(initial) {
            const slot = cursor++;
            return cells[slot] ??= { current: initial };
        },
        useCallback: fn => fn,
        useEffect: effect,
        useEffectEvent: callback => callback,
        useLayoutEffect: effect,
    };
    const notices = [];
    const window = { location: { href: "https://example.test/" }, history: { replaceState(_state, _title, url) { window.location.href = url.href; } } };
    const Component = load(file, {
        ...baseImports, "@/components/ui/Toast": { useToast: () => notice => notices.push(notice) }, ...imports, react: hooks,
    }, { AbortController, URL, window, ...globals })[exportName];
    return {
        notices,
        render(...args) { cursor = 0; effects = []; return Component(...args); },
        flush() { effects.splice(0).forEach(run => run()); },
    };
}

test("button holds success for three seconds after entry, then finishes the return transition", t => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    for (const reduced of [false, true]) {
        const view = mount("src/components/ui/useButtonFeedback.ts", "useButtonFeedback", {}, {
            window: { matchMedia: () => ({ matches: reduced }), setTimeout, clearTimeout },
        });
        view.render().confirm();
        assert.equal(view.render().complete, true);
        view.flush();
        t.mock.timers.tick((reduced ? 0 : 900) + 2999);
        assert.equal(view.render().complete, true);
        t.mock.timers.tick(1);
        const returning = view.render();
        assert.equal(returning.complete, false);
        assert.equal(returning.visible, true);
        view.flush();
        t.mock.timers.tick(reduced ? 220 : 400);
        assert.equal(view.render().visible, false);
    }
});

function nodes(tree) {
    if (Array.isArray(tree)) return tree.flatMap(nodes);
    if (!tree || typeof tree !== "object" || !tree.props) return [];
    return [tree, ...nodes(tree.props.children)];
}

test("add reports the actual clamped mutation, even when the rendered cart snapshot is stale", () => {
    const store = cartStore([{ ...primary, quantity: 98 }]);
    const stale = store.useCart();
    store.replace([{ ...primary, quantity: 99 }]);
    assert.equal(stale.add(product.slug, 4, primary).added, 0);
    assert.equal(store.useCart().count, 99);
    store.replace([{ ...primary, quantity: 98 }]);
    const result = stale.add(product.slug, 4, primary);
    assert.equal(result.added, 1);
    assert.equal(result.count, 99);
});

test("storage write failure keeps an accurate working memory cart and result", () => {
    const store = cartStore([], true);
    assert.equal(store.useCart().add(product.slug, 2, primary).added, 2);
    assert.equal(store.useCart().count, 2);
    assert.equal(store.useCart().add(product.slug, 1, primary).count, 3);
});

test("the product gallery lists album photos in order and only uses a fallback for an empty album", () => {
    const { ProductGallery } = load("src/components/commerce/ProductGallery.tsx", {
        ...baseImports,
        "@/components/ui/SkeletonImage": { SkeletonImage: "img" },
    });
    const render = (gallery, fallback) => renderToStaticMarkup(React.createElement(ProductGallery, {
        product: { ...product, gallery }, title: "Ảnh sản phẩm", fallback,
    }));
    assert.equal(render([]), "");
    assert.match(render([], "/fallback.webp"), /<img [^>]*src="\/fallback.webp"/);
    const album = render([{ src: "/detail.webp", alt: "Mặt sau" }, { src: "/beans.webp" }], "/fallback.webp");
    assert.match(album, /<ul [^>]*aria-label="Ảnh sản phẩm"/);
    assert.equal((album.match(/<li>/g) ?? []).length, 2);
    assert.deepEqual([...album.matchAll(/<img [^>]*src="([^"]+)" alt="([^"]*)"/g)].map(match => match.slice(1)), [
        ["/detail.webp", "Mặt sau"], ["/beans.webp", baseImports["@/lib/product-url"].productHeading(product)],
    ]);
    assert.doesNotMatch(album, /<button|fallback\.webp/);
});

test("subtotal precedes weights while quantity and add share the action row", () => {
    const store = cartStore();
    const view = mount("src/components/commerce/ProductPurchase.tsx", "ProductPurchase", { "./useCart": store });
    const tree = view.render({ product });
    const bar = nodes(tree).find(node => node.props["data-product-purchase-bar"]);
    const add = nodes(bar).find(node => node.props["data-product-add"]);
    const quantity = nodes(bar).find(node => node.type === Quantity);
    assert.match(renderToStaticMarkup(tree), /data-product-price[\s\S]*Khối lượng[\s\S]*data-product-purchase-bar/);
    assert.ok(nodes(bar).some(node => Array.isArray(node.props.children) && node.props.children[0] === quantity && node.props.children[1] === add));
    assert.doesNotMatch(renderToStaticMarkup(tree), /<dialog|aria-haspopup|<svg/);
    add.props.onClick();
    assert.equal(store.useCart().count, 1);
    assert.match(view.notices[0].message, /Đã thêm 1 gói vào giỏ/);
});

test("selecting a weight updates the subtotal and adds that variation directly", () => {
    const store = cartStore([], false, variationCommerce);
    const view = mount("src/components/commerce/ProductPurchase.tsx", "ProductPurchase", { "./useCart": store, "@/lib/commerce": variationCommerce });
    const tree = () => view.render({ product: variableProduct });
    const hero = () => nodes(tree()).find(node => node.props["data-product-purchase-hero"]);
    assert.equal(nodes(hero()).filter(node => node.props.type === "radio").length, 2);
    assert.match(renderToStaticMarkup(hero()), /data-product-price="true"[\s\S]*119\.000 ₫[\s\S]*Mua ngay/);
    assert.doesNotMatch(renderToStaticMarkup(hero()), /\/san-pham\/trung-toan-coffee-robusta-500g|1000 g/);
    nodes(hero()).find(node => node.props.type === "radio" && String(node.props.value) === "102").props.onChange();
    assert.match(renderToStaticMarkup(hero()), /data-product-price="true"[\s\S]*210\.000 ₫[\s\S]*Mua ngay/);
    const bar = nodes(tree()).find(node => node.props["data-product-purchase-bar"]);
    assert.doesNotMatch(renderToStaticMarkup(bar), /data-product-price/);
    assert.match(renderToStaticMarkup(bar), /Thêm vào giỏ hàng[\s\S]*Mua ngay/);
    assert.equal(store.useCart().count, 0);
    nodes(bar).find(node => node.props["data-product-add"]).props.onClick();
    assert.equal(store.useCart().items[0].variationId, 102);
});

test("updating, removing and ordering one weight leaves other weights of the same product in the cart", () => {
    const store = cartStore([], false, variationCommerce);
    const cart = store.useCart();
    cart.add(product.slug, 2, { variationId: 101 });
    cart.add(product.slug, 3, { variationId: 102 });
    cart.update(product.slug, 4, 101);
    cart.removeOrdered([{ slug: product.slug, variationId: 102, quantity: 2 }]);
    assert.deepEqual(JSON.parse(JSON.stringify(store.useCart().items)), [
        { slug: primary.slug, variationId: 101, quantity: 4 },
        { slug: primary.slug, variationId: 102, quantity: 1 },
    ]);
    cart.remove(product.slug, 101);
    assert.deepEqual(JSON.parse(JSON.stringify(store.useCart().items)), [{ slug: primary.slug, variationId: 102, quantity: 1 }]);
});

function purchasePage(store, item = variableProduct) {
    const destinations = [];
    const events = [];
    const view = mount("src/components/commerce/ProductPurchase.tsx", "ProductPurchase", {
        "@/lib/analytics": { commerceEvent(name, lines, meta) { events.push([name, lines[0].quantity, meta?.checkout_type]); } },
        "next-transition-router": { useTransitionRouter: () => ({ push(href) { destinations.push({ href, count: store.useCart().count }); } }) },
        "./useCart": store,
        "@/lib/commerce": variationCommerce,
    });
    const render = () => nodes(view.render({ product: item }));
    const second = render().find(node => node.props.type === "radio" && node.props.value === 102);
    if (second && !second.props.disabled) second.props.onChange();
    return { render, destinations, events, notices: view.notices };
}

test("GA4 suppresses automatic views before tag startup and counts each route change once", () => {
    const location = new URL("https://example.test/ca-phe/?utm_source=shop&variation=424");
    const window = { dataLayer: [] };
    let choice = null;
    const scripts = [];
    const ga = load("src/lib/analytics.ts", {}, {
        process: { env: { NEXT_PUBLIC_GA4_MEASUREMENT_ID: "G-TEST123456" } },
        window, location, URL, URLSearchParams,
        document: { referrer: "https://referrer.test/path?q=private", createElement: () => ({}), head: { append: tag => scripts.push(tag) } },
        localStorage: { getItem: key => key === ga.choiceKey ? choice : null },
    });
    const sync = () => { ga.startAnalytics(); ga.pageView(location.pathname); };
    sync();
    assert.equal(window.dataLayer.length, 0);
    assert.equal(scripts.length, 0);
    choice = "yes";
    sync();
    sync();
    const [consent, defaults, boot, config] = window.dataLayer;
    assert.equal(consent[0], "consent");
    assert.equal(defaults[0], "set");
    assert.equal(defaults[1].send_page_view, false);
    assert.equal(defaults[1].page_location, "https://example.test/ca-phe/");
    assert.equal(boot[0], "js");
    assert.equal(config[0], "config");
    assert.equal(config[2].send_page_view, false);
    const views = () => window.dataLayer.filter(e => e[0] === "event" && e[1] === "page_view").map(e => e[2]);
    assert.equal(views()[0].campaign_source, "shop");
    assert.equal(views()[0].page_referrer, "https://referrer.test/");
    location.href = "https://example.test/thanh-toan/?buy=coffee&qty=2";
    sync();
    location.search = "?buy=coffee&qty=3";
    sync();
    location.href = "https://example.test/ca-phe/";
    sync();
    assert.deepEqual(views().map(view => view.page_location), [
        "https://example.test/ca-phe/", "https://example.test/thanh-toan/", "https://example.test/ca-phe/",
    ]);
    assert.equal(views()[2].page_referrer, "https://example.test/thanh-toan/");
    choice = "no";
    ga.stopAnalytics();
    sync();
    assert.equal(views().length, 3);
    choice = "yes";
    sync();
    sync();
    assert.equal(views().length, 4);
    assert.equal(scripts.length, 1);
});

test("buy now events and order attribution require active analytics consent", () => {
    const id = "G-TEST123456";
    const window = { dataLayer: [] };
    const storage = new Map();
    const ga = load("src/lib/analytics.ts", {}, {
        process: { env: { NEXT_PUBLIC_GA4_MEASUREMENT_ID: id } },
        window, crypto, URL, location: new URL("https://example.test/thanh-toan/?buy=sample&qty=2"),
        document: { createElement: () => ({}), head: { append() {} } },
        localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    });
    const click = () => ga.commerceEvent("buy_now", [{ product, quantity: 2 }], { checkout_type: "buy_now" });
    ga.startAnalytics();
    assert.equal(click(), undefined);
    assert.equal(window.dataLayer.length, 0);
    storage.set(ga.choiceKey, "yes");
    ga.startAnalytics();
    window.dataLayer.find(entry => entry[0] === "get")[3]("123.456");
    assert.equal(click(), true);
    const [, name, params] = window.dataLayer.at(-1);
    assert.equal(name, "buy_now");
    assert.equal(params.checkout_type, "buy_now");
    assert.equal(params.page_location, "https://example.test/thanh-toan/");
    assert.equal(params.value, product.priceVnd * 2);
    assert.equal(ga.orderMeasurement(id, "buy_now").checkoutType, "buy_now");
    storage.set(ga.choiceKey, "no");
    assert.equal(click(), undefined);
    assert.equal(ga.orderMeasurement(id, "buy_now"), undefined);
});

test("buy now sends only the chosen variation once even when its cart line is full", () => {
    const first = { slug: product.slug, variationId: 101, quantity: 1 };
    const variant = { slug: product.slug, variationId: 102 };
    const store = cartStore([first, { ...variant, quantity: 99 }], false, variationCommerce);
    const before = JSON.stringify(store.useCart().items);
    const { render, destinations, events, notices } = purchasePage(store);
    let tree = render();
    assert.equal(tree.find(node => node.props.type === "radio" && String(node.props.value) === "102").props.checked, true);
    assert.equal(tree.find(node => node.type === Quantity).props.max, 99);
    assert.equal(tree.find(node => node.props["data-product-add"]).props.disabled, true);
    assert.equal(tree.find(node => node.props["data-product-buy"]).props.disabled, false);
    tree.find(node => node.type === Quantity).props.onChange(2);
    tree = render();
    assert.match(renderToStaticMarkup(tree[0]), /Tạm tính[\s\S]*420\.000 ₫/);
    const submit = tree.find(node => node.props["data-product-buy"]).props.onClick;
    submit();
    submit();
    assert.equal(notices.length, 0);
    assert.deepEqual(destinations, [{ href: variationCommerce.getBuyNowHref({ ...variant, quantity: 2 }), count: 100 }]);
    assert.equal(JSON.stringify(store.useCart().items), before);
    assert.deepEqual(events, [["select_variant", 1, undefined], ["buy_now", 2, "buy_now"]]);
    assert.equal(render().find(node => node.props["data-product-buy"]).props.disabled, true);
});

test("selected checkout is limited to cart items and removes the ordered quantities from the latest cart", () => {
    const second = selection(catalog.products[1]);
    const third = { ...primary, variationId: product.variations.find(option => option.available && option.id !== primary.variationId).id };
    const store = cartStore([{ ...primary, quantity: 5 }, { ...second, quantity: 2 }]);
    const cart = store.useCart();
    const href = commerce.getCheckoutHref([{ ...primary, quantity: 3 }, { ...second, quantity: 5 }]);
    const requested = new URL(href, "https://example.test").searchParams.getAll("item");
    const selected = commerce.getCheckoutItems(cart.items, [...requested, `${commerce.cartItemKey(third)}:4`, "unknown:99"]);
    assert.equal(JSON.stringify(selected), JSON.stringify([{ ...primary, quantity: 3 }, { ...second, quantity: 2 }]));
    assert.equal(commerce.getCheckoutItems(cart.items, ["unknown:1", `${commerce.cartItemKey(primary)}:0`]).length, 0);
    assert.equal(commerce.getCheckoutItems(cart.items, []), cart.items);
    store.replace([...cart.items, { ...third, quantity: 1 }]);
    cart.removeOrdered(selected);
    assert.equal(JSON.stringify(store.useCart().items), JSON.stringify([{ ...primary, quantity: 2 }, { ...third, quantity: 1 }]));
});

function checkoutTurnstile(execute, document = new EventTarget()) {
    const window = {
        setTimeout, clearTimeout,
        turnstile: {
            render: (_container, options) => options,
            execute,
            remove() {},
        },
    };
    return load("src/lib/checkout-turnstile.ts", {
        "./checkout-challenge": load("src/lib/checkout-challenge.ts"),
    }, { window, AbortController, document, Date });
}

test("an early click waits for the existing verification, and leaving cancels a pending challenge", async () => {
    const challenges = [];
    const { prepareCheckoutTurnstile } = checkoutTurnstile(options => challenges.push(options));
    const session = prepareCheckoutTurnstile({ clientWidth: 280 }, "site");
    const early = session.take();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(challenges.length, 1);
    assert.equal(challenges[0].appearance, "interaction-only");
    challenges[0].callback("first");
    assert.equal(await early, "first");
    const retry = session.take();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(challenges.length, 2);
    session.dispose();
    await assert.rejects(retry, { name: "AbortError" });
});

test("long checkouts refresh before expiry and never consume a stale token after tab suspension", async t => {
    t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
    const document = new EventTarget();
    let count = 0;
    const { prepareCheckoutTurnstile } = checkoutTurnstile(options => options.callback(String(++count)), document);
    const session = prepareCheckoutTurnstile({ clientWidth: 330 }, "site");
    const settle = () => new Promise(resolve => setImmediate(resolve));
    await settle();
    assert.equal(count, 1);
    t.mock.timers.tick(240000);
    await settle();
    assert.equal(count, 2);
    document.hidden = true;
    t.mock.timers.tick(310000);
    await settle();
    assert.equal(count, 2);
    document.hidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
    await settle();
    assert.equal(count, 3);
    t.mock.timers.setTime(Date.now() + 310000);
    assert.equal(await session.take(), "4");
    session.dispose();
    t.mock.timers.tick(310000);
    await settle();
    assert.equal(count, 4);
});

test("failed background verification can be retried at submit without an automatic retry loop", async () => {
    let count = 0;
    const { prepareCheckoutTurnstile } = checkoutTurnstile(options => {
        if (++count === 1) options["error-callback"]();
        else options.callback("recovered");
    });
    const session = prepareCheckoutTurnstile({ clientWidth: 330 }, "site");
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(count, 1);
    assert.equal(await session.take(), "recovered");
    session.dispose();
});

for (const checkoutType of ["cart", "buy_now"]) test(`${checkoutType} verifies on submit and retries without clearing unrelated lines`, async () => {
    const items = [{ ...primary, quantity: 3 }];
    const requests = [];
    const confirmed = [];
    const storage = new Map();
    let allowFirstResponse;
    const started = Promise.withResolvers();
    let challenges = 0;
    const view = mount("src/components/commerce/OrderForm.tsx", "useOrder", {
        "@/lib/analytics": { measure() {}, commerceEvent() {}, orderMeasurement: (_id, flow) => ({ checkoutType: flow }) },
        "@/lib/checkout-turnstile": checkoutTurnstile(options => options.callback(`token-${++challenges}`)),
    }, {
        AbortController,
        AbortSignal,
        DOMException,
        navigator: { locks: { request: (_name, _options, fn) => fn(true) } },
        localStorage: { getItem: key => storage.get(key), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) },
        crypto: { randomUUID: () => `checkout-key-${requests.length}`, subtle: crypto.subtle }, TextEncoder,
        FormData: class {
            get(key) { return { name: "  Người mua  ", phone: "+84 900 000 000", city: "Thành phố Hà Nội", ward: "Phường Ba Đình" }[key] ?? ""; }
        },
        fetch: async (_path, options) => {
            requests.push(JSON.parse(options.body));
            if (requests.length === 1) {
                started.resolve();
                await new Promise(resolve => { allowFirstResponse = resolve; });
                return Response.json({ error: "Thử lại" }, { status: 503 });
            }
            return Response.json({ accepted: true, reference: requests[0].reference, orderNumber: "2612290015" }, { status:202 });
        },
    });
    const event = { currentTarget: {}, preventDefault() {} };
    const render = () => view.render(items, { checkoutType, isCartCurrent: () => checkoutType === "cart", onOrdered: ordered => confirmed.push(ordered) });
    const initial = render();
    initial.challengeContainer.current = { clientWidth: 330 };
    assert.equal(initial.config, undefined);
    view.flush();
    await new Promise(resolve => setImmediate(resolve));
    const order = render();
    view.flush();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(challenges, 0);
    assert.equal(requests.length, 0);
    const firstSubmit = order.submit(event);
    await order.submit(event);
    await started.promise;
    assert.equal(requests.length, 1);
    assert.equal(requests[0].turnstileToken, "token-1");
    assert.deepEqual(requests[0].policyAcceptance, { terms: true, privacy: true, version: "v1-snapshot" });
    allowFirstResponse();
    await firstSubmit;
    assert.equal(render().unresolved, requests[0].reference);
    assert.equal(requests.length, 1);
    assert.equal(confirmed.length, 0);
    await render().submit(event);
    assert.deepEqual(requests[0].items, items);
    assert.equal(requests[0].analytics.checkoutType, checkoutType);
    assert.equal(requests[0].customer.name, "Người mua");
    assert.equal(requests[0].customer.phone, "0900000000");
    assert.deepEqual(requests[0].displayed, [{price:product.priceVnd, size:product.sizeLabel}]);
    assert.equal(requests[0].shippingFee, null);
    assert.equal(requests[0].reference, requests[1].reference);
    assert.equal(challenges, 2);
    assert.notEqual(requests[0].turnstileToken, requests[1].turnstileToken);
    assert.deepEqual(JSON.parse(JSON.stringify(confirmed)), checkoutType === "cart" ? [items] : []);
    assert.equal(render().receipt.orderNumber, "2612290015");
    assert.equal(render().receipt.reference, undefined);
});

test("full cart and mutation errors never announce an added item", () => {
    for (const failure of [false, true]) {
        const base = cartStore([{ slug: product.slug, variationId: 102, quantity: failure ? 1 : 99 }], false, variationCommerce);
        const store = failure ? { useCart: () => ({ ...base.useCart(), add() { throw new Error("Failed"); } }) } : base;
        const { render, notices } = purchasePage(store);
        render().find(node => node.props["data-product-add"]).props.onClick();
        const html = renderToStaticMarkup(render()[0]);
        assert.match(html, failure ? /Chưa thêm được/ : /Giỏ đã đủ 99 gói/);
        assert.doesNotMatch(html, /Đã thêm/);
        assert.equal(notices.length, 0);
        assert.equal(base.useCart().count, failure ? 1 : 99);
    }
});

test("add confirms the actual quantity by toast, even with session-only storage", () => {
    for (const blocked of [false, true]) {
        const store = cartStore([], blocked, variationCommerce);
        const { render, destinations, notices } = purchasePage(store);
        render().find(node => node.type === Quantity).props.onChange(3);
        const add = render().find(node => node.props["data-product-add"]).props.onClick;
        add();
        add();
        assert.equal(store.useCart().count, 3);
        assert.equal(destinations.length, 0);
        const page = render();
        assert.equal(page.find(node => node.type === Quantity).props.value, 1);
        assert.equal(notices.length, 1);
        assert.match(notices[0].message, /Đã thêm 3 gói/);
        assert.equal(notices[0].action.label, "Xem giỏ hàng");
        assert.equal(notices[0].message.includes("Giỏ chỉ được lưu trong phiên này."), blocked);
    }
});

test("a sold-out 500 g variation is disabled on the product page", () => {
    const item = { ...variableProduct, variations: [variableProduct.variations[0], { ...variableProduct.variations[1], sizeLabel: "500 g", available: false }] };
    const tree = purchasePage(cartStore([], false, variationCommerce), item).render();
    const radio = id => tree.find(node => node.props.type === "radio" && node.props.value === id);
    assert.equal(radio(101).props.disabled, false);
    assert.equal(radio(101).props.checked, true);
    assert.equal(radio(102).props.disabled, true);
    assert.match(renderToStaticMarkup(tree[0]), /500 g[\s\S]*Tạm hết hàng/);
});

test("cart removal returns focus to the next row, then the empty-cart action", () => {
    const second = catalog.products[1];
    const secondSelection = selection(second);
    const store = cartStore([{ ...primary, quantity: 1 }, { ...secondSelection, quantity: 1 }]);
    const focused = [];
    const view = mount("src/components/commerce/CartItems.tsx", "CartItems", { "./useCart": store });
    const root = { closest: selector => selector === "dialog" ? {} : null, querySelector: selector => ({ focus: () => focused.push(selector) }) };
    const render = () => { const tree = view.render({}); tree.props.ref.current = root; view.flush(); return tree; };
    let tree = render();
    nodes(tree).find(node => node.props["aria-label"]?.startsWith(`Xóa ${product.name}`)).props.onClick();
    tree = render();
    assert.equal(focused[0], `[data-cart-item="${commerce.cartItemKey(secondSelection)}"] button:not(:disabled)`);
    assert.match(renderToStaticMarkup(tree), /Đã xóa/);
    nodes(tree).find(node => node.props["aria-label"]?.startsWith(`Xóa ${second.name}`)).props.onClick();
    tree = render();
    assert.equal(focused[1], "a");
    assert.equal(store.useCart().count, 0);
});

test("cart count motion skips hydration/reduced motion and cancels when a later update interrupts it", () => {
    let count = 0, ready = false, reduced = false, plays = 0, cancellations = 0;
    const view = mount("src/components/commerce/CartLink.tsx", "CartLink", {
        "./useCart": { useCart: () => ({ count, ready }) },
    }, { window: { matchMedia: () => ({ matches: reduced }) } });
    const render = () => {
        const tree = view.render({});
        nodes(tree).find(node => node.props.className === "badge").props.ref.current = { animate: () => { plays++; return { cancel: () => cancellations++ }; } };
        view.flush();
    };
    render(); ready = true; count = 4; render();
    assert.equal(plays, 0);
    count = 5; render(); count = 6; render();
    assert.equal(plays, 2);
    assert.equal(cancellations, 1);
    reduced = true; count = 7; render();
    assert.equal(plays, 2);
    assert.equal(cancellations, 2);
});

test("cart drawer keeps first-open state during hydration and stays modal until exit finishes", async () => {
    let finish, prevented = false, closes = 0;
    const finished = new Promise(resolve => { finish = resolve; });
    const view = mount("src/components/commerce/CartDrawer.tsx", "CartDrawer", {
        "next/navigation": { usePathname: () => "/" },
        "./useCart": cartStore(),
        "./CartItems": { CartItems: () => null },
    });
    const drawer = { open: true, dataset: {}, close() { closes++; this.open = false; }, getAnimations: () => [{ finished }] };
    const tree = view.render(); tree.props.ref.current = drawer; view.flush();
    assert.equal(closes, 0, "hydration must not close a drawer opened just before its effect");
    tree.props.onCancel({ preventDefault() { prevented = true; } });
    assert(prevented); assert(drawer.open); assert.equal(drawer.dataset.closing, "true");
    finish(); await new Promise(resolve => setImmediate(resolve));
    assert.equal(closes, 1); assert.equal(drawer.dataset.closing, undefined);
});

test("editing a direct order preserves its variation and reloads with the new quantity", () => {
    const item = { ...primary, quantity: 2 };
    const location = { href: "https://example.test" + commerce.getBuyNowHref(item) };
    const history = { replaceState(_state, _title, url) { location.href = url.href; } };
    const view = mount("src/components/commerce/OrderForm.tsx", "OrderForm", {
        "@/lib/checkout-turnstile": {},
    }, { window: { location, history } });
    const lines = commerce.getCartLines([item]);
    const order = { checkoutType: "buy_now", lines, subtotal: lines[0].lineTotal, config: testPolicy, shipping: 0 };
    const render = () => nodes(view.render({ order, informationId: "checkout" }));
    assert.equal(render().some(node => node.props["aria-controls"] === "cart-drawer"), false);
    render().find(node => node.props["aria-expanded"] === false).props.onClick();
    render().find(node => node.type === Quantity).props.onChange(7);
    const source = commerce.checkoutSource(new URL(location.href).searchParams);
    assert.equal(source.type, "buy_now");
    assert.equal(source.item.quantity, 7);
    assert.equal(commerce.cartItemKey(source.item), commerce.cartItemKey(item));
});

test("checkout shows the active threshold and only strikes a known waived delivery fee", () => {
    const { OrderForm } = load("src/components/commerce/OrderForm.tsx", {
        ...baseImports, react: React, "@/lib/checkout-turnstile": {}, "@/components/ui/Toast": {},
    });
    function summary(subtotal, shippingFee, freeShippingThreshold = testPolicy.freeShippingThreshold) {
        const config = { ...testPolicy, shippingFee, freeShippingThreshold };
        const order = { lines: [], subtotal, config, shipping: checkoutConfig.getShipping(subtotal, config) };
        return renderToStaticMarkup(React.createElement(OrderForm, { order, informationId: "checkout" }));
    }
    const paid = summary(600000, 30000);
    assert.match(paid, /Miễn phí giao hàng cho đơn từ .*700\.000 ₫/);
    assert.match(paid, /630\.000 ₫/);
    assert.doesNotMatch(paid, /<s\b/);
    const free = summary(700000, 30000);
    assert.match(free, /<s\b[^>]*>30\.000 ₫<\/s>.*Miễn phí/);
    assert.doesNotMatch(free, /730\.000 ₫/);
    assert.doesNotMatch(summary(700000, null), /<s\b|Cửa hàng xác nhận/);
    assert.match(summary(600000, null), /Cửa hàng xác nhận.*Chưa gồm phí giao hàng/);
    assert.doesNotMatch(summary(700000, 30000, null), /Miễn phí giao hàng cho đơn từ/);
});

test("cart drawer shows shipping shortfall without loading the checkout API", async () => {
    const freeQuantity = Math.ceil(checkoutConfig.freeShippingThreshold / product.priceVnd);
    const store = cartStore([{ ...primary, quantity: 1 }]);
    const view = mount("src/components/commerce/CartDrawer.tsx", "CartDrawer", {
        "next/navigation": { usePathname: () => "/" },
        "./useCart": store,
        "./CartItems": { CartItems: () => null },
    });
    assert.equal(view.render().props.onToggle, undefined);
    view.render();
    view.flush();
    await new Promise(resolve => setImmediate(resolve));
    assert.match(renderToStaticMarkup(view.render()), /Thêm .* để được miễn phí giao hàng/);
    store.replace([{ ...primary, quantity: freeQuantity }]);
    assert.doesNotMatch(renderToStaticMarkup(view.render()), /miễn phí giao hàng/);
    store.replace([{ ...primary, quantity: 2 }, { ...selection(catalog.products[1]), quantity: 1 }]);
    const drawer = renderToStaticMarkup(view.render());
    assert.equal(store.useCart().lines.length, 2);
    assert(drawer.includes(commerce.formatPrice(store.useCart().subtotal)));
    assert(drawer.includes('href="/thanh-toan/"'));
    assert.doesNotMatch(drawer, /Chọn tất cả|type="checkbox"|\?item=/);
});

test("cart links open the native modal and keep checkout as their unavailable-JS fallback", () => {
    let prevented = false, shows = 0;
    const event = { preventDefault() { prevented = true; } };
    const missing = load("src/components/commerce/cart-drawer.ts", {}, { document: { querySelector: () => null } });
    missing.openCartDrawer(event); assert.equal(prevented, false);
    const drawer = { dataset: { closing: "true" }, showModal() { shows++; } };
    const available = load("src/components/commerce/cart-drawer.ts", {}, { document: { querySelector: () => drawer } });
    available.openCartDrawer(event);
    assert(prevented); assert.equal(shows, 1); assert.equal(drawer.dataset.closing, undefined);
});
