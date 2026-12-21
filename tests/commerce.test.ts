import assert from "node:assert/strict";
import { test } from "node:test";
import { formatListingPrice, formatPrice, readCart } from "../src/lib/commerce";
import { getShipping } from "../src/lib/checkout-config";
import { orderSchema, resolveLines } from "../src/lib/orders";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { consumeOrder, recoverOrders, type OrdersDatabase } from "../worker/order-processing";
import worker, { handleCheckoutConfig, handleOrder, type Env } from "../worker/index";
import { input, env, origin, mockWoo } from "./fixtures/woo-v3";
import { wooCommerceOrderConfig, submitWooCommerceOrder } from "../worker/woocommerce-order";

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
test("checkout reports unavailable policy without bindings and still validates order requests", async () => {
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

test("server IDs use catalog values and reject unknown or duplicate items", () => {
    const itemWithClientPrice = { ...robusta200g, quantity: 2, unitPrice: 1 };
    const result = resolveLines([itemWithClientPrice]);
    assert.equal(result[0].product_id, 17);
    assert.equal(result[0].variation_id, 424);
    assert.throws(() => resolveLines([{ slug: "deleted", quantity: 1 }]));
    assert.throws(() =>
        resolveLines([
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
    assert.equal(orderSchema.safeParse({ ...input, shippingFee: -1 }).success, false);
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
    assert.equal((await handleOrder(productionRequest, env)).status, 503, "An unsupported host cannot submit orders");
});

const configRequest = new Request(origin + "/api/checkout-config");
function fixture() {
    const sql = new DatabaseSync(":memory:");
    sql.exec(readFileSync("migrations/orders/0001_requests.sql", "utf8"));
    sql.exec(readFileSync("migrations/orders/0002_buyer_receipt.sql", "utf8"));
    const db: OrdersDatabase = {
        prepare(query) {
            const statement = sql.prepare(query);
            let args: (string | number | null)[] = [];
            return {
                bind(...values) { args = values; return this; },
                async first<T>() { return (statement.get(...args) ?? null) as T | null; },
                async all<T>() { return { results: statement.all(...args) as T[] }; },
                async run() { return statement.run(...args); },
            };
        },
    };
    const messages: string[] = [];
    const config: Env = { ...env, ORDERS_DB: db, ORDER_QUEUE: { async send(ref) { messages.push(ref); } } };
    const row = () => sql.prepare("SELECT * FROM order_requests WHERE reference=?").get(input.reference)!;
    return { sql, config, messages, row };
}
const request = (body: unknown) => new Request(origin + "/api/orders", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
});
const submit = (send: typeof fetch, body: unknown = input, config: Env = fixture().config) =>
    handleOrder(request(body), config, send);
const processInput = (send: typeof fetch, body: unknown = input) =>
    submitWooCommerceOrder(orderSchema.parse(body), wooCommerceOrderConfig(env,"lavuon.cafe")!, send);

test("retired paths fail closed, old requests cannot create orders, config limiter stays independent", async () => {
    assert.equal((await worker.fetch(new Request(origin+"/api/orders/status",{method:"POST"}),env)).status,404);
    const mock = mockWoo();
    assert.equal((await submit(mock.send, {...input, reference:undefined,checkoutId:input.reference})).status,400);
    assert.equal((await worker.fetch(configRequest,{...env,CHECKOUT_CONFIG_RATE_LIMITER:{limit:async()=>({success:false})}})).status,429);
    assert.equal(mock.reads.length,0);
});

test("guest, COD awaiting seller review, native pricing, private fields stripped both ways", async () => {
    const m=mockWoo();
    const response=await processInput(m.send, {...input, customer:{...input.customer, role:"admin"}, set_paid:true, status:"completed", customer_id:2,
        total:"1", meta_data:[{key:"admin"}],shipping_lines:[],payment_method:"other",items:[{...input.items[0],price:1,product_id:5}]});
    assert.deepEqual(response, {state:"completed", id:1});
    const [body]=m.posts;
    assert.equal(body.set_paid,false);
    assert.equal(body.payment_method,"cod");
    assert.equal(body.status,"lavuon-review");
    assert.equal(body.customer_id,undefined);
    assert.equal(body.total,undefined);
    assert.equal(body.billing.phone,"0912345678");
    assert.equal(body.billing.role,undefined);
    assert.equal("email" in body.billing, false, "Woo REST rejects empty billing.email");
    assert.equal(body.shipping.address_2,input.customer.ward);
    assert.deepEqual(body.meta_data,[{key:"lavuon_reference",value:input.reference},{key:"lavuon_estimate_vnd",value:"238000"}]);
    assert.deepEqual(body.line_items,[{product_id:17,variation_id:424,quantity:2}]);
    assert.equal(body.shipping_lines[0].method_id,"other");
    assert.match(body.shipping_lines[0].method_title, /chưa gồm phí giao hàng/);
    assert.equal(m.posts.length,1);
});

test("guard before POST, seller reviews changed prices, tax, currency and shipping",async()=>{
    const m=mockWoo();
    m.variants[0].price="250000.00";
    m.variants[0].stock_quantity=0;
    m.variants[0].stock_status="outofstock";
    m.gateway.enabled=false;
    m.settings[0].value="USD";
    m.settings[1].value="yes";
    m.method.settings.min_amount.value="1";
    const body={...input,items:[424,426].map(variationId=>({...input.items[0],variationId,quantity:1})),
        displayed:[{price:1,size:"200 g"},{price:1,size:"1000 g"}],shippingFee:99000};
    assert.deepEqual(await processInput(m.send,body),{state:"completed",id:1});
    assert.deepEqual(m.reads,["lavuon-requests/"+input.reference]);
    assert.equal(m.posts.length,1);
    assert.equal(m.posts[0].shipping_lines[0].method_id,"other");
    assert.match(m.posts[0].shipping_lines[0].method_title,/Dự kiến miễn phí/);
    assert.equal(m.posts[0].line_items[0].price,undefined);
});

test("challenge must pass before sending an order",async t=>{
    for(const [name,change,status] of [
        ["turnstile",(m)=>m.challenge.success=false,403],
        ["hostname",(m)=>m.challenge.hostname="evil.test",403],
        ["action",(m)=>m.challenge.action="wrong",403],
    ] satisfies [string,(mock:ReturnType<typeof mockWoo>)=>unknown,number][]) await t.test(name,async()=>{
        const m=mockWoo();
        change(m);
        const res=await submit(m.send);
        assert.equal(res.status,status);
        assert.equal(m.posts.length,0);
        if(status===403)assert.equal(m.reads.length,0);
    });
});

test("reject unknown slugs, changed sizes and invalid phone before POST",async()=>{
    const m=mockWoo();
    for (const body of [{...input,displayed:[{price:1,size:"500 g"}]},{...input,items:[{slug:"missing",quantity:1}]}]) {
        assert.deepEqual(await processInput(m.send,body),{state:"review", reason:"product_changed"});
    }
    assert.equal((await (await submit(m.send,{...input,customer:{...input.customer,phone:"123"}})).json()).field,"phone");
    assert.equal(m.posts.length,0);
});

test("an unregistered review status fails before creation without a fallback POST", async () => {
    const m = mockWoo();
    let attempts = 0;
    const response = await processInput(async (url, init) => {
        if (url !== env.WOO_ORDER_ENDPOINT) return m.send(url, init);
        attempts++;
        return Response.json({code:"rest_invalid_param",data:{params:{status:"invalid status"}}},{status:400});
    });
    assert.equal(attempts, 1);
    assert.deepEqual(response, {state:"pending", reason:"woo_uncertain"});
});

test("distinguish legacy stock rejection from an uncertain reference, never retry", async () => {
    const m = mockWoo();
    for (const [code, status, expected] of [
        ["lavuon_reference_unconfirmed", 409, "order_uncertain"],
        ["lavuon_busy", 503, "order_uncertain"],
        ["lavuon_stock_changed", 409, "product_changed"],
        ["lavuon_stock_changed", 500, "order_uncertain"],
    ] as const) {
        let posts = 0;
        const result = await processInput(async (url, init) => {
            if (init?.method !== "POST" || String(url) !== env.WOO_ORDER_ENDPOINT) return m.send(url, init);
            posts++;
            return Response.json({ code }, { status });
        });
        assert.equal(posts, 1);
        assert.equal(result.state, expected === "product_changed" ? "review" : "pending");
    }
});

test("dispatch errors remain uncertain with no retry or upstream data",async()=>{
    for(const cause of ["before","lost","malformed","reference","line","paid","status","error","redirect"]){
        const mock=mockWoo();
        let attempts=0;
        const run=()=>processInput(async(url,init)=>{
            if(String(url)!==env.WOO_ORDER_ENDPOINT)return mock.send(url,init);
            attempts++;
            if(cause==="before")throw new TypeError("connection reset");
            const upstream=await mock.send(url,init);
            if(cause==="lost") throw new DOMException("timeout","TimeoutError");
            if(cause==="malformed")return new Response("private",{status:201});
            if(cause==="error")return new Response("private",{status:500});
            if(cause==="redirect")return Response.redirect("https://invalid.example");
            const data=await upstream.json();
            if(cause==="reference")data.meta_data[0].value="not-our-order";
            if(cause==="line")data.line_items[0].variation_id=99;
            if(cause==="paid")data.date_paid="today";
            if(cause==="status")data.status="completed";
            return Response.json(data,{status:201});
        });
        if (["before","lost","malformed"].includes(cause)) {
            await assert.rejects(run);
            assert.equal(attempts, 1);
            continue;
        }
        const res = await run();
        assert.equal(res.state, ["reference","line","paid","status"].includes(cause) ? "review" : "pending");
        assert.equal(attempts,1);
        assert.equal(mock.posts.length,cause==="before"?0:1);
        assert.doesNotMatch(JSON.stringify(res),/private|billing|phone|secret/);
    }
});

test("pinned endpoint, local isolation and public config allowlist",async()=>{
    for(const endpoint of [env.WOO_ORDER_ENDPOINT+"?key=secret",env.WOO_ORDER_ENDPOINT+"/", "http://lavuon.cu.ma/wp-json/wc/v3/orders","https://other.example/wp-json/wc/v3/orders"]){
        assert.equal(wooCommerceOrderConfig({...env,WOO_ORDER_ENDPOINT:endpoint},"lavuon.cafe"),undefined);
    }
    assert.equal(wooCommerceOrderConfig(env,"localhost"),undefined);
    assert.equal(wooCommerceOrderConfig(env,"untrusted.example"),undefined);
    assert.equal(wooCommerceOrderConfig({...env,WOO_CONSUMER_SECRET:""},"lavuon.cafe"),undefined);
    const m=mockWoo();
    assert.deepEqual(await (await handleCheckoutConfig(configRequest,fixture().config)).json(),{enabled:true,freeShippingThreshold:500000,shippingFee:null,turnstileSiteKey:"fixture"});
    assert.equal((await (await handleCheckoutConfig(configRequest,{...fixture().config,CHECKOUT_PAUSED:"true"})).json()).enabled,false);
    assert.equal(m.posts.length,0);
});

test("202 commits once, strips tokens, rejects conflicts, recovers without a dispatch", async () => {
    const { config, sql, messages, row } = fixture();
    const m = mockWoo();
    const results = await Promise.all(Array.from({ length: 10 }, () => submit(m.send, input, config)));
    for (const result of results) {
        assert.equal(result.status, 202);
        assert.deepEqual(await result.json(), { accepted: true, reference: input.reference });
    }
    assert.equal(row().payload, JSON.stringify(orderSchema.parse(input)));
    assert.equal((await submit(m.send, { ...input, notes: "changed" }, config)).status, 409);
    assert.equal((await submit(m.send, { ...input, turnstileToken: "fresh" }, config)).status, 202);
    assert.equal((await submit(m.send, input, { ...config, CHECKOUT_PAUSED: "true" })).status, 503);
    assert.deepEqual(messages, []);
    assert.deepEqual(m.posts, []);
    assert.deepEqual(m.reads, []);
    sql.exec("UPDATE order_requests SET dispatch_at=0");
    await recoverOrders(config);
    await recoverOrders(config);
    assert.deepEqual(messages, [input.reference]);
    sql.close();
    assert.equal((await submit(m.send, input, config)).status, 503);
});

const buyerBot = {
    ZALO_NOTIFICATIONS: "buyer_bot", ZALO_BOT_URL: "https://zalo.me/example-bot",
    ZALO_BOT_TOKEN: "123:test", ZALO_WEBHOOK_SECRET: "test-webhook-key-for-local-use-only",
};
function botUpdate(code: string, chat = "buyer", secret = buyerBot.ZALO_WEBHOOK_SECRET, type = "PRIVATE") {
    return new Request(origin + "/api/zalo/receipt", {
        method: "POST", headers: { "X-Bot-Api-Secret-Token": secret, "Content-Type": "application/json" },
        body: JSON.stringify({ event_name: "message.text.received", message: {
            message_id: "msg", text: code, chat: { id: chat, chat_type: type }, from: { id: chat, is_bot: false },
        } }),
    });
}

test("buyer bot replies once to the private conversation that redeems a fresh receipt", async t => {
    const { config, sql, messages } = fixture();
    const opts = { ...config, ...buyerBot };
    const tasks: Promise<unknown>[] = [];
    const ctx = { waitUntil: (task: Promise<unknown>) => tasks.push(task) };
    const sent: { url: string; body: { chat_id: string; text: string } }[] = [];
    t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
        assert.equal(init.redirect, "manual");
        sent.push({ url, body: JSON.parse(String(init.body)) });
        return Response.json({ ok: true, result: { message_id: "receipt-message" } });
    });
    const accept = () => handleOrder(request(input), opts, mockWoo().send, undefined, ctx);
    const result = await accept();
    assert.equal(result.status, 202);
    const { zalo } = await result.json();
    assert.equal(zalo.url, buyerBot.ZALO_BOT_URL);
    assert.match(zalo.code, /^LV-[A-F0-9]{20}$/);
    assert.equal((await (await accept()).json()).zalo.code, zalo.code);
    await Promise.all(tasks);
    assert.deepEqual(messages, [input.reference]);
    assert.equal(sent.length, 0);
    assert.equal((await worker.fetch(botUpdate(zalo.code, "other", "wrong"), opts, ctx)).status, 403);
    await worker.fetch(botUpdate(zalo.code, "other", undefined, "GROUP"), opts, ctx);
    await worker.fetch(botUpdate(input.reference), opts, ctx);
    await Promise.all(tasks);
    assert.equal(sent.length, 0);
    await Promise.all(["buyer", "other"].map(chat => worker.fetch(botUpdate(zalo.code, chat), opts, ctx)));
    await Promise.all(tasks);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, "https://bot-api.zaloplatforms.com/bot123:test/sendMessage");
    assert.equal(sent[0].body.chat_id, "buyer");
    assert.ok(sent[0].body.text.includes(input.reference));
    assert.match(sent[0].body.text, /238\.000/);
    for (const value of [zalo.code, input.customer.name, "0912345678", input.customer.address, input.notes]) {
        assert.ok(!sent[0].body.text.includes(value));
    }
    assert.equal((await (await accept()).json()).zalo, undefined);
    assert.deepEqual(sql.prepare("SELECT recipient,state FROM order_notifications").all().map(r => ({...r})),
        [{ recipient: "customer", state: "sent" }]);
});

test("missing buyer migration cannot stop an otherwise valid checkout", async () => {
    const { config, sql, row } = fixture();
    sql.exec("DROP TRIGGER claim_buyer_receipt; DROP INDEX orders_buyer_code; ALTER TABLE order_requests DROP COLUMN buyer_code");
    const response = await submit(mockWoo().send, input, { ...config, ...buyerBot });
    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), { accepted: true, reference: input.reference });
    assert.equal(row().state, "pending");
});

test("buyer receipts stay off with incomplete configuration and expire independently of Woo", async t => {
    const { config, sql } = fixture();
    const opts = { ...config, ...buyerBot };
    const m = mockWoo();
    const send = t.mock.method(globalThis, "fetch", async () => { throw new Error("unexpected delivery"); });
    for (const partial of [{ ZALO_BOT_TOKEN: "" }, { ZALO_WEBHOOK_SECRET: "" }, { ZALO_BOT_URL: "https://example.org" }]) {
        const response = await submit(m.send, { ...input, reference: crypto.randomUUID() }, { ...opts, ...partial });
        assert.equal(response.status, 202);
        assert.equal((await response.json()).zalo, undefined);
    }
    const { zalo } = await (await submit(m.send, input, opts)).json();
    sql.exec("UPDATE order_requests SET accepted_at=unixepoch()-901");
    assert.equal((await worker.fetch(botUpdate(zalo.code), opts)).status, 200);
    assert.equal((await (await submit(m.send, input, opts)).json()).zalo, undefined);
    assert.equal(send.mock.callCount(), 0);
    assert.equal(sql.prepare("SELECT COUNT(*) n FROM order_notifications").get()?.n, 0);
});

test("a bot timeout or quota failure never retries into the owner or ZBS channel", async t => {
    const { config, sql, row } = fixture();
    const opts = { ...config, ...buyerBot };
    const send = t.mock.method(globalThis, "fetch", async () => {
        if (send.mock.callCount() === 0) throw new Error("timeout");
        return Response.json({ ok: false, error_code: 429 });
    });
    const codes = [input.reference, crypto.randomUUID()];
    for (const reference of codes) {
        const { zalo } = await (await submit(mockWoo().send, { ...input, reference }, opts)).json();
        await worker.fetch(botUpdate(zalo.code), opts);
        await worker.fetch(botUpdate(zalo.code), opts);
    }
    sql.exec("UPDATE order_notifications SET due_at=0");
    await recoverOrders(opts);
    assert.equal(send.mock.callCount(), 2);
    assert.equal(row().state, "pending");
    assert.deepEqual(sql.prepare("SELECT reason FROM order_notifications WHERE state='review' ORDER BY reason").all()
        .map(r => r.reason), ["buyer_bot_quota", "buyer_bot_uncertain"]);
});

test("202 never awaits Zalo or Queue, independent delivery recovery and no ambiguous resend", { timeout: 4000 }, async t => {
    const { config, sql } = fixture();
    let complete!: () => void;
    const release = { promise: new Promise<void>(resolve => { complete = resolve; }), resolve: () => complete() };
    const calls: string[] = [];
    const tasks: Promise<unknown>[] = [];
    const ctx = { waitUntil: (task: Promise<unknown>) => tasks.push(task) };
    const m = mockWoo();
    const opts = { ...config, ZALO_NOTIFICATIONS:"both", ZALO_BOT_TOKEN:"test", ZALO_CHAT_ID:"test",
        ZBS_ACCESS_TOKEN:"test", ZBS_TEMPLATE_ID:"test", WOO_ORDER_ENDPOINT: undefined,
        ORDER_QUEUE:{ async send(ref: string) { calls.push(ref); await release.promise; throw new Error("offline"); } } };
    t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
        if (url.includes("turnstile")) return m.send(url, init);
        const owner = url.includes("bot-api");
        calls.push(owner ? "owner" : "customer");
        const body = JSON.parse(String(init.body));
        if (!owner) assert.equal(body.phone, "84912345678");
        await release.promise;
        if (owner) throw new Error("lost after send");
        return Response.json({ error: -1 });
    });
    const response = await worker.fetch(request(input), opts, ctx);
    assert.equal(response.status, 202);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.ok(response.headers.has("X-Request-ID"));
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls.slice(0,2).sort(), ["customer","owner"]);
    assert.equal(calls[2], input.reference);
    release.resolve();
    await Promise.all(tasks);
    const status = () => sql.prepare("SELECT state FROM order_notifications ORDER BY recipient").all().map(r => r.state);
    assert.deepEqual(status(), ["pending","review"]);
    sql.exec("UPDATE order_notifications SET due_at=0; UPDATE order_requests SET dispatch_at=0");
    const recovered: string[] = [];
    await recoverOrders({ ...opts, ORDER_QUEUE: { async send(ref) { recovered.push(ref); } } });
    assert.deepEqual(recovered, [input.reference]);
    assert.equal(calls.filter(x => x === "customer").length, 2);
    assert.equal(calls.filter(x => x === "owner").length, 1);
    sql.close();
});

test("outage pauses Woo, cron handles expired leases and lost receipt reconciles without a second POST", async t => {
    const { config, sql, messages, row } = fixture();
    const m = mockWoo();
    await submit(m.send, input, config);
    let offline = true;
    let probes = 0;
    t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
        if (init.method === "GET") {
            probes++;
            if (offline) throw new Error("offline");
            if (m.posts.length) return Response.json({ version: 2, reference: input.reference, state: "created", id: 123 });
            return m.send(url,init);
        }
        await m.send(url,init);
        throw new Error("lost receipt");
    });
    const consume = () => consumeOrder(config, input.reference);
    await Promise.all([consume(), consume()]);
    assert.equal(probes, 1);
    assert.equal(row().state, "pending");
    sql.exec("UPDATE order_requests SET dispatch_at=0, ready_at=0");
    await recoverOrders(config);
    await consume();
    assert.equal(probes, 1);
    assert.equal(messages.length, 0);
    offline = false;
    sql.exec("UPDATE woo_gate SET resume_at=0; UPDATE order_requests SET state='processing', lease='expired'");
    await recoverOrders(config);
    await worker.queue({ messages: messages.map(body => ({body})) }, config);
    assert.equal(m.posts.length, 1);
    assert.equal(row().state,"pending");
    sql.exec("UPDATE woo_gate SET resume_at=0; UPDATE order_requests SET dispatch_at=0, ready_at=0");
    await consume();
    await consume();
    assert.equal(row().state,"completed");
    assert.equal(row().woo_id,123);
    assert.equal(m.posts.length,1);
    sql.close();
});

test("claimed without proof stops for review, never creates again", async t => {
    const { config, sql, row } = fixture();
    await submit(mockWoo().send, input, config);
    let posts = 0;
    t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
        if (init.method === "POST") posts++;
        return Response.json({ version:2, reference:input.reference, state:"claimed" });
    });
    for (let i=0; i<4; i++) {
        sql.exec("UPDATE order_requests SET ready_at=0");
        await consumeOrder(config, input.reference);
    }
    assert.equal(row().state, "review");
    assert.equal(row().attempts, 3);
    assert.equal(posts, 0);
    sql.close();
});

test("100 independent accepted requests, bounded recovery batches", async () => {
    const { config, sql, messages } = fixture();
    const m = mockWoo();
    const responses = await Promise.all(Array.from({length:100}, () => submit(m.send, { ...input, reference:crypto.randomUUID() }, config)));
    assert.ok(responses.every(r => r.status === 202));
    assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM order_requests").get()?.n,100);
    sql.exec("UPDATE order_requests SET dispatch_at=0");
    await recoverOrders(config);
    assert.equal(messages.length,10);
    sql.close();
});

test("recovery independently retries only the explicitly rejected ZBS delivery", async t => {
    const { config, sql, messages } = fixture();
    const opts = { ...config, ZALO_NOTIFICATIONS: "both", ZALO_BOT_TOKEN: "test", ZALO_CHAT_ID: "test",
        ZBS_ACCESS_TOKEN: "test", ZBS_TEMPLATE_ID: "test" };
    await submit(mockWoo().send, input, opts); // interrupted before background dispatch
    let owner = 0, customer = 0;
    t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
        if (url.includes("bot-api")) {
            owner++;
            return Response.json({ ok: true, result: { message_id: "owner-1" } });
        }
        const payload = JSON.parse(String(init.body));
        assert.equal(payload.template_data.order_code, input.reference);
        assert.equal(payload.phone, "84912345678");
        assert.equal(new Headers(init.headers).get("access_token"), "test");
        customer++;
        return Response.json(customer === 1 ? { error: -1 } : { error: 0, data: { msg_id: "customer-2" } });
    });
    sql.exec("UPDATE order_requests SET dispatch_at=0");
    await recoverOrders(opts);
    sql.exec("UPDATE order_notifications SET due_at=0");
    await recoverOrders(opts);
    assert.equal(owner,1);
    assert.equal(customer,2);
    assert.deepEqual(messages,[input.reference]);
    const rows = sql.prepare("SELECT message_id FROM order_notifications WHERE state='sent' ORDER BY recipient").all();
    assert.deepEqual(rows.map(r => r.message_id), ["customer-2","owner-1"]);
    sql.close();
});

test("late consumer cannot overwrite a newer lease, and interrupted notifications go to review", async t => {
    const { config, sql, row } = fixture();
    const opts = { ...config, ZALO_NOTIFICATIONS: "both" };
    await submit(mockWoo().send, input, opts);
    sql.exec("UPDATE order_notifications SET state='sending', due_at=0");
    await recoverOrders(opts);
    assert.equal(sql.prepare("SELECT count(*) AS n FROM order_notifications WHERE state='review'").get()?.n,2);
    t.mock.method(globalThis, "fetch", async () => {
        sql.exec("UPDATE order_requests SET lease='newer'");
        return Response.json({version:2, reference:input.reference, state:"created",id:804});
    });
    await consumeOrder(opts, input.reference);
    assert.equal(row().state,"processing");
    assert.equal(row().lease,"newer");
    assert.equal(row().woo_id,null);
    sql.close();
});
