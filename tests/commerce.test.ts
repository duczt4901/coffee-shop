import assert from "node:assert/strict";
import { test } from "node:test";
import { formatListingPrice, formatPrice, getShipping, readCart } from "../src/lib/commerce";
import { orderSchema, priceOrder } from "../src/lib/orders";
import worker, { handleOrder, type Env } from "../worker/index";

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
test("enabled checkout exposes shipping config and still validates order requests", async () => {
    const env = {
        ASSETS: { async fetch() { throw new Error("The API must not use static assets"); } },
        ORDER_RATE_LIMITER: { async limit() { return { success: true }; } },
    } satisfies Env;
    const config = await worker.fetch(new Request("https://lavuon.example/api/checkout-config"), env);
    assert.equal(config.status, 200);
    assert.equal((await config.json() as { shippingFee: null }).shippingFee, null);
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
    const result = priceOrder([itemWithClientPrice], "30000");
    assert.equal(result.subtotal, 238000);
    assert.equal(result.total, 268000);
    assert.throws(() => priceOrder([{ slug: "deleted", quantity: 1 }]));
    assert.throws(() =>
        priceOrder([
            { ...robusta200g, quantity: 1 },
            { ...robusta200g, quantity: 1 },
        ]),
    );
});

test("shipping threshold and unconfigured fees are explicit", () => {
    assert.equal(getShipping(499999), null);
    assert.equal(getShipping(500000), 0);
    assert.equal(getShipping(499999, "30000"), 30000);
    assert.equal(getShipping(500000, "30000"), 0);
    assert.throws(() => getShipping(100000, "-1"));
    assert.throws(() => getShipping(100000, "oops"));
    assert.equal(priceOrder([{ ...robusta200g, quantity: 5 }]).total, 595000);
});

test("checkout validates customer fields, normalizes phone numbers and rejects honeypot content", () => {
    assert.equal(orderSchema.parse(input).customer.phone, "0912345678");
    assert.equal(orderSchema.safeParse({ ...input, website: "bot" }).success, false);
    assert.equal(orderSchema.safeParse({ ...input, items: [{ ...robusta200g, quantity: 0 }] }).success, false);
    assert.equal(orderSchema.safeParse({ ...input, customer: { ...input.customer, phone: "123" } }).success, false);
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
} as Env;
const submitOrder = (body: unknown, env: Env, send: typeof fetch) => handleOrder(
    new Request("https://coffee.example/api/orders", {
        method: "POST",
        headers: { Origin: "https://coffee.example", "Content-Type": "application/json" },
        body: JSON.stringify(body),
    }),
    env,
    send,
);
const wooReceipt = { orderNumber: "123", subtotal: 238000, shippingFee: null, total: null };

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
        assert.equal(body.customer.phone, "0912345678");
        assert.deepEqual(body.quote, { unitPrices: [119000], shippingFee: null });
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
    const retry = await submitOrder(input, wooEnv, send);
    assert.equal(retry.status, 200);
    assert.deepEqual(await retry.json(), wooReceipt);
    assert.equal((await submitOrder({ ...input, notes: "changed" }, wooEnv, send)).status, 409);
    assert.equal(calls, 3);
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
        assert.doesNotMatch(await result.text(), /upsell challenge|privateupstreamdiagnostic/);
    }
});

test("checkout rejects misconfigured endpoints before calling out and maps catalog changes", async () => {
    const noFetch: typeof fetch = async () => { throw new Error("unexpected call"); };
    for (const endpoint of [undefined, "http://woocommerce.example/wp-json/lavuon/v1/cod-orders", "https://woocommerce.example/"]) {
        assert.equal((await submitOrder(input, { ...wooEnv, WOO_ORDER_ENDPOINT: endpoint }, noFetch)).status, 503);
    }
    const changed: typeof fetch = async () => Response.json({ code: "lavuon_product_changed" }, { status: 409 });
    assert.equal((await submitOrder(input, wooEnv, changed)).status, 400);
});
