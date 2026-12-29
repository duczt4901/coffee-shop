// Opt-in integration check against a disposable loopback Worker and WooCommerce only.
import assert from "node:assert/strict";
import { importTypeScript } from "./lib/import-typescript.mjs";

const base = process.env.CHECKOUT_API_URL || "http://127.0.0.1:8787";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw new Error("Loopback Worker required");
const config = await fetch(base + "/api/checkout-config", { redirect: "error" });
assert.equal(config.status, 200);
const policy = await config.json();
assert.equal(policy.enabled, true);
assert.equal(policy.shippingFee, 30000);
assert.equal(policy.freeShippingThreshold, 500000);
assert.equal((await fetch(base + "/api/orders", {redirect:"error"})).status, 405);
if (process.env.CREATE_LOCAL_COD_ORDER === "yes") {
    const {input} = await importTypeScript(new URL("../tests/fixtures/woo-v3.ts", import.meta.url));
    const reference = crypto.randomUUID();
    console.log("Disposable WooCommerce order reference", reference);
    const send = () => fetch(base + "/api/orders", {
        method: "POST", redirect:"error", signal:AbortSignal.timeout(57000),
        headers: { Origin:"http://localhost:3000", "Content-Type":"application/json" },
        body: JSON.stringify({...input, reference, turnstileToken:"XXXX.DUMMY.TOKEN.XXXX"}),
    });
    const responses = process.env.CHECK_LOCAL_COD_GUARD === "yes"
        ? await Promise.all([send(), send()]) : [await send()];
    let lookupCode;
    for (const response of responses) {
        assert.equal(response.status, 202);
        const receipt = await response.json();
        assert.equal(receipt.accepted, true);
        assert.equal(receipt.reference, reference);
        assert.match(receipt.orderNumber, /^\d{10,}$/);
        assert.match(receipt.lookupCode, /^[A-F0-9]{4}(-[A-F0-9]{4}){5}$/);
        lookupCode ??= receipt.lookupCode;
        assert.equal(receipt.lookupCode, lookupCode);
    }
    console.log("Verify one D1 record and at most one local Woo order for", reference);
} else console.log("Policy and method checks passed. No order submitted.");
