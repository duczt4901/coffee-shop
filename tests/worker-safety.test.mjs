import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { importTypeScript, typeScriptModuleURL } from "../scripts/lib/import-typescript.mjs";

const products = typeScriptModuleURL(new URL("../src/data/products.ts", import.meta.url));
const commerce = typeScriptModuleURL(new URL("../src/lib/commerce.ts", import.meta.url), { "../data/products": products });
const orders = typeScriptModuleURL(new URL("../src/lib/orders.ts", import.meta.url), {
    zod: import.meta.resolve("zod"),
    "./commerce": commerce,
});
const checkoutConfig = typeScriptModuleURL(new URL("../src/lib/checkout-config.ts", import.meta.url), {
    "../data/page-content": typeScriptModuleURL(new URL("../src/data/page-content.ts", import.meta.url)),
});
const wooOrders = typeScriptModuleURL(new URL("../worker/woocommerce-order.ts", import.meta.url), {
    zod: import.meta.resolve("zod"),
    "../src/lib/orders": orders,
    "../src/lib/checkout-config": checkoutConfig,
});
const protection = typeScriptModuleURL(new URL("../worker/checkout-protection.ts", import.meta.url));
const challenge = typeScriptModuleURL(new URL("../worker/checkout-challenge.ts", import.meta.url), {
    "../src/lib/checkout-challenge": typeScriptModuleURL(new URL("../src/lib/checkout-challenge.ts", import.meta.url)),
});
const sync = typeScriptModuleURL(new URL("../worker/sync.ts", import.meta.url));
const seed = JSON.parse(readFileSync(new URL("../public/data/vietnam-addresses.json", import.meta.url), "utf8"));
const addresses = typeScriptModuleURL(new URL("../src/lib/vietnam-addresses.ts", import.meta.url));
const addressWorker = typeScriptModuleURL(new URL("../worker/address-catalog.ts", import.meta.url), {
    "./sync": sync,
    "../src/lib/vietnam-addresses": addresses,
    "../public/data/vietnam-addresses.json": `data:text/javascript,export const version=${JSON.stringify(seed.version)}`,
});
const { refreshAddressCatalog } = await import(addressWorker);
const zaloReceipt = typeScriptModuleURL(new URL("../worker/zalo-receipt.ts", import.meta.url), {
    "./woocommerce-order": wooOrders, "../src/lib/orders": orders, "../src/lib/commerce": commerce,
    "../wordpress/zalo-template.json": "data:text/javascript,export default " +
        encodeURIComponent(readFileSync(new URL("../wordpress/zalo-template.json", import.meta.url), "utf8")),
    "../src/lib/checkout-config": checkoutConfig,
});
const { default: worker } = await importTypeScript(new URL("../worker/index.ts", import.meta.url), {
    "./order-sync": typeScriptModuleURL(new URL("../worker/order-sync.ts", import.meta.url), {
        zod: import.meta.resolve("zod"), "./woocommerce-order": wooOrders,
    }),
    "./order-lookup": typeScriptModuleURL(new URL("../worker/order-lookup.ts", import.meta.url), {
        "../src/lib/commerce": commerce,
    }),
    "../src/data/sales-policy": typeScriptModuleURL(new URL("../src/data/sales-policy.ts", import.meta.url), {
        "./page-content": typeScriptModuleURL(new URL("../src/data/page-content.ts", import.meta.url)),
    }),
    "../src/lib/checkout-config": checkoutConfig,
    "../src/lib/orders": orders,
    "../src/lib/commerce": commerce,
    "./woocommerce-order": wooOrders,
    "./zalo-receipt": zaloReceipt,
    "./order-processing": typeScriptModuleURL(new URL("../worker/order-processing.ts", import.meta.url), {
        "../src/lib/checkout-config": checkoutConfig, "./woocommerce-order": wooOrders, "./zalo-receipt": zaloReceipt,
    }),
    "./checkout-protection": protection,
    "./checkout-challenge": challenge,
    "./contact": typeScriptModuleURL(new URL("../worker/contact.ts", import.meta.url), {
        "../src/lib/contact-topics": typeScriptModuleURL(new URL("../src/lib/contact-topics.ts", import.meta.url)),
        "./checkout-challenge": challenge,
    }),
    "./analytics": typeScriptModuleURL(new URL("../worker/analytics.ts", import.meta.url), {
        zod: import.meta.resolve("zod"),
        "../src/data/products": products,
    }),
    "./sync": sync,
    "../src/lib/vietnam-addresses": addresses,
    "./address-catalog": addressWorker,
});

test("Zalo webhook accepts a recent private /id with both secrets and replies only to that chat", async t => {
    const env = { ZALO_PAIR_CODE: "pair12345678", ZALO_BOT_TOKEN: "demo-token",
        ZALO_WEBHOOK_SECRET: "webhook-secret-for-local-testing-only", ZALO_CUSTOMER_MODE: "off", ZALO_OWNER_ENABLED: "false" };
    const message = { chat: { id: "mine", chat_type: "PRIVATE" }, from: { is_bot: false },
        text: "/id pair12345678", date: Date.now(), message_id: "msg" };
    const calls = [], tasks = [];
    t.mock.method(globalThis, "fetch", async (url, init) => {
        calls.push({ method: url.split("/").pop(), body: JSON.parse(init.body), redirect: init.redirect });
        return Response.json({ ok: true, result: { message_id: "reply" } });
    });
    const path = "https://lavuon.cafe/api/zalo/webhook";
    const run = async ({ extra, change, url = path, secret = env.ZALO_WEBHOOK_SECRET } = {}) => {
        const request = new Request(url, { method: "POST", headers: { "X-Bot-Api-Secret-Token": secret },
            body: JSON.stringify({ event_name: "message.text.received", message: { ...message, ...change } }) });
        return (await worker.fetch(request, { ...env, ...extra }, { waitUntil: task => tasks.push(task) })).status;
    };
    assert.equal((await worker.fetch(new Request(path), env)).status, 405);
    assert.equal(await run({ secret: "invalid" }), 403);
    assert.equal(await run({ extra: { ZALO_WEBHOOK_SECRET: "" }, secret: "" }), 403);
    const shortKey = { ZALO_WEBHOOK_SECRET: "test-key-123" };
    assert.equal(await run({ extra: shortKey, secret: shortKey.ZALO_WEBHOOK_SECRET, change: { text: "ping" } }), 200);
    assert.equal(await run({ extra: { ...shortKey, ZALO_CUSTOMER_MODE: "buyer_bot" }, secret: shortKey.ZALO_WEBHOOK_SECRET }), 403);
    assert.equal(await run({ extra: { ZALO_WEBHOOK_SECRET: env.ZALO_PAIR_CODE }, secret: env.ZALO_PAIR_CODE }), 403);
    assert.equal(await run({ url: path.replace("lavuon.cafe", "preview.example") }), 403);
    for (const extra of [{ ZALO_CHAT_ID: "saved" }, { ZALO_OWNER_ENABLED: "true" },
        { ZALO_PAIR_CODE: "" }, { ZALO_BOT_TOKEN: "" }]) assert.equal(await run({ extra }), 200);
    for (const change of [{ text: "/id wrong" }, { text: "/id" }, { chat: { id: "group", chat_type: "GROUP" } },
        { date: Date.now() - 360000 }, { date: "invalid" }, { from: { is_bot: true } }]) {
        assert.equal(await run({ change }), 200);
    }
    assert.equal(calls.length, 0);
    assert.equal(await run(), 200);
    await Promise.all(tasks);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, "sendMessage");
    assert.equal(calls[0].redirect, "manual");
    assert.equal(calls[0].body.chat_id, "mine");
    assert.match(calls[0].body.text, /mine/);
    assert.doesNotMatch(calls[0].body.text, /pair12345678|demo-token|webhook-secret/);
});

test("landing and catalog routes work without WooCommerce or a rate limiter", async () => {
    const env = {
        ASSETS: { async fetch(request) { return new Response(new URL(request.url).pathname); } },
    };
    for (const path of ["/", "/san-pham/"]) {
        const response = await worker.fetch(new Request(`https://lavuon.example${path}`), env);
        assert.equal(response.status, 200);
        assert.equal(await response.text(), path);
    }
});

function addressStore(version = seed.version, value = JSON.stringify(seed)) {
    const store = {
        entry: { metadata: { version }, value },
        writes: 0,
        async get(key) {
            assert.equal(key, "retry-after");
            return store.until ?? null;
        },
        async getWithMetadata(key) {
            assert.equal(key, "current");
            return store.entry;
        },
        async put(key, value, { metadata }) {
            if (key === "retry-after") {
                store.until = value;
                return;
            }
            assert.equal(key, "current");
            store.writes++;
            store.entry = { value, metadata };
        },
    };
    return store;
}

const nextVersion = new Date(Date.parse(seed.version) + 86_400_000).toISOString().slice(0, 10);
const addressFiles = {
    "meta.json": { built: nextVersion, files: { tinh: { rows: 2 }, xa: { rows: 2 } } },
    "tinh.json": { ngay: nextVersion, dong: [
        { ma_tinh: "01", ten_day_du: "Thành phố Hà Nội", so_don_vi_cap_xa: 1 },
        { ma_tinh: "79", ten_day_du: "Thành phố Hồ Chí Minh", so_don_vi_cap_xa: 1 },
    ] },
    "xa.json": { ngay: nextVersion, dong: [
        { ma_xa: "00004", ten: "Phường Ba Đình", ma_tinh: "01" },
        { ma_xa: "26734", ten: "Phường Sài Gòn", ma_tinh: "79" },
    ] },
};
const serveAddresses = files => async url => {
    const file = files[new URL(url).pathname.split("/").at(-1)];
    return file ? Response.json(file) : new Response(null, { status: 503 });
};

test("address sync publishes a complete new catalogue once and serves it without upstream requests", async () => {
    const store = addressStore();
    await refreshAddressCatalog(store, serveAddresses(addressFiles));
    assert.equal(store.writes, 1);
    assert.deepEqual(JSON.parse(store.entry.value), {
        version: nextVersion,
        provinces: [["01", "Thành phố Hà Nội"], ["79", "Thành phố Hồ Chí Minh"]],
        wards: { "01": [["00004", "Phường Ba Đình"]], "79": [["26734", "Phường Sài Gòn"]] },
    });
    await refreshAddressCatalog(store, async url => {
        assert.match(url, /meta\.json$/);
        return Response.json(addressFiles["meta.json"]);
    });
    assert.equal(store.writes, 1);
    const response = await worker.fetch(new Request("https://lavuon.example/data/vietnam-addresses.json"), {
        ADDRESS_CATALOG: store,
        ASSETS: { fetch() { throw new Error("Unexpected fallback"); } },
    });
    assert.equal(await response.text(), store.entry.value);
});

test("address sync retains the last good catalogue after an outage, incomplete data or a version mismatch", async () => {
    const store = addressStore();
    const original = store.entry;
    const invalidCatalogues = [
        {},
        { ...addressFiles, "xa.json": { ...addressFiles["xa.json"], dong: addressFiles["xa.json"].dong.slice(0, 1) } },
        { ...addressFiles, "xa.json": { ...addressFiles["xa.json"], ngay: seed.version } },
        { ...addressFiles, "xa.json": { ...addressFiles["xa.json"], dong: [{ ma_xa: "00004", ten: "Phường mới", ma_tinh: "00" }, addressFiles["xa.json"].dong[1]] } },
    ];
    for (const files of invalidCatalogues) {
        await assert.rejects(refreshAddressCatalog(store, serveAddresses(files)));
        assert.equal(store.entry, original);
    }
    assert.equal(store.writes, 0);
});

test("address route serves its bundled fallback when no update exists or KV is unavailable", async () => {
    const duplicates = { ...seed, provinces: [seed.provinces[1], ...seed.provinces.slice(1)] };
    const invalid = [
        addressStore(seed.version, "{"),
        addressStore(seed.version, "{}"),
        addressStore(nextVersion),
        addressStore("9999-12-31", JSON.stringify({ ...seed, version: "9999-12-31" })),
        addressStore(seed.version, JSON.stringify(duplicates)),
        addressStore(seed.version, JSON.stringify({ ...seed, wards: { ...seed.wards, "01": [] } })),
        addressStore(seed.version, JSON.stringify({ ...seed, wards: { ...seed.wards, "01": [["00004", ""]] } })),
    ];
    for (const store of [undefined, addressStore("2000-01-01"), ...invalid, { async getWithMetadata() { throw new Error("Unavailable"); } }]) {
        const response = await worker.fetch(new Request("https://lavuon.example/data/vietnam-addresses.json"), {
            ADDRESS_CATALOG: store,
            ASSETS: { fetch: async () => new Response("bundled") },
        });
        assert.equal(await response.text(), "bundled");
    }
});

test("address sync can repair corrupt current metadata and waits out a source Retry-After", async () => {
    const store = addressStore(nextVersion, "{}");
    await assert.rejects(refreshAddressCatalog(store, async () => new Response(null, { status: 429, headers: { "Retry-After": "7200" } })), /source_retry_after/);
    let calls = 0;
    await assert.rejects(refreshAddressCatalog(store, async () => { calls++; }), /source_retry_after/);
    assert.equal(calls, 0);
    assert.equal(store.writes, 0);
    store.until = String(Date.now() - 1);
    await refreshAddressCatalog(store, serveAddresses(addressFiles));
    assert.equal(store.writes, 1);
    assert.equal(store.entry.metadata.wards, 2);
});
