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
const wooOrders = typeScriptModuleURL(new URL("../worker/woocommerce-order.ts", import.meta.url), {
    zod: import.meta.resolve("zod"),
    "../src/lib/orders": orders,
    "../src/lib/checkout-config": typeScriptModuleURL(new URL("../src/lib/checkout-config.ts", import.meta.url)),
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
const { default: worker } = await importTypeScript(new URL("../worker/index.ts", import.meta.url), {
    "../src/lib/orders": orders,
    "../src/lib/commerce": commerce,
    "./woocommerce-order": wooOrders,
    "./zalo-receipt": typeScriptModuleURL(new URL("../worker/zalo-receipt.ts", import.meta.url), {
        "../src/lib/orders": orders, "../src/lib/commerce": commerce,
    }),
    "./order-processing": typeScriptModuleURL(new URL("../worker/order-processing.ts", import.meta.url), { "./woocommerce-order": wooOrders }),
    "./checkout-protection": protection,
    "./checkout-challenge": challenge,
    "./sync": sync,
    "../src/lib/vietnam-addresses": addresses,
    "./address-catalog": addressWorker,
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
