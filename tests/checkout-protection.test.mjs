import assert from "node:assert/strict";
import { test } from "node:test";
import { importTypeScript } from "../scripts/lib/import-typescript.mjs";

const { protectCheckout } = await importTypeScript(new URL("../worker/checkout-protection.ts", import.meta.url));

function request(host = "lavuon.example", path = "/api/orders") {
    return new Request(`https://${host}${path}?name=customer-sample`, {
        method: "POST",
        headers: { "CF-Connecting-IP": "203.0.113.8", "Content-Type": "application/json" },
        body: JSON.stringify({ phone: "0900000000", name: "customer-sample" }),
    });
}

function expectLog(log, status, outcome, stage = "rate_limit") {
    assert.equal(log.mock.callCount(), 1);
    const [{ arguments: args }] = log.mock.calls;
    assert.equal(args.length, 1);
    const [entry] = args;
    assert.ok(Number.isInteger(entry.durationMs) && entry.durationMs >= 0);
    assert.match(entry.requestId, /^[a-f0-9-]{36}$/);
    assert.deepEqual(entry, { event: "checkout_order_request", requestId: entry.requestId, orderAttempts: 0, stage, outcome, status, durationMs: entry.durationMs });
}

test("checkout passes the successful order response through and logs no request or order data", async (t) => {
    const log = t.mock.method(console, "info", () => {});
    const limiter = t.mock.fn(async () => ({ success: true }));
    const receipt = Response.json({ orderNumber: "COD-1234" }, { status: 201 });
    const submit = t.mock.fn(async () => receipt);
    assert.equal(await protectCheckout(request(), { ORDER_RATE_LIMITER: { limit: limiter } }, submit), receipt);
    assert.deepEqual(limiter.mock.calls[0].arguments, [{ key: "203.0.113.8" }]);
    assert.equal(submit.mock.callCount(), 1);
    expectLog(log, 201, "order_response", "validation");
    assert.equal(receipt.headers.get("X-Request-ID"), log.mock.calls[0].arguments[0].requestId);
});

test("checkout throttles before reading the body or contacting the order system", async (t) => {
    const log = t.mock.method(console, "info", () => {});
    const limiter = t.mock.fn(async () => ({ success: false }));
    const submit = t.mock.fn();
    const input = request("lavuon.example", "/api/orders/");
    const response = await protectCheckout(input, { ORDER_RATE_LIMITER: { limit: limiter } }, submit);
    assert.equal(response.status, 429);
    assert.equal(response.headers.get("retry-after"), "60");
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(typeof (await response.json()).error, "string");
    assert.deepEqual(limiter.mock.calls[0].arguments, [{ key: "203.0.113.8" }]);
    assert.equal(input.bodyUsed, false);
    assert.equal(submit.mock.callCount(), 0);
    expectLog(log, 429, "rate_limited");
});

test("checkout reports a broker failure without sending an unthrottled order or logging its cause", async (t) => {
    const log = t.mock.method(console, "error", () => {});
    const limiter = t.mock.fn(async () => { throw new Error("secret error context"); });
    const submit = t.mock.fn();
    const response = await protectCheckout(request(), { ORDER_RATE_LIMITER: { limit: limiter } }, submit);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(submit.mock.callCount(), 0);
    expectLog(log, 503, "rate_limiter_unavailable");
});

test("checkout requires the limiter in production and allows direct local development", async (t) => {
    const error = t.mock.method(console, "error", () => {});
    const info = t.mock.method(console, "info", () => {});
    const submit = t.mock.fn(async () => new Response(null, { status: 201 }));
    assert.equal((await protectCheckout(request(), {}, submit)).status, 503);
    assert.equal(submit.mock.callCount(), 0);
    expectLog(error, 503, "rate_limiter_unconfigured");
    assert.equal((await protectCheckout(request("localhost"), {}, submit)).status, 201);
    assert.equal(submit.mock.callCount(), 1);
    expectLog(info, 201, "order_response", "validation");
});

test("checkout reports unexpected order errors without exposing the upstream error", async (t) => {
    const log = t.mock.method(console, "error", () => {});
    const submit = t.mock.fn(async () => { throw new Error("upstream secret error context"); });
    const response = await protectCheckout(request(), { ORDER_RATE_LIMITER: { limit: async () => ({ success: true }) } }, submit);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.doesNotMatch(await response.text(), /secret error context/);
    expectLog(log, 503, "order_uncertain", "validation");
});
