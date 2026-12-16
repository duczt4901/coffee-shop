import assert from "node:assert/strict";
import { test } from "node:test";
import { formatListingPrice, formatPrice, readCart } from "../src/lib/commerce";
import { getShipping } from "../src/lib/checkout-config";
import { orderSchema, priceOrder } from "../src/lib/orders";
import worker, { handleCheckoutConfig, handleOrder, type Env } from "../worker/index";
import { refreshCheckoutPolicy } from "../worker/checkout-policy";
import { wooCommerceOrderConfig } from "../worker/woocommerce-order";

const robusta200g = { slug: "trung-toan-coffee-robusta", variationId: 424 };
test("enabled checkout reaches its static page and old cart URLs redirect there", async () => {
    const env = { ASSETS: { async fetch(request: Request) {
        assert(new URL(request.url).pathname.startsWith("/thanh-toan"));
        return new Response("Checkout page", { headers: { "Content-Type": "text/html" } });
    } } } as Env;
    for (const path of ["/thanh-toan", "/thanh-toan/", "/thanh-toan/index.html"]) {
        const response = await worker.fetch(new Request(`https://lavuon.example${path}`), env);
        assert.equal(response.status, 200);
        assert.equal(await response.text(), "Checkout page");
    }
    for (const path of ["/gio-hang", "/gio-hang/", "/gio-hang/index.html"]) {
        const response = await worker.fetch(new Request(`https://lavuon.example${path}`), env);
        assert.equal(response.status, 301);
        assert.equal(response.headers.get("Location"), "https://lavuon.example/thanh-toan/");
    }
});
test("checkout reports unavailable policy until WordPress is connected and still validates order requests", async () => {
    const env = {
        ASSETS: { async fetch() { throw new Error("The API must not use static assets"); } },
        ORDER_RATE_LIMITER: { async limit() { return { success: true }; } },
    } satisfies Env;
    const config = await worker.fetch(new Request("https://lavuon.example/api/checkout-config"), env);
    assert.equal(config.status, 503);
    assert.equal(config.headers.get("Cache-Control"), "no-store");
    for (const path of ["/api/orders", "/api/orders/"]) {
        assert.equal((await worker.fetch(new Request(`https://lavuon.example${path}`), env)).status, 405);
        assert.equal((await worker.fetch(new Request(`https://lavuon.example${path}`, { method: "POST" }), env)).status, 403);
    }
});
test("catalog prices derive from one number while preserving both approved formats", () => {
    assert.equal(formatListingPrice(119000), "119.000 vnđ");
    assert.equal(formatPrice(119000), "119.000 ₫");
});
const input = {
    checkoutId: "d91b9e36-cb6a-4be2-862f-7a073d8be925",
    customer: {
        name: "Khách thử nghiệm",
        phone: "+84 912 345 678",
        email: "",
        city: "Hồ Chí Minh",
        ward: "Phường thử nghiệm",
        address: "123 Đường thử nghiệm",
    },
    items: [{ ...robusta200g, quantity: 2 }],
    notes: "Không gửi đơn này",
    website: "",
    quotedUnitPrices: [119000],
    quotedSizeLabels: ["200 g"],
    quotedShippingFee: null,
    turnstileToken: "mock-turnstile-token",
};

test("cart recovers corrupt storage and rejects unavailable products and invalid quantities", () => {
    assert.deepEqual(readCart("not-json"), []);
    assert.deepEqual(readCart('{"slug":"anything"}'), []);
    assert.deepEqual(
        readCart(
            JSON.stringify([
                { slug: "deleted", quantity: 1 },
                { ...robusta200g, quantity: -1 },
                { ...robusta200g, quantity: 1.5 },
            ]),
        ),
        [],
    );
    assert.deepEqual(
        readCart(
            JSON.stringify([
                { ...robusta200g, quantity: 60 },
                { ...robusta200g, quantity: 60 },
            ]),
        ),
        [{ ...robusta200g, quantity: 99 }],
    );
});

test("server prices use catalog values and reject unknown or duplicate items", () => {
    const itemWithClientPrice = { ...robusta200g, quantity: 2, unitPrice: 1 };
    const result = priceOrder([itemWithClientPrice]);
    assert.equal(result.subtotal, 238000);
    assert.equal(result.lines[0].unitPrice, 119000);
    assert.throws(() => priceOrder([{ slug: "deleted", quantity: 1 }]));
    assert.throws(() =>
        priceOrder([
            { ...robusta200g, quantity: 1 },
            { ...robusta200g, quantity: 1 },
        ]),
    );
});

test("shipping threshold and unconfigured fees are explicit", () => {
    const policy = { enabled: true, freeShippingThreshold: 700000, shippingFee: null };
    assert.equal(getShipping(699999, policy), null);
    assert.equal(getShipping(700000, policy), 0);
    assert.equal(getShipping(699999, { ...policy, shippingFee: 30000 }), 30000);
    assert.equal(getShipping(700000, { ...policy, freeShippingThreshold: null, shippingFee: 30000 }), 30000);
    assert.equal(getShipping(1, { ...policy, freeShippingThreshold: 0, shippingFee: 30000 }), 0);
});

test("checkout validates customer fields, normalizes phone numbers and rejects honeypot content", () => {
    assert.equal(orderSchema.parse(input).customer.phone, "0912345678");
    assert.equal(orderSchema.safeParse({ ...input, website: "bot" }).success, false);
    assert.equal(orderSchema.safeParse({ ...input, items: [{ ...robusta200g, quantity: 0 }] }).success, false);
    assert.equal(orderSchema.safeParse({ ...input, customer: { ...input.customer, phone: "123" } }).success, false);
    assert.equal(orderSchema.safeParse({ ...input, quotedShippingFee: -1 }).success, false);
});

test("order endpoint rejects cross-origin requests, oversized bodies and malformed orders", async () => {
    const env = {} as Env;
    const request = (body: unknown, origin = "http://localhost:3000") =>
        new Request("http://localhost:8787/api/orders", {
            method: "POST",
            headers: { Origin: origin, "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
    assert.equal((await handleOrder(request(input, "https://untrusted.example"), env)).status, 403);
    assert.equal((await handleOrder(request({ ...input, notes: "a".repeat(17000) }), env)).status, 400);
    assert.equal((await handleOrder(request({ ...input, items: [] }), env)).status, 400);
    assert.equal((await handleOrder(request(input), env)).status, 503);
    const productionRequest = new Request("https://coffee.example/api/orders", {
        method: "POST",
        headers: { Origin: "https://coffee.example", "Content-Type": "application/json" },
        body: JSON.stringify(input),
    });
    assert.equal((await handleOrder(productionRequest, env)).status, 503, "Live orders require configured notifications");
});

const wooEnv = {
    WOO_ORDER_ENDPOINT: "https://woocommerce.example/index.php/wp-json/lavuon/v1/cod-orders",
    WOO_ORDER_SECRET: "local-test-secret-not-for-production-32",
    TURNSTILE_SITE_KEY: "mock-site-key",
    TURNSTILE_SECRET_KEY: "mock-secret-key",
} as Env;
const verificationUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const configRequest = new Request("https://coffee.example/api/checkout-config");
const submitOrder = (body: unknown, env: Env, send: typeof fetch) => handleOrder(
    new Request("https://coffee.example/api/orders", {
        method: "POST",
        headers: { Origin: "https://coffee.example", "Content-Type": "application/json" },
        body: JSON.stringify(body),
    }),
    env,
    async (url, init) => String(url) === verificationUrl
        ? Response.json({ success: true, hostname: "coffee.example", action: "checkout_cod" })
        : send(url, init),
);
const wooReceipt = { orderNumber: "123", subtotal: 238000, shippingFee: null, total: null };

test("Woo validation after sanitization is a definite rejection", async () => {
    const response = await submitOrder(input, wooEnv, async () => Response.json({ code: "lavuon_order_invalid" }, { status: 400 }));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "invalid_order");
});

test("queue warnings stay in diagnostics and never reach the public policy", async t => {
    const warn = t.mock.method(console, "warn", () => {});
    const queueHealth = { oldestSeconds: 180, manual: 2, ignored: "private" };
    const response = await handleCheckoutConfig(configRequest, wooEnv, async () =>
        Response.json({ enabled: true, shippingFee: null, freeShippingThreshold: null, queueHealth }));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).queueHealth, undefined);
    assert.deepEqual(warn.mock.calls[0].arguments[0], { event: "checkout_queue_attention", oldestSeconds: 180, manual: 2 });
});

test("configuration is fetched from WordPress and returns only validated public fields", async () => {
    const observed = { enabled: false, freeShippingThreshold: 700000, shippingFee: 32000 };
    const response = await handleCheckoutConfig(configRequest, wooEnv, async (url, init) => {
        assert.equal(String(url), wooEnv.WOO_ORDER_ENDPOINT);
        assert.equal(init?.method, "GET");
        assert.equal(init?.redirect, "manual");
        assert.equal(new Headers(init?.headers).get("X-Lavuon-Order-Secret"), wooEnv.WOO_ORDER_SECRET);
        return Response.json({ ...observed, ignored: "not public" });
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await response.json(), { ...observed, turnstileSiteKey: "mock-site-key" });
    const invalid = await handleCheckoutConfig(configRequest, wooEnv, async () => Response.json({ ...observed, shippingFee: -1 }));
    assert.equal(invalid.status, 503);
});

test("checkout keeps serving the last WooCommerce policy during an outage and stops using expired data", async () => {
    let cached: string | null = null;
    const store = {
        async get(key: string) { if (key === "retry-after") return null; assert.equal(key, "current"); return cached; },
        async put(key: string, value: string, options: { expirationTtl: number }) {
            assert.equal(key, "current");
            assert.equal(options.expirationTtl, 86400);
            cached = value;
        },
    };
    const config = wooCommerceOrderConfig(wooEnv);
    assert(config);
    const policy = { enabled: true, freeShippingThreshold: 500000, shippingFee: 32000 };
    await refreshCheckoutPolicy(config, store, async () => Response.json(policy));
    await assert.rejects(refreshCheckoutPolicy(config, store, async () => new Response(null, { status: 503 })));
    const env = { ...wooEnv, CHECKOUT_POLICY: store };
    const cachedResponse = await handleCheckoutConfig(configRequest, env, async () => assert.fail("Ordinary checkout should not contact WordPress"));
    assert.deepEqual(await cachedResponse.json(), { ...policy, turnstileSiteKey: "mock-site-key" });
    cached = JSON.stringify({ checkedAt: Date.now() - 86400001, policy });
    const expiredResponse = await handleCheckoutConfig(configRequest, env, async () => new Response(null, { status: 503 }));
    assert.equal(expiredResponse.status, 503);
    const paused = { ...policy, enabled: false };
    const recoveredResponse = await handleCheckoutConfig(configRequest, env, async () => Response.json(paused));
    assert.deepEqual(await recoveredResponse.json(), { ...paused, turnstileSiteKey: "mock-site-key" });
    assert.deepEqual(JSON.parse(cached).policy, paused);
});

test("KV write failures do not publish a successful refresh and do not discard a live policy", async t => {
    const info = t.mock.method(console, "info", () => {});
    const error = t.mock.method(console, "error", () => {});
    const policy = { enabled: true, shippingFee: 0, freeShippingThreshold: null };
    const env = {
        ...wooEnv,
        CHECKOUT_POLICY: {
            async get() { return null; },
            async put() { throw new Error("private cache context"); },
        },
    };
    t.mock.method(globalThis, "fetch", async () => Response.json(policy));
    await assert.rejects(worker.scheduled({ cron: "*/3 * * * *" }, env), /cache_write_failed/);
    const result = await handleCheckoutConfig(configRequest, env);
    assert.deepEqual(await result.json(), { ...policy, turnstileSiteKey: wooEnv.TURNSTILE_SITE_KEY });
    assert.doesNotMatch(JSON.stringify(info.mock.calls), /checkout_policy_refreshed/);
    assert.match(JSON.stringify(error.mock.calls), /checkout_policy_cache_write_failed/);
    assert.doesNotMatch(JSON.stringify(error.mock.calls), /private cache context/);
});

test("policy sync respects an HTTP-date Retry-After and handles concurrent cache and source failure", async () => {
    const cache = new Map<string, string>();
    const store = {
        async get(key: string) { return cache.get(key) ?? null; },
        async put(key: string, value: string) { cache.set(key, value); },
    };
    let calls = 0;
    const send = async () => {
        calls++;
        return new Response(null, { status: 429, headers: { "Retry-After": new Date(Date.now() + 3600000).toUTCString() } });
    };
    for (let i = 0; i < 2; i++) {
        const result = await handleCheckoutConfig(configRequest, { ...wooEnv, CHECKOUT_POLICY: store }, send);
        assert.equal(result.status, 503);
        assert(Number(result.headers.get("Retry-After")) > 3500);
    }
    assert.equal(calls, 1);
    const broken = { ...store, async get() { throw new Error("private cache context"); } };
    const result = await handleCheckoutConfig(configRequest, { ...wooEnv, CHECKOUT_POLICY: broken }, async () => { throw new Error("private source context"); });
    assert.equal(result.status, 503);
    assert.doesNotMatch(await result.text(), /private/);
});

test("checkout forwards a server-priced WooCommerce quote and stable retry fingerprint", async () => {
    let saved: { key: string; hash: string } | undefined;
    let calls = 0;
    const send: typeof fetch = async (url, init) => {
        calls++;
        assert.equal(String(url), wooEnv.WOO_ORDER_ENDPOINT);
        assert.equal(init?.redirect, "manual");
        assert.equal(init?.method, "POST");
        assert.equal(new Headers(init?.headers).get("X-Lavuon-Order-Secret"), wooEnv.WOO_ORDER_SECRET);
        assert(init?.signal);
        const body = JSON.parse(String(init?.body));
        assert.equal(body.turnstileToken, undefined);
        assert.equal(body.quotedUnitPrices, undefined);
        assert.equal(body.quotedShippingFee, undefined);
        assert.equal(body.customer.phone, "0912345678");
        assert.equal(body.quotedSizeLabels, undefined);
        assert.deepEqual(body.quote, { unitPrices: [119000], sizeLabels: ["200 g"], shippingFee: calls === 2 ? 30000 : null });
        assert.equal(body.items[0].unitPrice, undefined);
        assert.equal(body.items[0].variationId, 424);
        assert.match(body.requestHash, /^[a-f0-9]{64}$/);
        if (!saved) {
            saved = { key: body.checkoutId, hash: body.requestHash };
            return Response.json(wooReceipt, { status: 201 });
        }
        assert.equal(body.checkoutId, saved.key);
        if (body.requestHash !== saved.hash) return Response.json({ code: "lavuon_order_changed" }, { status: 409 });
        return Response.json(wooReceipt);
    };
    const first = await submitOrder({ ...input, items: [{ ...input.items[0], unitPrice: 1 }] }, wooEnv, send);
    assert.equal(first.status, 201);
    assert.equal(first.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await first.json(), wooReceipt);
    const retry = await submitOrder({ ...input, quotedShippingFee: 30000, turnstileToken: "fresh-token" }, wooEnv, send);
    assert.equal(retry.status, 200);
    assert.deepEqual(await retry.json(), wooReceipt);
    const conflict = await submitOrder({ ...input, notes: "changed" }, wooEnv, send);
    assert.equal(conflict.status, 409);
    assert.equal((await conflict.json()).code, "order_changed");
    assert.equal(calls, 3);
});

test("checkout requires a verified challenge for its hostname and action before contacting WooCommerce", async () => {
    const post = (body: unknown) => new Request("https://coffee.example/api/orders", {
        method: "POST", headers: { Origin: "https://coffee.example", "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const noFetch: typeof fetch = async () => assert.fail("Must not contact Turnstile or WooCommerce");
    assert.equal((await handleOrder(post({ ...input, turnstileToken: undefined }), wooEnv, noFetch)).status, 403);
    assert.equal((await handleOrder(post(input), { ...wooEnv, TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA" }, noFetch)).status, 503);
    for (const [body, status] of [
        [{ success: false, "error-codes": ["timeout-or-duplicate"] }, 403],
        [{ success: true, hostname: "other.example", action: "checkout_cod" }, 403],
        [{ success: true, hostname: "coffee.example", action: "other_action" }, 403],
        [{ success: false, "error-codes": ["internal-error"] }, 503],
    ] as const) {
        let calls = 0;
        const result = await handleOrder(post(input), wooEnv, async (url, init) => {
            calls++;
            assert.equal(String(url), verificationUrl);
            assert.equal((init?.body as URLSearchParams).get("response"), input.turnstileToken);
            return Response.json(body);
        });
        assert.equal(result.status, status);
        assert.equal(calls, 1);
    }
});

test("checkout config uses its own limiter and rejects over-limit reads before WordPress", async () => {
    let orderCalls = 0;
    const res = await worker.fetch(configRequest, {
        ...wooEnv,
        ORDER_RATE_LIMITER: { limit: async () => { orderCalls++; return { success: true }; } },
        CHECKOUT_CONFIG_RATE_LIMITER: { limit: async () => ({ success: false }) },
    });
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("Retry-After"), "60");
    assert.equal(orderCalls, 0);
});

test("checkout reports upstream unavailability without exposing the response body", async () => {
    for (const send of [
        async () => new Response("upsell challenge", { status: 200 }),
        async () => Response.redirect("https://other.example/checkout", 302),
        async () => Response.json({ orderNumber: "123", subtotal: 238000, shippingFee: 1000, total: 1 }, { status: 201 }),
        async () => Response.json({ message: "privateupstreamdiagnostic" }, { status: 500 }),
        async () => { throw new DOMException("timeout", "TimeoutError"); },
    ]) {
        const result = await submitOrder(input, wooEnv, send);
        assert.equal(result.status, 503);
        const body = await result.json();
        assert.equal(body.code, "order_uncertain");
        assert.doesNotMatch(JSON.stringify(body), /upsell challenge|privateupstreamdiagnostic|không bị tạo trùng|Chưa lưu/);
    }
});

test("checkout rejects misconfigured endpoints before calling out and maps catalog changes", async () => {
    const noFetch: typeof fetch = async () => { throw new Error("unexpected call"); };
    for (const endpoint of [undefined, "http://woocommerce.example/wp-json/lavuon/v1/cod-orders", "https://woocommerce.example/"]) {
        assert.equal((await submitOrder(input, { ...wooEnv, WOO_ORDER_ENDPOINT: endpoint }, noFetch)).status, 503);
    }
    const changed: typeof fetch = async () => Response.json({ code: "lavuon_product_changed" }, { status: 409 });
    const unavailable = await submitOrder(input, wooEnv, changed);
    assert.equal(unavailable.status, 409);
    assert.equal((await unavailable.json()).code, "product_changed");
    const shippingChanged = await submitOrder(input, wooEnv, async () => Response.json({ code: "lavuon_shipping_changed" }, { status: 409 }));
    assert.equal(shippingChanged.status, 409);
    assert.equal((await shippingChanged.json()).code, "shipping_changed");
    const checkoutConfig = { enabled: true, freeShippingThreshold: 500000, shippingFee: 25000 };
    const requote = await submitOrder(input, wooEnv, async () => Response.json({
        code: "lavuon_shipping_changed", data: { checkoutConfig: { ...checkoutConfig, ignored: "private" } },
    }, { status: 409 }));
    assert.deepEqual((await requote.json()).checkoutConfig, { ...checkoutConfig, turnstileSiteKey: "mock-site-key" });
    const paused = await submitOrder(input, wooEnv, async () => Response.json({ code: "lavuon_checkout_paused" }, { status: 503 }));
    assert.equal(paused.status, 503);
    assert.equal((await paused.json()).code, "checkout_paused");
});

test("missing or stale browser quotes only permit an existing receipt lookup, with line-specific corrections", async () => {
    const items = [...input.items, { ...robusta200g, variationId: 425, quantity: 1 }];
    const quotes = [undefined, [119000], [119000, 199000], [119000, 239000], [219000, 119000]];
    for (const quotedUnitPrices of quotes) {
        let posted;
        const result = await submitOrder({ ...input, items, quotedUnitPrices, quotedSizeLabels: ["200 g", "500 g"] }, wooEnv, async (_, init) => {
            posted = JSON.parse(String(init?.body)).quote;
            return Response.json({ code: "lavuon_product_changed" }, { status: 409 });
        });
        assert.equal(posted, null);
        assert.equal(result.status, 409);
        const body = await result.json();
        assert.equal(body.code, "price_changed");
        assert.deepEqual(body.quotedUnitPrices, [119000, 219000]);
        assert.equal(body.index, quotedUnitPrices?.[0] === 119000 ? 1 : 0);
        assert.equal(body.unitPrice, body.quotedUnitPrices[body.index]);
    }
    const changed = await submitOrder(input, wooEnv, async () => Response.json({
        code: "lavuon_price_changed", data: { index: 0, unitPrice: 125000, internal: "private" },
    }, { status: 409 }));
    const body = await changed.json();
    assert.equal(body.code, "price_changed");
    assert.equal(body.unitPrice, 125000);
    assert.equal(body.index, 0);
    assert.equal(body.quotedUnitPrices, undefined);
    assert.doesNotMatch(JSON.stringify(body), /private/);
});

test("a repurposed variation cannot be ordered at the same price with the wrong weight", async () => {
    for (const quotedSizeLabels of [undefined, ["500 g"]]) {
        const result = await submitOrder({ ...input, quotedSizeLabels }, wooEnv, async (_, init) => {
            assert.equal(JSON.parse(String(init?.body)).quote, null);
            return Response.json({ code: "lavuon_product_changed" }, { status: 409 });
        });
        assert.equal(result.status, 409);
        assert.equal((await result.json()).code, "product_changed");
    }
});

test("a lost response after commit recovers the original receipt with legacy hash, normalized phone and fresh verification", async () => {
    let commits = 0;
    const legacy = { checkoutId: input.checkoutId, customer: { ...input.customer, phone: "0912345678" }, items: input.items, notes: input.notes, website: "" };
    const hash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(legacy)))).toString("hex");
    const send: typeof fetch = async (_, init) => {
        const posted = JSON.parse(String(init?.body));
        if (posted.requestHash !== hash) return Response.json({ code: "lavuon_order_changed" }, { status: 409 });
        if (!commits) {
            commits++;
            throw new Error("response lost");
        }
        assert.equal(posted.quote, null);
        return Response.json(wooReceipt);
    };
    assert.equal((await (await submitOrder(input, wooEnv, send)).json()).code, "order_uncertain");
    for (const quotedUnitPrices of [undefined, [90000]]) {
        const retry = await submitOrder({
            ...input, turnstileToken: "fresh", quotedUnitPrices, quotedShippingFee: 0,
            customer: { ...input.customer, phone: "0912.345-678" },
        }, wooEnv, send);
        assert.equal(retry.status, 200);
        assert.deepEqual(await retry.json(), wooReceipt);
    }
    assert.equal(commits, 1);
});

test("creation requires an exact quote even when receipt arithmetic is correct, including free and unknown shipping", async () => {
    for (const quotedShippingFee of [null, 0, 25000]) {
        const subtotal = 238000;
        const request = { ...input, quotedShippingFee };
        const receipt = (amount: number, fee: number | null) => async () => Response.json({
            orderNumber: "123", subtotal: amount, shippingFee: fee, total: fee === null ? null : amount + fee,
        }, { status: 201 });
        assert.equal((await submitOrder(request, wooEnv, receipt(subtotal, quotedShippingFee))).status, 201);
        for (const send of [receipt(1, quotedShippingFee), receipt(subtotal + 100, quotedShippingFee), receipt(subtotal, quotedShippingFee === null ? 0 : null)]) {
            const result = await submitOrder(request, wooEnv, send);
            assert.equal(result.status, 503);
            assert.equal((await result.json()).code, "order_uncertain");
        }
        const missing = await submitOrder({ ...request, quotedUnitPrices: undefined }, wooEnv, receipt(subtotal, quotedShippingFee));
        assert.equal(missing.status, 503);
    }
});

test("order validation returns only a known field name before verification", async () => {
    const result = await submitOrder({ ...input, customer: { ...input.customer, phone: "wrong" } }, wooEnv, async () => assert.fail("Unexpected order request"));
    assert.equal(result.status, 400);
    const body = await result.json();
    assert.equal(body.code, "invalid_order");
    assert.equal(body.field, "phone");
    assert.doesNotMatch(JSON.stringify(body), /wrong/);
});

test("receipt alerts correlate retries using opaque references and never log checkout data", async t => {
    const log = t.mock.method(console, "error", () => {});
    const env = { ...wooEnv, ORDER_RATE_LIMITER: { async limit() { return { success: true }; } } };
    t.mock.method(globalThis, "fetch", async (url: string | URL | Request) => String(url) === verificationUrl
        ? Response.json({ success: true, hostname: "coffee.example", action: "checkout_cod" })
        : Response.json({ ...wooReceipt, subtotal: 1 }, { status: 201 }));
    const refs = new Set<string>();
    for (let i = 0; i < 2; i++) {
        const result = await worker.fetch(new Request("https://coffee.example/api/orders", {
            method: "POST",
            headers: { Origin: "https://coffee.example", "Content-Type": "application/json" },
            body: JSON.stringify(input),
        }), env);
        assert.equal(result.status, 503);
        const entry = log.mock.calls[i].arguments[0];
        assert.equal(entry.requestId, result.headers.get("X-Request-ID"));
        assert.match(entry.orderRef, /^[a-f0-9]{24}$/);
        refs.add(entry.orderRef);
        assert.equal(entry.outcome, "receipt_mismatch");
        assert.equal(entry.stage, "receipt");
        assert.equal(entry.orderAttempts, 1);
        for (const value of [input.checkoutId, input.customer.name, input.customer.address, "0912345678", input.turnstileToken, env.WOO_ORDER_SECRET!, env.TURNSTILE_SECRET_KEY!]) {
            assert(!JSON.stringify(entry).includes(value));
        }
    }
    assert.equal(refs.size, 1);
});
