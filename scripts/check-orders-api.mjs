import assert from "node:assert/strict";

const base = process.env.CHECKOUT_API_URL || "http://127.0.0.1:8787";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname)) throw new Error("Use a local Worker connected to a WooCommerce test site");
const input = {
    checkoutId: crypto.randomUUID(),
    customer: { name: "Khách kiểm thử API", phone: "0912345678", email: "", city: "Hồ Chí Minh", ward: "Phường kiểm thử", address: "123 Đường kiểm thử" },
    items: [{ slug: "trung-toan-coffee-robusta", variationId: 424, quantity: 2, unitPrice: 1 }],
    quotedUnitPrices: [119000],
    quotedSizeLabels: ["200 g"],
    notes: "LOCAL_INTEGRATION_TEST",
    website: "",
    subtotal: 1,
    turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
};
const post = (body, origin = "http://localhost:3000") =>
    fetch(`${base}/api/orders`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
const configResponse = await fetch(`${base}/api/checkout-config`);
assert.equal(configResponse.status, 200);
const config = await configResponse.json();
assert.equal(config.enabled, true, "Enable the storefront only on the disposable WooCommerce fixture");
input.quotedShippingFee = config.freeShippingThreshold !== null && 238000 >= config.freeShippingThreshold ? 0 : config.shippingFee;
const first = await post(input);
assert.equal(first.status, 201, await first.clone().text());
const receipt = await first.json();
assert.equal(receipt.subtotal, 238000, "Client prices must be ignored");
const repeat = await post(input);
assert.equal(repeat.status, 200);
assert.deepEqual(await repeat.json(), receipt, "Retry must return the same stored order");
assert.equal((await post({ ...input, items: [{ ...input.items[0], quantity: 3 }] })).status, 409);
assert.equal((await post({ ...input, checkoutId: crypto.randomUUID(), items: [{ slug: "missing", quantity: 1 }] })).status, 409);
assert.equal((await post(input, "https://other.example")).status, 403);
assert.equal((await fetch(`${base}/api/orders`)).status, 405);
console.log(`Passed local WooCommerce integration: ${receipt.orderNumber}; server pricing, durable insert, idempotent retry, conflicts and request guards.`);
