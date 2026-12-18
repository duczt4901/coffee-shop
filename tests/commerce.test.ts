import assert from "node:assert/strict";
import { test } from "node:test";
import { formatListingPrice, formatPrice, readCart } from "../src/lib/commerce";
import { getShipping } from "../src/lib/checkout-config";
import { orderSchema, resolveLines } from "../src/lib/orders";
import { readOrderResponse } from "../src/lib/order-progress";
import worker, { handleCheckoutConfig, handleOrder, type Env } from "../worker/index";
import { input, env, origin, mockWoo } from "./fixtures/woo-v3";
import { wooCommerceOrderConfig } from "../worker/woocommerce-order";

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
test("checkout reports unavailable policy until WordPress is connected and still validates order requests", async () => {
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
const streamingRequest = () => new Request(origin + "/api/orders", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json", Accept: "application/x-ndjson" },
    body: JSON.stringify(input),
});

test("live progress precedes Woo completion, uses one POST and discloses no customer details", { timeout: 4000 }, async t => {
    const m = mockWoo();
    let release!: () => void, notify!: () => void;
    const paused = new Promise<void>(resolve => { release = resolve; });
    const creating = new Promise<void>(resolve => { notify = resolve; });
    t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
        const result = await m.send(url, init);
        if (url === env.WOO_ORDER_ENDPOINT) await paused;
        return result;
    });
    const response = await worker.fetch(streamingRequest(), env);
    assert.match(response.headers.get("Content-Type")!, /ndjson/);
    assert.ok(response.headers.has("X-Request-ID"));
    const copy = response.clone();
    const seen: string[] = [];
    const receipt = readOrderResponse(response, (step, state) => {
        seen.push(step + "-" + state);
        if (step === "create" && state === "running") notify();
    });
    await creating;
    assert.equal(m.posts.length, 1);
    assert.deepEqual(seen, ["request-done", "create-running"]);
    assert.deepEqual(m.reads, []);
    assert(!seen.includes("receipt-running"));
    release();
    const { status, result } = await receipt;
    assert.equal(status, 201);
    assert.equal(result.orderNumber, "1");
    assert.deepEqual(seen.slice(-2), ["create-done", "receipt-running"]);
    assert.equal(m.posts.length, 1);
    const frames = await copy.text();
    for (const secret of [input.customer.name, input.customer.phone, input.turnstileToken, env.WOO_CONSUMER_SECRET, "billing"]) {
        assert(!frames.includes(secret));
    }
});

test("a paused checkout blocks stale forms without calling Woo", async () => {
    const paused = { ...env, CHECKOUT_PAUSED: "true" };
    const response = await worker.fetch(streamingRequest(), paused);
    const { status, result } = await readOrderResponse(response, () => assert.fail());
    assert.equal(status, 503);
    assert.equal(result.code, "checkout_paused");
});

test("fragmented or incomplete streams never substitute a progress event for a receipt", async () => {
    const headers = { "Content-Type": "application/x-ndjson" };
    const premature = '{"step":"receipt","state":"done"}\n';
    await assert.rejects(readOrderResponse(new Response(premature, { headers }), () => assert.fail()), /invalid/);
    const first = '{"step":"create","state":"done"}\n';
    await assert.rejects(readOrderResponse(new Response(first, { headers }), () => {}), /incomplete/);
    const bytes = new TextEncoder().encode(first + '{"status":409,"result":{"error":"Giá đã đổi"}}\n');
    const body = new ReadableStream({ start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.close();
    } });
    const seen: string[] = [];
    const reply = await readOrderResponse(new Response(body, { headers }), step => seen.push(step));
    assert.equal(reply.status, 409);
    assert.equal(reply.result.error, "Giá đã đổi");
    assert.deepEqual(seen, ["create"]);
});

const submit = (send: typeof fetch, body: unknown = input, config: Env = env) => handleOrder(new Request(origin + "/api/orders", {
    method:"POST", headers:{Origin:origin,"Content-Type":"application/json"}, body:JSON.stringify(body),
}), config, send);

test("retired paths fail closed, old requests cannot create orders, config limiter stays independent", async () => {
    assert.equal((await worker.fetch(new Request(origin+"/api/orders/status",{method:"POST"}),env)).status,404);
    const mock = mockWoo();
    assert.equal((await submit(mock.send, {...input, reference:undefined,checkoutId:input.reference})).status,400);
    assert.equal((await worker.fetch(configRequest,{...env,CHECKOUT_CONFIG_RATE_LIMITER:{limit:async()=>({success:false})}})).status,429);
    assert.equal(mock.reads.length,0);
});

test("guest, COD awaiting seller review, native pricing, private fields stripped both ways", async () => {
    const m=mockWoo();
    const response=await submit(m.send, {...input, customer:{...input.customer, role:"admin"}, set_paid:true, status:"completed", customer_id:2,
        total:"1", meta_data:[{key:"admin"}],shipping_lines:[],payment_method:"other",items:[{...input.items[0],price:1,product_id:5}]});
    assert.equal(response.status,201);
    assert.deepEqual(await response.json(),{orderNumber:"1",sellerReview:true,reference:input.reference,subtotal:238000,shippingFee:null,total:null});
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

test("no Woo reads, seller reviews changed prices, stock, tax, currency and shipping",async()=>{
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
    const receipt=await (await submit(m.send,body)).json();
    assert.deepEqual(receipt,{orderNumber:"1",sellerReview:true,reference:input.reference,subtotal:508000,shippingFee:0,total:508000});
    assert.deepEqual(m.reads,[]);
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
    assert.equal((await submit(m.send,{...input,displayed:[{price:1,size:"500 g"}]})).status,409);
    assert.equal((await submit(m.send,{...input,items:[{slug:"missing",quantity:1}]})).status,409);
    assert.equal((await (await submit(m.send,{...input,customer:{...input.customer,phone:"123"}})).json()).field,"phone");
    assert.equal(m.posts.length,0);
});

test("an unregistered review status fails before creation without a fallback POST", async () => {
    const m = mockWoo();
    let attempts = 0;
    const response = await submit(async (url, init) => {
        if (url !== env.WOO_ORDER_ENDPOINT) return m.send(url, init);
        attempts++;
        return Response.json({code:"rest_invalid_param",data:{params:{status:"invalid status"}}},{status:400});
    });
    assert.equal(attempts, 1);
    assert.equal(response.status, 503);
    assert.equal((await response.json()).code, "checkout_unavailable");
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
        const result = await submit(async (url, init) => {
            if (init?.method !== "POST" || String(url) !== env.WOO_ORDER_ENDPOINT) return m.send(url, init);
            posts++;
            return Response.json({ code }, { status });
        });
        assert.equal(posts, 1);
        assert.equal(result.status, expected === "product_changed" ? 409 : 503);
        assert.equal((await result.json()).code, expected);
    }
});

test("dispatch errors remain uncertain with no retry or upstream data",async()=>{
    for(const cause of ["before","lost","malformed","reference","line","paid","status","error","redirect"]){
        const mock=mockWoo();
        let attempts=0;
        const res=await submit(async(url,init)=>{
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
        assert.equal(res.status,503);
        assert.equal(attempts,1);
        assert.equal(mock.posts.length,cause==="before"?0:1);
        const result=await res.json();
        assert.equal(result.code,"order_uncertain");
        assert.doesNotMatch(JSON.stringify(result),/private|billing|phone|secret/);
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
    assert.deepEqual(await (await handleCheckoutConfig(configRequest,env)).json(),{enabled:true,freeShippingThreshold:500000,shippingFee:null,turnstileSiteKey:"fixture"});
    assert.equal((await (await handleCheckoutConfig(configRequest,{...env,CHECKOUT_PAUSED:"true"})).json()).enabled,false);
    assert.equal(m.posts.length,0);
});
