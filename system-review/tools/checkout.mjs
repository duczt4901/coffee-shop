// Run from repo root. No network listeners, real credentials or external requests.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.AUDIT_PLAYWRIGHT || "playwright");
const { build, version } = createRequire(require.resolve("wrangler"))("esbuild");
const options = { bundle: true, write: false, logLevel: "silent", metafile: true };
const backend = await build({ ...options, entryPoints: ["worker/index.ts"], platform: "node",
    format: "cjs", packages: "external" });
const worker = { exports: {} };
new Function("module", "require", backend.outputFiles[0].text)(worker, require);
const { handleOrder } = worker.exports;
const origin = "https://coffee.example";
const config = { enabled: true, freeShippingThreshold: null, shippingFee: 20000, turnstileSiteKey: "fixture" };
const env = { WOO_ORDER_ENDPOINT: "https://woo.example/wp-json/lavuon/v1/cod-orders",
    WOO_ORDER_SECRET: "fixture".repeat(6), TURNSTILE_SECRET_KEY: "fixture", TURNSTILE_SITE_KEY: "fixture" };

async function bundle(stale) {
    return build({ ...options, entryPoints: ["system-review/tools/harness.jsx"], jsx: "automatic",
        define: { "process.env.NODE_ENV": '"production"' },
        plugins: [{ name: "isolated-checkout", setup(b) {
            // The harness mounts real hooks only. UI imports are unused.
            b.onResolve({ filter: /^(next\/link|@\/components\/ui\/|\.\/ShippingAddressFields|.*\.module\.css$)/ },
                args => ({ path: args.path, namespace: "unused", sideEffects: false }));
            b.onLoad({ filter: /.*/, namespace: "unused" }, () => ({ contents: "module.exports={}" }));
            if (stale) b.onLoad({ filter: /products\.ts$/ }, ({path}) => ({
                contents: readFileSync(path, "utf8") +
                    "\nproducts.find(p=>p.slug==='trung-toan-coffee-robusta').variations.find(v=>v.id===425).priceVnd=199000;",
                loader: "ts",
            }));
        }}] });
}
const client = await bundle(false);
const oldClient = await bundle(true);
const browser = await chromium.launch({ executablePath: process.env.AUDIT_CHROME, headless: true });
const results = [];
async function run(name) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const store = new Map(), ids = [], statuses = [], errors = [];
    const release = Promise.withResolvers();
    const started = Promise.withResolvers();
    const lost = name.startsWith("lost");
    async function upstream(url, init) {
        if (String(url).startsWith("https://challenges.cloudflare.com/")) {
            return Response.json({ success: true, hostname: "coffee.example", action: "checkout_cod" });
        }
        assert.equal(String(url), env.WOO_ORDER_ENDPOINT);
        const { checkoutId, requestHash, quote, items } = JSON.parse(init.body);
        if (name === "lost-twice" && ids.length === 1) throw new DOMException("Lost before write", "TimeoutError");
        if (name === "product-change") return Response.json({code: "lavuon_product_changed"}, {status: 409});
        if (name === "late-original" && ids.length === 1) await release.promise;
        if (name === "late-original" && quote.shippingFee !== config.shippingFee) return Response.json({
            code:"lavuon_shipping_changed", data:{checkoutConfig:config},
        }, {status:409});
        if (name === "shipping-change" && ids.length === 1) return Response.json({
            code:"lavuon_shipping_changed", data:{checkoutConfig:{...config,shippingFee:25000}},
        }, {status:409});
        const previous = store.get(checkoutId);
        if (previous && name === "lost-bad-fee") return Response.json({
            ...previous.receipt, shippingFee:25000, total:previous.receipt.subtotal + 25000,
        });
        if (previous) return previous.requestHash === requestHash ? Response.json(previous.receipt) :
            Response.json({ code:"lavuon_order_changed" }, {status:409});
        if (!quote) return Response.json({code:"lavuon_product_changed"},{status:400});
        const subtotal = items.reduce((s,item,i) => s + item.quantity * quote.unitPrices[i], 0);
        const shippingFee = quote.shippingFee;
        const receipt = { orderNumber: String(store.size+1), subtotal, shippingFee, total: subtotal + shippingFee };
        store.set(checkoutId, { requestHash, receipt });
        if (lost && ids.length === (name === "lost-twice" ? 2 : 1)) throw new DOMException("Lost after write", "TimeoutError");
        if (name === "bad-replay") {
            receipt.subtotal = 1;
            receipt.total = 1 + shippingFee;
        }
        if (name === "switch" || name === "two-tabs" || name === "tabs-edited") { started.resolve(); await release.promise; }
        return Response.json(receipt, { status: 201 });
    }
    const code = (name.startsWith("stale") ? oldClient : client).outputFiles[0].text;
    await context.route("**/*", async route => {
        const req = route.request(), url = new URL(req.url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === "/") return route.fulfill({contentType:"text/html",body:'<div id="root"></div><script src="/app.js"></script>'});
        if (url.pathname === "/app.js") return route.fulfill({ contentType:"text/javascript", body:code });
        if (url.pathname === "/api/checkout-config") return route.fulfill({
            json:["late-original","lost-twice","lost-bad-fee"].includes(name) && ids.length === 1 ? {...config,shippingFee:25000} : config,
        });
        if (url.pathname !== "/api/orders" || req.method() !== "POST") return route.abort();
        ids.push(req.postDataJSON().checkoutId);
        if (name === "unknown-error") {
            statuses.push(503);
            return route.fulfill({status:503, json:{code:"unknown_error"}});
        }
        const pending = handleOrder(new Request(req.url(), { method:"POST", body:req.postData(),
            headers:{Origin:origin, "Content-Type":"application/json"} }), env, upstream);
        if (name === "late-original" && ids.length === 1) {
            pending.then(reply => started.resolve(reply.status), started.reject);
            return route.abort("timedout");
        }
        const reply = await pending;
        statuses.push(reply.status);
        const json = await reply.json();
        if (!reply.ok) errors.push(json.error);
        return route.fulfill({ status:reply.status, json });
    });
    try {
        const page = await context.newPage();
        page.on("pageerror", err => console.error(err.message));
        page.setDefaultTimeout(20000);
        const ready = () => page.waitForSelector("#buy:enabled");
        await page.goto(origin);
        await ready();
        const shown = await page.evaluate(() => window.state.subtotal);
        const submit = () => page.click("#buy");
        const settled = () => page.waitForFunction(() => !window.state.sending && !!(window.state.error || window.state.receipt));
        let other;
        if (name === "two-tabs" || name === "tabs-edited") {
            other = await context.newPage();
            await other.goto(origin);
            await other.waitForSelector("#buy:enabled");
        }
        if (name === "storage") await page.evaluate(() => {
            Storage.prototype.setItem = () => { throw new DOMException("Fixture storage full", "QuotaExceededError"); };
        });
        if (name === "before-post") await page.evaluate(() => {
            window.turnstile.execute = () => { window.verifying = true; };
        });
        await submit();
        if (other) {
            await Promise.race([started.promise, page.waitForTimeout(5000)]);
            if (name === "tabs-edited") {
                await other.click("#drop-other");
                await page.waitForFunction(() => window.state.count === 1);
            }
            await other.click("#buy");
            await other.waitForFunction(() => !window.state.sending && !!window.state.error);
            assert.match(await other.evaluate(() => window.state.error), /tab khác/);
            release.resolve();
        }
        if (name === "before-post") {
            await page.waitForFunction(() => window.verifying);
            await page.click("#switch");
            await page.waitForFunction(() => window.state.variation === 424);
            await page.evaluate(() => window.turnstile.success("fixture-token"));
        }
        if (name === "switch") {
            await Promise.race([started.promise, page.waitForTimeout(3000)]);
            await page.click("#switch");
            await page.waitForFunction(() => window.state.variation === 424);
            release.resolve();
        }
        await settled();
        if (name === "late-original") {
            await page.reload();
            await ready();
            await submit();
            await settled();
            await page.fill("[name=address]", "Changed address");
            await submit();
            await settled();
            release.resolve();
            statuses.push(await started.promise);
        }
        if (name === "tabs-edited") {
            await other.click("#buy");
            await other.waitForFunction(() => !window.state.sending && window.state.error.includes("đã được ghi nhận"));
            await other.fill("[name=notes]", "Delivery instructions changed");
            await other.click("#buy");
            await other.waitForFunction(() => !window.state.sending && window.state.error.includes("đã được ghi nhận"));
        }
        if (lost || name === "shipping-change" || name === "bad-replay" || name === "unknown-error") {
            if (["lost-reload","lost-twice","lost-bad-fee"].includes(name)) { await page.reload(); await ready(); }
            if (name === "lost-phone") await page.fill("[name=phone]", "0900 000 000");
            if (name === "lost-edited" || name === "unknown-error") await page.fill("[name=address]", "Changed address");
            await submit();
            await settled();
        }
        if (name === "lost-twice" || name === "lost-bad-fee") {
            await page.reload();
            await ready();
            await submit();
            await settled();
        }
        if (name === "purchase-again") {
            await page.click("#restock");
            await page.reload();
            await ready();
            await submit();
            await settled();
        }
        if (name === "stale-confirm") {
            assert.equal(await page.isDisabled("#buy"),true);
            assert.equal(store.size,0);
            await page.click("#accept");
            await submit();
            await settled();
        }
        const final = await page.evaluate(() => window.state);
        assert.ok((name === "before-post" || ids.length) && ids.every(Boolean));
        let countAfterReload;
        if (name === "storage") {
            await page.reload();
            await page.waitForFunction(() => window.state?.count > 0);
            countAfterReload = await page.evaluate(() => window.state.count);
        }
        const uniqueIds = new Set(ids).size;
        const receipt = final.receipt;
        const criteria = {
            "lost-twice": () => statuses.join() === "503,503,200" && uniqueIds === 1 && store.size === 1 && receipt?.shippingFee === 25000,
            "lost-bad-fee": () => statuses.join() === "503,200,200" && uniqueIds === 1 && store.size === 1 && !receipt && !!final.error && final.count === 2,
            "late-original": () => ids.length === 2 && statuses.join() === "409,201" && uniqueIds === 1 && store.size === 1 && !receipt && !!final.error,
            "lost-retry": () => store.size === 1 && uniqueIds === 1 && receipt && final.count === 1,
            "lost-reload": () => store.size === 1 && receipt && final.count === 1,
            "lost-phone": () => store.size === 1 && receipt && final.count === 1,
            "shipping-change": () => statuses[0] === 409 && uniqueIds === 1 && store.size === 1 && receipt?.shippingFee === 25000,
            stale: () => store.size === 0 && statuses[0] === 409,
            switch: () => receipt?.subtotal === shown && final.variation === 424 && final.count === 2 && !!final.warning,
            "product-change": () => statuses[0] === 409 && store.size === 0,
            "storage": () => countAfterReload === final.count,
            "before-post": () => ids.length === 0,
            "two-tabs": () => ids.length === 1 && store.size === 1 && final.count === 1 && !!receipt,
            "tabs-edited": () => ids.length === 1 && store.size === 1 && final.count === 1 && !!final.warning,
            "unknown-error": () => ids.length === 1 && !receipt && !!final.error,
            "bad-replay": () => statuses.join() === "503,200" && !receipt && !!final.error && final.count === 2,
            "lost-edited": () => ids.length === 1 && store.size === 1 && !!final.error && !receipt,
            "purchase-again": () => store.size === 2 && uniqueIds === 2 && receipt?.orderNumber === "2",
            "stale-confirm": () => statuses.join() === "409,201" && store.size === 1 && receipt?.subtotal === 219000,
        };
        results.push({ name, passed: Boolean(criteria[name]()), shown, statuses, uniqueIds,
            simulatedOrders: store.size, errors, selectedAtEnd: final.variation, countAfterReload,
            selectedSubtotalAtEnd: final.subtotal, remainingCartCount: final.count, warning:final.warning, receipt });
    } finally {
        release.resolve();
        await context.close();
    }
}
try {
    for (const id of ["lost-retry","lost-reload","lost-phone","shipping-change","stale","before-post","switch","product-change","storage",
        "two-tabs","lost-edited","purchase-again","stale-confirm","tabs-edited","unknown-error","bad-replay","late-original","lost-twice","lost-bad-fee"]) await run(id);
    const inputs = [...new Set([backend,client].flatMap(b => Object.keys(b.metafile.inputs)))]
        .filter(p => /^(src|worker|system-review)\//.test(p)).sort();
    inputs.push("system-review/tools/checkout.mjs","wordpress/lavuon-cod-orders/lavuon-cod-orders.php");
    const hashes = Object.fromEntries(inputs.map(file=>[file,createHash("sha256").update(readFileSync(file)).digest("hex")]));
    console.log(JSON.stringify({ node:process.version, chrome:browser.version(), esbuild:version,
        scope:"React hooks + handleOrder. Fake DOM shell, Turnstile, config and Woo receipt store. PHP hashed for reference only.",
        results, hashes },null,2));
    if (results.some(r => !r.passed)) process.exitCode = 1;
} finally {
    await browser.close();
}
