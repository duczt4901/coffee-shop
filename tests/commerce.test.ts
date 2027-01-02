import assert from "node:assert/strict";
import { test } from "node:test";
import { products, getProduct } from "../src/data/products";
import { cartItemKey, checkoutSource, formatListingPrice, formatPrice, getBuyNowHref, getCartLines, getCheckoutHref, getCheckoutItems, readCart } from "../src/lib/commerce";
import { getShipping } from "../src/lib/checkout-config";
import { orderSchema, resolveLines } from "../src/lib/orders";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { consumeOrder, recoverOrders, type OrdersDatabase } from "../worker/order-processing";
import { ownerMessage } from "../worker/zalo-receipt";
import { pollOrders } from "../worker/order-sync";
import { linkPurchase, sendPurchases } from "../worker/analytics";
import worker, { handleCheckoutConfig, handleOrder, type Env } from "../worker/index";
import { input, env, origin, mockWoo } from "./fixtures/woo-v3";
import { wooCommerceOrderConfig, submitWooCommerceOrder } from "../worker/woocommerce-order";

const robusta200g = { slug: "trung-toan-coffee-robusta", variationId: 424 };
test("WooCommerce SKU and slug changes preserve v1 carts, checkout links and pending order payloads", () => {
    const original = { ...robusta200g, quantity: 2 };
    const renamed = { ...original, slug: products.find(product => product.wooId === 17)!.slug };
    assert.notEqual(renamed.slug, original.slug);
    assert.equal(getProduct(original.slug), undefined, "The old slug is not a storefront route");
    const cart = readCart(JSON.stringify([original]));
    assert.deepEqual(cart, [original]);
    const current = { ...original, slug: "LV-RB-LD" };
    assert.deepEqual(readCart(JSON.stringify([renamed])), [current]);
    assert.equal(cartItemKey(original), cartItemKey(renamed));
    assert.equal(cartItemKey(original), "LV-RB-LD~424");
    assert.deepEqual(readCart(JSON.stringify([current, original])), [{ ...original, quantity: 4 }]);
    assert.deepEqual(getCheckoutItems(cart, ["LV-RB-LD~424:1"]), [{ ...original, quantity: 1 }]);
    assert.deepEqual(getCheckoutItems([current], [original.slug + "~424:2"]), [current]);
    assert.deepEqual(resolveLines([original]), resolveLines([current]));
    assert.throws(() => resolveLines([original, current]));
    assert.equal(getCartLines(cart)[0].product.slug, renamed.slug);
    assert.deepEqual(readCart(JSON.stringify([original, renamed])), [{ ...original, quantity: 4 }]);
    assert.deepEqual(getCheckoutItems(cart, [original.slug + "~424:2"]), cart);
    assert.deepEqual(getCheckoutItems(cart, [renamed.slug + "~424:2"]), cart);
    assert.equal(getCheckoutHref([renamed]), getCheckoutHref(cart));
    assert.deepEqual(resolveLines([original]), resolveLines([renamed]));
    assert.throws(() => resolveLines([original, renamed]));
    assert.throws(() => resolveLines([{ ...original, variationId: 421 }]));
    const single = { slug: "trung-toan-coffee-robusta-1000g", quantity: 1 };
    assert.deepEqual(readCart(JSON.stringify([single])), [single]);
    assert.equal(resolveLines([single])[0].product_id, 23);
    assert.equal(cartItemKey(single), "LV-RB-DN-1KG");
    const arabica = { slug: "trung-toan-coffee-arabica", variationId: 421, quantity: 1 };
    assert.equal(cartItemKey(arabica), "LV-AR-CD~421");
    assert.equal(resolveLines([arabica])[0].product_id, 19);
    assert.equal(cartItemKey({ slug: "trung-toan-coffee-robusta-500g", variationId: 427 }), "LV-RB-DL-HONEY~427");
});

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
test("buy now round trips a single item and rejects ambiguous or unavailable selections", () => {
    const parse = (query: string) => checkoutSource(new URLSearchParams(query));
    const item = { slug: "LV-RB-LD", variationId: 424, quantity: 5 };
    const query = "buy=LV-RB-LD&variation=424&qty=5";
    assert.equal(getBuyNowHref(item), "/thanh-toan/?" + query);
    assert.deepEqual(parse(query), { type: "buy_now", item });
    assert.equal(parse("buy=LV-RB-DN-1KG&qty=99").type, "buy_now");
    assert.equal(parse("utm_source=test").type, "cart");
    for (const invalid of [
        "buy=unknown&qty=1", "qty=1", "variation=424", "buy=LV-RB-LD&qty=5", "buy=LV-RB-LD&variation=424",
        "buy=LV-RB-DN-1KG&qty=1&variation=424", query.replace("424", "421"),
        "buy=LV-RB-DL-HONEY&variation=427&qty=1",
        ...["&buy=LV-RB-LD", "&qty=1", "&variation=424", "&item=x"].map(suffix => query + suffix),
        ...["0", "-1", "100", "2.5", "NaN", ""].map(qty => query.slice(0, -1) + qty),
    ]) assert.equal(parse(invalid).type, "invalid", invalid);
});

test("listing and purchase prices use the same đồng symbol", () => {
    assert.equal(formatListingPrice(119000), formatPrice(119000));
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
function fixture(withChannels = true) {
    const sql = new DatabaseSync(":memory:");
    sql.exec(readFileSync("migrations/orders/0001_requests.sql", "utf8"));
    sql.exec(readFileSync("migrations/orders/0002_buyer_receipt.sql", "utf8"));
    if (withChannels) sql.exec(readFileSync("migrations/orders/0003_notification_channels.sql", "utf8"));
    if (withChannels) sql.exec(readFileSync("migrations/orders/0004_order_lookup.sql", "utf8"));
    if (withChannels) sql.exec(readFileSync("migrations/orders/0005_order_numbers.sql", "utf8"));
    if (withChannels) sql.exec(readFileSync("migrations/orders/0006_analytics.sql", "utf8"));
    if (withChannels) sql.exec(readFileSync("migrations/orders/0007_checkout_type.sql", "utf8"));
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

for (const checkoutType of ["buy_now", "cart", undefined]) test(`GA4 measures completed COD once with consent (${checkoutType ?? "legacy"})`, async () => {
    const { sql, config } = fixture();
    const measurementId = "G-LAVUONTEST";
    const analytics = { measurementId, clientId: "123.456", grant: crypto.randomUUID(), checkoutType };
    const settings = { ...config, GA4_MEASUREMENT_ID: measurementId, GA4_API_SECRET: "test" };
    const payload = { customer: { name: "Private buyer" }, items: [{ slug: products[0].slug, quantity: 1 }],
        displayed: [{ size: products[0].sizeLabel }] };
    sql.prepare(`INSERT INTO order_requests(reference,payload,storefront,accepted_at,state,dispatch_at,woo_id,notify)
        VALUES(?,?,'lavuon.cafe',unixepoch(),'completed',0,1,0)`).run(input.reference, JSON.stringify(payload));
    const details = { status: "completed", items: [{ quantity: 1, amount: 119000 }], shipping: 30000, total: 149000, refunded: 0 };
    sql.prepare("INSERT INTO order_snapshots(woo_id,revision,reference,details) VALUES(1,1,?,?)")
        .run(input.reference, JSON.stringify(details));
    const count = () => sql.prepare("SELECT count(*) AS n FROM ga_purchases").get()!.n;
    await linkPurchase(settings, {}, input.reference);
    assert.equal(count(), 0);
    await linkPurchase(settings, { analytics }, input.reference);
    assert.equal(count(), 1);
    const response = await worker.fetch(new Request("https://lavuon.cafe/api/analytics/revoke", {
        method: "POST", headers: { Origin: "https://lavuon.cafe", "Content-Type": "application/json" },
        body: JSON.stringify({ grant: analytics.grant }),
    }), settings);
    assert.equal(response.status, 204);
    await linkPurchase(settings, { analytics }, input.reference);
    assert.equal(count(), 0);
    await linkPurchase(settings, { analytics: { ...analytics, grant: crypto.randomUUID() } }, input.reference);
    sql.exec("UPDATE order_requests SET accepted_at=unixepoch()-120");
    const redirects: RequestRedirect[] = [];
    await sendPurchases(settings, async (_url, options) => {
        redirects.push(options?.redirect ?? "follow");
        return Response.redirect("https://example.invalid/");
    });
    assert.deepEqual(redirects, ["manual"]);
    assert.equal(count(), 1, "a redirect is not a successful purchase delivery");
    sql.exec("UPDATE ga_purchases SET retry_at=0");
    const calls: string[] = [];
    const send: typeof fetch = async (_url, options) => {
        calls.push(String(options?.body));
        return new Response(null, { status: 204 });
    };
    await sendPurchases(settings, send);
    await sendPurchases(settings, send);
    assert.equal(calls.length, 1);
    assert(!calls[0].includes("Private buyer") && !calls[0].includes(input.reference));
    assert.equal(JSON.parse(calls[0]).events[0].params.value, 119000);
    assert.equal(JSON.parse(calls[0]).events[0].params.checkout_type, checkoutType);
});
const publicNumber = (sql: DatabaseSync) => String(sql.prepare("SELECT number FROM order_numbers WHERE reference=?").get(input.reference)?.number);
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
    assert.deepEqual(body.meta_data,[{key:"lavuon_reference",value:input.reference},{key:"lavuon_estimate_vnd",value:"238000"},
        {key:"lavuon_policy_acceptance",value:JSON.stringify(input.policyAcceptance)}]);
    assert.deepEqual(body.line_items,[{product_id:17,variation_id:424,quantity:2}]);
    assert.equal(body.shipping_lines[0].method_id,"other");
    assert.equal(body.shipping_lines[0].method_title, "Phí giao hàng cố định");
    assert.equal(body.shipping_lines[0].total, "30000");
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
    assert.deepEqual(await (await handleCheckoutConfig(configRequest,fixture().config)).json(),{enabled:true,freeShippingThreshold:500000,shippingFee:30000,turnstileSiteKey:"fixture"});
    assert.equal((await (await handleCheckoutConfig(configRequest,{...fixture().config,CHECKOUT_PAUSED:"true"})).json()).enabled,false);
    assert.equal(m.posts.length,0);
});

test("new orders need current consent, replays keep the original acknowledgement", async () => {
    const { config, sql, row } = fixture();
    const m = mockWoo();
    const old = { ...input, policyAcceptance: undefined };
    assert.equal((await submit(m.send, old, config)).status, 400);
    assert.equal((await submit(m.send, { ...input, policyAcceptance: { ...input.policyAcceptance, privacy: false } }, config)).status, 400);
    assert.equal((await submit(m.send, input, config)).status, 202);
    assert.equal((await submit(m.send, old, config)).status, 202);
    assert.deepEqual(JSON.parse(String(row().payload)).policyAcceptance, input.policyAcceptance);
    sql.close();
});

test("stale price and unavailable items require review before creating a receipt", async () => {
    const { config, sql } = fixture();
    const m = mockWoo();
    const stale = await submit(m.send, { ...input, displayed: [{ ...input.displayed[0], price: 1000 }] }, config);
    assert.equal(stale.status, 409);
    const result = await stale.json();
    assert.equal(result.code, "price_changed");
    assert.deepEqual(result.prices, [input.displayed[0].price]);
    const unavailable = await submit(m.send, { ...input, items: [{ ...input.items[0], slug: "missing-product" }] }, config);
    assert.equal(unavailable.status, 409);
    assert.equal((await unavailable.json()).code, "product_changed");
    assert.equal(sql.prepare("SELECT reference FROM order_requests").all().length, 0);
    sql.close();
});

test("a stale fee requires review and the accepted fee survives later pricing changes", async () => {
    const { config, sql, row } = fixture();
    const m = mockWoo();
    const stale = await submit(m.send, { ...input, shippingFee: 20000 }, config);
    assert.equal(stale.status, 409);
    assert.equal((await stale.json()).code, "shipping_changed");
    assert.equal((await submit(m.send, input, config)).status, 202);
    const saved = JSON.parse(String(row().payload));
    const woo = wooCommerceOrderConfig(config, "lavuon.cafe")!;
    woo.policy.shippingFee = 45000;
    await submitWooCommerceOrder(saved, woo, m.send);
    assert.equal(m.posts[0].shipping_lines[0].total, "30000");
    assert.equal(ownerMessage(input.reference, JSON.stringify(saved), "{shipping_fee}|{total}"), "30.000 ₫|268.000 ₫");
    sql.close();
});

test("202 commits once, strips tokens, rejects conflicts, recovers without a dispatch", async () => {
    const { config, sql, messages, row } = fixture();
    const m = mockWoo();
    const results = await Promise.all(Array.from({ length: 10 }, () => submit(m.send, input, config)));
    for (const result of results) {
        assert.equal(result.status, 202);
        assert.deepEqual(await result.json(), { accepted: true, reference: input.reference, orderNumber: publicNumber(sql) });
    }
    assert.equal(row().payload, JSON.stringify({ ...orderSchema.parse(input), shippingThreshold: 500000, shippingBaseFee: 30000 }));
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

test("owner Bot sends one private catalog summary without ZBS, even after checkout replay", async t => {
    const { config, sql, messages } = fixture();
    const opts = { ...config, ZALO_NOTIFICATIONS: "both", ZALO_OWNER_ENABLED: "true",
        ZALO_BOT_TOKEN: "test", ZALO_CHAT_ID: "shop", ZBS_ACCESS_TOKEN: "unused", ZBS_TEMPLATE_ID: "unused" };
    const calls: {url: string; body: {chat_id: string; text: string}}[] = [];
    t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
        if (url.endsWith("/lavuon-zalo-template")) return new Response(null, { status: 503 });
        calls.push({ url, body: JSON.parse(String(init.body)) });
        return Response.json({ ok: true, result: { message_id: "ok" } });
    });
    const tasks: Promise<unknown>[] = [];
    for (let i=0; i<2; i++) {
        const res = await handleOrder(request(input), opts, mockWoo().send, undefined, { waitUntil: task => tasks.push(task) });
        assert.equal(res.status, 202);
        assert.equal((await res.json()).zalo, undefined);
    }
    await Promise.all(tasks);
    assert.deepEqual(messages, [input.reference]);
    assert.equal(calls.length, 1);
    assert.equal(new URL(calls[0].url).hostname, "bot-api.zaloplatforms.com");
    assert.equal(calls[0].body.chat_id, "shop");
    const text = calls[0].body.text;
    assert.match(text, /Robusta · 200 g × 2/);
    assert.match(text, /238\.000 ₫/);
    assert(text.includes(publicNumber(sql)));
    assert(!text.includes(input.reference));
    for (const value of [...Object.values(input.customer),input.notes,"0912345678"].filter(Boolean)) assert(!text.includes(value));
    assert.deepEqual(sql.prepare("SELECT recipient,state FROM order_notifications").all().map(r=>({...r})),
        [{recipient:"owner",state:"sent"}]);
    sql.close();
});

test("owner notice uses Vietnam receipt time and keeps multiple products in one row", () => {
    const { default: template, previousDefault, previousRows } = JSON.parse(readFileSync("wordpress/zalo-template.json", "utf8"));
    const payload = JSON.stringify({
        ...input, customer: { ...input.customer, name: "☕🌱 Test" },
        items: [...input.items, { slug: "ca-phe-arabica-cau-dat", variationId: 421, quantity: 1 }],
        displayed: [...input.displayed, { price: 119000, size: "200 g" }],
    });
    const at = Date.parse("2026-12-28T17:03:00Z") / 1000;
    const text = ownerMessage("2612290015", payload, previousDefault, at);
    assert.equal(text, ownerMessage("2612290015", payload, template, at));
    assert.equal(text, ownerMessage("2612290015", payload, previousRows.split("\n").join("\n───\n"), at));
    const rows = text.split("\n\n");
    assert.equal(rows[0], "<b>Đơn hàng mới</b> - 00:03 29/12/2026\nMã đơn hàng: <b>2612290015</b>");
    assert.equal(rows[2], "<b>Sản phẩm · 3 gói</b>\n• Robusta · 200 g × 2\n• Arabica · 200 g × 1");
    assert(rows[4].startsWith("<b>Danh sách đơn ↗</b>\nhttps://lavuon.cu.ma/wp-admin/"));
    assert(text.includes("<b>" + input.customer.phone + "</b>"));
    assert(!text.includes("─"));
    assert(!ownerMessage("2612290015", payload).includes("─"));
    assert(!ownerMessage("2612290015", "{}").includes("─"));
    assert.equal(ownerMessage("2612290015", JSON.stringify({...input, notes: "<b>A & B</b>"}), "<i>{notes}</i>"),
        "<i>&lt;b&gt;A &amp; B&lt;/b&gt;</i>");
});

test("WordPress owner template includes order contact details and handles optional email", () => {
    const { default: template } = JSON.parse(readFileSync("wordpress/zalo-template.json", "utf8"));
    const customer = { ...input.customer, email: "shopper@example.com" };
    const payload = JSON.stringify({ ...input, customer });
    const message = ownerMessage(input.reference, payload, template);
    for (const value of Object.values(customer)) assert(message.includes(value));
    assert(!message.includes(input.notes));
    assert.match(ownerMessage(input.reference, JSON.stringify(input), template), /Email: Không cung cấp/);
    assert(!ownerMessage(input.reference, payload).includes(customer.email));
});

test("owner template formats optional data once and falls back for invalid or oversize messages", () => {
    const payload = JSON.stringify({ ...input, notes: "Giao sớm\n{phone}", shippingThreshold: 200000 });
    const text = ownerMessage(input.reference, payload, "{order_id}|{customer_name}|{address}|{quantity}|{shipping_fee}|{total}|{notes}");
    assert.equal(text, [input.reference, input.customer.name, [input.customer.address,input.customer.ward,input.customer.city].join(", "),
        "2","Miễn phí","238.000 ₫","Giao sớm {phone}"].join("|"));
    assert.equal(ownerMessage(input.reference, JSON.stringify(input), "{total}"), "268.000 ₫");
    assert.match(ownerMessage(input.reference, JSON.stringify({...input, shippingFee: null}), "{total}"), /chưa gồm phí/);
    for (const bad of ["{typo}", "{phone", "{notes}".repeat(200)]) {
        assert.equal(ownerMessage(input.reference, payload, bad), ownerMessage(input.reference, payload));
    }
});

test("an old D1 schema accepts an owner-only order without falling back to both recipients", async () => {
    const { config, sql, row } = fixture(false);
    const res = await submit(mockWoo().send, input, { ...config, ZALO_OWNER_ENABLED: "true" });
    assert.equal(res.status, 202);
    assert.equal(row().notify, 0);
    assert.equal(sql.prepare("SELECT count(*) n FROM order_notifications").get()?.n, 0);
    sql.close();
});

test("only opt-in enables ZBS, and disabling a pending owner job prevents a later send", async t => {
    const { config, sql } = fixture();
    const send = t.mock.method(globalThis, "fetch", async () => { throw new Error("unexpected send"); });
    const m = mockWoo();
    await submit(m.send, input, { ...config, ZALO_OWNER_ENABLED: "true" });
    await recoverOrders({ ...config, ZALO_OWNER_ENABLED: "false", ZALO_BOT_TOKEN: "test", ZALO_CHAT_ID: "shop" });
    assert.equal(send.mock.callCount(), 0);
    assert.equal(sql.prepare("SELECT reason FROM order_notifications").get()?.reason, "zalo_disabled");
    const ref = crypto.randomUUID();
    await submit(m.send, { ...input, reference: ref }, { ...config, ZALO_CUSTOMER_MODE: "zbs" });
    assert.deepEqual(sql.prepare("SELECT recipient FROM order_notifications WHERE reference=?").all(ref)
        .map(row => row.recipient), ["customer"]);
    sql.close();
});

test("owner and opt-in buyer Bot can run together without a paid send", async t => {
    const { config, sql } = fixture();
    const opts = { ...config, ...buyerBot, ZALO_CUSTOMER_MODE: "buyer_bot", ZALO_OWNER_ENABLED: "true", ZALO_CHAT_ID: "shop" };
    const tasks: Promise<unknown>[] = [];
    const ctx = { waitUntil: (task: Promise<unknown>) => tasks.push(task) };
    const chats: string[] = [];
    t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
        if (_url === "https://lavuon.cu.ma/wp-json/wc/v3/lavuon-zalo-template" && init.method === "GET" &&
            init.redirect === "manual" && new Headers(init.headers).has("Authorization")) {
            return Response.json({ template: "Đơn {order_id} · {phone}" });
        }
        const body = JSON.parse(String(init.body));
        if (body.chat_id === "shop") assert.equal(body.text, "Đơn " + publicNumber(sql) + " · 0912345678");
        chats.push(body.chat_id);
        return Response.json({ ok: true, result: { message_id: "msg" } });
    });
    const res = await handleOrder(request(input), opts, mockWoo().send, undefined, ctx);
    const { zalo } = await res.json();
    await Promise.all(tasks);
    assert.deepEqual(chats, ["shop"]);
    await worker.fetch(botUpdate(zalo.code), opts, ctx);
    await worker.fetch(botUpdate(zalo.code), opts, ctx);
    await Promise.all(tasks);
    assert.deepEqual(chats, ["shop","buyer"]);
    sql.close();
});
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
    assert.ok(sent[0].body.text.includes(publicNumber(sql)));
    assert.ok(!sent[0].body.text.includes(input.reference));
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
    assert.equal((await response.json()).accepted, true);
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
    const numbers = await Promise.all(responses.map(async r => (await r.json()).orderNumber));
    assert.equal(new Set(numbers).size,100);
    assert.ok(numbers.every(n => /^\d{10}$/.test(n)));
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
        if (url.endsWith("/lavuon-zalo-template")) return Response.json({ template: "{order_id}" });
        if (url.includes("bot-api")) {
            owner++;
            return Response.json({ ok: true, result: { message_id: "owner-1" } });
        }
        const payload = JSON.parse(String(init.body));
        assert.equal(payload.template_data.order_code, publicNumber(sql));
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

test("repeated lookup outages do not block queued Woo writes or override write backoff", async t => {
    const { config, sql, messages, row } = fixture();
    const woo = mockWoo();
    await submit(woo.send, input, config);
    sql.exec("UPDATE order_requests SET dispatch_at=0");
    await pollOrders(config, async () => new Response(null, { status: 503 }));
    await pollOrders(config, async () => { throw new Error("offline"); });
    await recoverOrders(config);
    assert.deepEqual(messages, [input.reference]);
    t.mock.method(globalThis, "fetch", woo.send);
    await consumeOrder(config, input.reference);
    assert.equal(row().state, "completed");
    assert.equal(woo.posts.length, 1);
    sql.exec("UPDATE woo_gate SET resume_at=unixepoch()+300");
    const gate = () => sql.prepare("SELECT resume_at FROM woo_gate").get()?.resume_at;
    const deadline = gate();
    await pollOrders(config, async () => new Response(null, { status: 429 }));
    assert.equal(gate(), deadline);
    sql.close();
});

test("order number lookup, Turnstile, Woo outage, queue recovery, edits, replay and deletion", async t => {
    const { config, sql, messages } = fixture();
    const m = mockWoo();
    const { orderNumber } = await (await submit(m.send, input, config)).json();
    assert.match(orderNumber, /^\d{10}$/);
    t.mock.method(globalThis, "fetch", m.send);
    const lookup = (code = orderNumber, phone = input.customer.phone, turnstileToken = "lookup-token") => worker.fetch(new Request(origin + "/api/order-lookup", {
        method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ code, phone, turnstileToken }),
    }), config);
    assert.equal((await lookup()).status, 503);
    config.LOOKUP_RATE_LIMITER = { async limit(){ return { success:false }; } };
    assert.equal((await lookup()).status, 429);
    config.LOOKUP_RATE_LIMITER = env.ORDER_RATE_LIMITER;
    assert.equal((await lookup()).status, 403, "checkout token cannot authorize lookup");
    m.challenge.action = "order_lookup";
    assert.equal((await lookup(orderNumber,input.customer.phone,"")).status,403);
    m.challenge.hostname = "other.example";
    assert.equal((await lookup()).status,403);
    m.challenge.hostname = "lavuon.cafe";
    assert.equal((await lookup(input.reference)).status, 404);
    assert.equal((await lookup(orderNumber,"0900000000")).status, 404);
    assert.equal((await lookup("12 34")).status,404);
    const receipt = await lookup(orderNumber, "+84 912 345 678");
    assert.equal(receipt.headers.get("Cache-Control"),"no-store");
    const early = await receipt.json();
    assert.equal(early.total,268000);
    assert.equal(early.status,"received");
    assert.equal(early.number,publicNumber(sql));
    assert.doesNotMatch(JSON.stringify(early),/phone|email|address|customer|lookup|0912345678/);
    const snapshot = {
        id: 1, revision: 8, code: "A".repeat(24), phone: "0912345678", reference: input.reference,
        details: { number: publicNumber(sql), updated: 1700000000, status: "processing", shipping: 0, total: 238000, refunded: 0,
            items: [{ name: "Robusta", quantity: 2, amount: 238000 }] },
    };
    const cursor = () => sql.prepare("SELECT cursor FROM order_sync").get()?.cursor;
    const changes = (revision: number, ...rows: unknown[]) => async () => Response.json({ version: 1, revision, changes: rows });
    await pollOrders(config, async () => { throw new Error("offline"); });
    sql.exec("UPDATE order_requests SET ready_at=unixepoch()+900,reason='woo_unreachable'; UPDATE woo_gate SET resume_at=unixepoch()+300");
    const urls: string[] = [];
    await pollOrders(config, async url => { urls.push(String(url)); return changes(7)(); });
    assert.match(urls[0], /lavuon-sync$/);
    assert.equal(cursor(),0);
    await recoverOrders(config);
    assert.deepEqual(messages, [input.reference]);
    await consumeOrder(config,input.reference);
    assert.equal(m.posts[0].meta_data.find((m: {key:string})=>m.key==="_lavuon_order_number")?.value,early.number);
    await pollOrders(config, async url => { urls.push(String(url)); return changes(8,snapshot)(); }, true);
    assert.match(urls[1], /after=0$/);
    assert.equal(cursor(),8);
    await pollOrders(config, async url => { urls.push(String(url)); return changes(8)(); }, true);
    assert.equal(urls.length, 2, "no extra poll after deferred read was cleared");
    assert.equal((await (await lookup()).json()).status,"processing");
    assert.equal((await (await lookup()).json()).total,238000);
    assert.equal((await lookup(snapshot.code)).status,404);
    sql.exec("UPDATE order_snapshots SET phone='0900000000'");
    assert.equal((await lookup()).status,404);
    assert.equal((await lookup(orderNumber,"0900000000")).status,200);
    sql.exec("UPDATE order_snapshots SET phone='0912345678'");
    await pollOrders(config,changes(9,{ ...snapshot, revision: 9, details: null }));
    assert.equal(cursor(),8);
    assert.equal((await (await lookup()).json()).status,"processing");
    sql.exec("CREATE TRIGGER fail_cursor BEFORE UPDATE OF cursor ON order_sync BEGIN SELECT RAISE(ABORT, 'lost'); END");
    const edit = { ...snapshot, revision: 9, details: { ...snapshot.details, status: "completed" } };
    await pollOrders(config,changes(9,edit));
    assert.equal(cursor(),8);
    sql.exec("DROP TRIGGER fail_cursor");
    await pollOrders(config,changes(9,edit));
    assert.equal(cursor(),9);
    assert.equal((await (await lookup()).json()).status,"completed");
    await pollOrders(config,changes(10,{id:1,revision:10,deleted:true}));
    assert.equal((await lookup()).status,404);
    assert.equal((await lookup(snapshot.code)).status,404);
    await pollOrders(config, changes(11, {
        id: 431, revision: 11, reference: "", phone: snapshot.phone,
        details: { ...snapshot.details, number: "431" },
    }));
    assert.equal((await lookup("431")).status,200);
    assert.equal((await lookup("431","0900000000")).status,404);
    assert.equal((await lookup()).status,404);
    assert.equal(m.posts.length,1);
    sql.close();
});

test("public numbers use Vietnam time, preserve historical requests and never reset or truncate", () => {
    const { sql } = fixture(false);
    sql.exec(readFileSync("migrations/orders/0003_notification_channels.sql", "utf8"));
    sql.exec(readFileSync("migrations/orders/0004_order_lookup.sql", "utf8"));
    const insert = (ref: string, utc: string) => sql.prepare(`INSERT INTO order_requests
        (reference,payload,storefront,accepted_at,dispatch_at,notify)
        VALUES (?,'{}','lavuon.cafe',unixepoch(?),0,0) ON CONFLICT(reference) DO NOTHING`).run(ref,utc);
    insert("b","2026-12-28 17:00:00");
    insert("a","2026-12-28 16:59:59");
    sql.exec(readFileSync("migrations/orders/0005_order_numbers.sql", "utf8"));
    const number = (ref:string) => sql.prepare("SELECT number FROM order_numbers WHERE reference=?").get(ref)?.number;
    assert.equal(number("a"),"2612280001");
    assert.equal(number("b"),"2612290002");
    insert("b","2026-12-29 17:01:00");
    for (let i=3; i<=15; i++) insert(String(i),"2026-12-29 05:01:00");
    assert.equal(number("15"),"2612290015");
    sql.exec("DELETE FROM order_requests WHERE reference='15'");
    insert("16","2026-12-31 17:00:00");
    assert.equal(number("16"),"2701010016");
    sql.exec("UPDATE sqlite_sequence SET seq=9999 WHERE name='order_numbers'");
    insert("large","2027-01-01 17:00:00");
    assert.equal(number("large"),"27010210000");
    sql.close();
});

test("Woo sync rejects redirects without advancing the cursor or confirming a number", async () => {
    const { config, sql } = fixture();
    await submit(mockWoo().send, input, config);
    sql.exec("UPDATE order_requests SET state='completed',woo_id=91");
    const modes: string[] = [];
    const send: typeof fetch = async (_url, options) => {
        modes.push(options?.method + ":" + options?.redirect);
        if (modes.length === 2) return Response.json({ version: 1, revision: 0, changes: [] });
        return Response.redirect("https://example.invalid/");
    };
    await pollOrders(config, send);
    assert.equal(sql.prepare("SELECT online FROM order_sync").get()?.online, 0);
    assert.equal(sql.prepare("SELECT cursor FROM order_sync").get()?.cursor, 0);
    await pollOrders(config, send);
    assert.deepEqual(modes, ["GET:manual", "GET:manual", "POST:manual"]);
    assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM pending_order_numbers").get()?.n, 1);
    sql.close();
});

test("legacy Woo reconciliation retries only the number, never recreates an order", async () => {
    const { config, sql } = fixture();
    const { orderNumber } = await (await submit(mockWoo().send,input,config)).json();
    sql.exec("UPDATE order_requests SET state='completed',woo_id=91");
    const calls: string[] = [];
    const send: typeof fetch = async (url, opts) => {
        if (opts?.method === "GET") return Response.json({version:1,revision:0,changes:[]});
        calls.push(String(url));
        assert.deepEqual(JSON.parse(String(opts?.body)), {orders:[{woo_id:91,reference:input.reference,number:orderNumber}]});
        if (calls.length === 1) throw new Error("lost reply");
        return Response.json({saved:[91]});
    };
    await pollOrders(config,send);
    await pollOrders(config,send);
    await pollOrders(config,send);
    assert.equal(calls.length,2);
    assert.ok(calls.every(url => url.endsWith("/lavuon-order-numbers")));
    assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM pending_order_numbers").get()?.n,0);
    sql.close();
});
