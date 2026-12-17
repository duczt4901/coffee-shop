// Run from repo root. No network listeners, real credentials or external requests.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { importTypeScript } from "../../scripts/lib/import-typescript.mjs";
const {mockWoo,env,origin:target}=await importTypeScript(new URL("../../tests/fixtures/woo-v3.ts",import.meta.url));
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.AUDIT_PLAYWRIGHT || "playwright");
const { build } = createRequire(require.resolve("wrangler"))("esbuild");
const options = { bundle: true, write: false, logLevel: "silent", metafile: true };
const backend = await build({ ...options, entryPoints: ["worker/index.ts"], platform: "node",
    format: "cjs", packages: "external" });
const worker = { exports: {} };
new Function("module", "require", backend.outputFiles[0].text)(worker, require);
const { handleOrder } = worker.exports;
const origin = "https://coffee.example";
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
async function check(name) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const m = mockWoo();
    const pending = Promise.withResolvers();
    const release = Promise.withResolvers();
    const calls = [];
    const delayed = ["switch", "two-tabs", "cart-changed", "double-click"].includes(name);
    const send = async (url, init) => {
        if (name === "offline" && init.method === "GET") throw new TypeError("Network unavailable");
        if (String(url) !== env.WOO_ORDER_ENDPOINT) return m.send(url, init);
        if (name === "before-write") throw new DOMException("Lost", "TimeoutError");
        const reply = await m.send(url, init);
        if (delayed) { pending.resolve(); await release.promise; }
        if (name === "lost") throw new DOMException("Timeout", "TimeoutError");
        return reply;
    };
    await context.route("**/*", async route => {
        const req = route.request(), url = new URL(req.url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === "/") return route.fulfill({contentType:"text/html",body:'<div id="root"></div><script src="/app.js"></script>'});
        if (url.pathname === "/app.js") return route.fulfill({contentType:"text/javascript",body:(name==="price"?oldClient:client).outputFiles[0].text});
        if (url.pathname === "/api/checkout-config") return route.fulfill({json:{enabled:true,shippingFee:null,freeShippingThreshold:500000,turnstileSiteKey:"fixture"}});
        calls.push(url.pathname);
        if (url.pathname !== "/api/orders" || req.method() !== "POST") return route.abort();
        const response = await handleOrder(new Request(target + url.pathname, { method:"POST", body:req.postData(),
            headers:{Origin:target,"Content-Type":"application/json"} }), env, send);
        if (name === "disconnect") return route.abort("timedout");
        if (name === "malformed") return route.fulfill({status:201,body:"not-json"});
        const json = await response.json();
        if (name === "wrong-total") json.total = 1;
        return route.fulfill({status:response.status,json});
    });
    const open = async () => {
        const page = await context.newPage();
        page.setDefaultTimeout(6500);
        await page.goto(origin);
        await page.waitForSelector("#buy:enabled");
        return page;
    };
    try {
        const page = await open();
        const second = ["two-tabs", "cart-changed"].includes(name) ? await open() : null;
        if (name==="turnstile") m.challenge.success=false;
        if (name==="stock") m.variants[1].stock_quantity=0;
        if (name==="storage") await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error("full");};});
        if (name==="before-post") await page.evaluate(()=>{window.turnstile.execute=()=>{window.waiting=true;};});
        if (name==="legacy") {
            await page.evaluate(()=>new Promise((resolve,reject)=>{
                const db=indexedDB.open("lavuon-checkout",1);
                db.onupgradeneeded=()=>db.result.createObjectStore("attempt");
                db.onerror=reject;
                db.onsuccess=()=>{
                    const tx=db.result.transaction("attempt","readwrite");
                    tx.objectStore("attempt").put({uncertain:true},"current");
                    tx.oncomplete=()=>{db.result.close();resolve();};
                };
            }));
            await page.reload();
            await page.waitForFunction(()=>window.state?.unresolved);
            assert(await page.isDisabled("#buy"));
            assert.equal(calls.length,0);
            await page.click("#ack");
            await page.waitForSelector("#buy:enabled");
            assert.equal(calls.length,0);
        }
        await page.click("#buy");
        if (name==="before-post") {
            await page.waitForFunction(()=>window.waiting);
            await page.click("#switch");
            await page.evaluate(()=>window.turnstile.success("fixture"));
        }
        if (delayed) {
            await Promise.race([pending.promise, page.waitForTimeout(3000)]);
            if (name==="switch") await page.click("#switch");
            if (name==="double-click") await page.evaluate(()=>document.querySelector("form").requestSubmit());
            if (name==="two-tabs") {
                await second.click("#buy");
                await second.waitForFunction(()=>window.state.error.includes("tab khác"));
            }
            if (name==="cart-changed") {
                await second.click("#drop-other");
                await page.waitForFunction(()=>window.state.count===1);
            }
            release.resolve();
        }
        const settled = ()=>page.waitForFunction(()=>!window.state.sending && !!(window.state.receipt || window.state.error || window.state.unresolved));
        await settled();
        if (name==="price") {
            assert.equal(m.posts.length,0);
            assert(await page.isDisabled("#buy"));
            await page.click("#accept");
            await page.click("#buy");
            await settled();
        }
        if (["lost","disconnect","malformed","wrong-total","before-write"].includes(name)) {
            const ref = await page.evaluate(()=>window.state.unresolved);
            assert.ok(ref);
            await page.reload();
            await page.waitForFunction(()=>window.state?.unresolved);
            assert.equal(await page.evaluate(()=>window.state.unresolved),ref);
            assert(await page.isDisabled("#buy"));
            if(name==="lost") {
                await page.click("#ack");
                await page.waitForFunction(()=>!window.state.unresolved);
            }
        }
        const state = await page.evaluate(()=>window.state);
        const before = ["before-post","storage"].includes(name);
        const failed = before || ["turnstile","stock","offline"].includes(name);
        const success = delayed || ["legacy","success","price"].includes(name);
        assert.deepEqual(calls,Array(before?0:name==="price"?2:1).fill("/api/orders"));
        assert.equal(m.posts.length,failed||name==="before-write"?0:1);
        assert.equal(!!state.receipt,success);
        assert.equal(state.count, name==="switch"?2:success?1:2);
        if (failed) assert.ok(state.error);
        if (["cart-changed","switch"].includes(name)) assert.ok(state.warning);
        console.log("PASS",name);
    } finally {
        release.resolve();
        await context.close();
    }
}
try {
    for(const scenario of ["legacy","success","price","stock","turnstile","offline","before-write","lost","disconnect","malformed",
        "wrong-total","double-click","before-post","two-tabs","switch","cart-changed","storage"]) await check(scenario);
} finally { await browser.close(); }
