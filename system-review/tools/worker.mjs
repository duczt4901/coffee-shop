// Offline checks. Stub every external fetch and all Cloudflare bindings in this process.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const {build} = createRequire(require.resolve("wrangler"))("esbuild");
const bundle = await build({ entryPoints:["worker/index.ts"], bundle:true, write:false, platform:"node", format:"cjs", packages:"external" });
const mod = {exports:{}};
new Function("module", "require", bundle.outputFiles[0].text)(mod,require);
const worker = mod.exports.default;
const origin = "https://coffee.example";
const limiter = { async limit(){return {success:true};} };
const env = {
    WOO_ORDER_ENDPOINT:"https://woo.example/wp-json/lavuon/v1/cod-orders",
    WOO_ORDER_SECRET:"fixture".repeat(6), TURNSTILE_SECRET_KEY:"fixture", TURNSTILE_SITE_KEY:"fixture",
    ORDER_RATE_LIMITER:limiter, CHECKOUT_CONFIG_RATE_LIMITER:limiter,
    ASSETS:{fetch:async()=>new Response("bundled")},
};
const policy = {enabled:true,shippingFee:25000,freeShippingThreshold:null};
const body = {
    checkoutId:crypto.randomUUID(), turnstileToken:"fixture", quotedShippingFee:25000, quotedUnitPrices:[119000],
    items:[{slug:"trung-toan-coffee-robusta",variationId:424,quantity:1}], quotedSizeLabels:["200 g"],
    customer:{name:"Fixture",email:"",phone:"0900000000",city:"City",ward:"Ward",address:"Street"},
};
const post = () => worker.fetch(new Request(origin+"/api/orders",{method:"POST",
    headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)}),env);
const logs=[], results=[];
let mode, price;
function record(name,pass,observed){results.push({name,pass,observed});}
const original = { fetch:globalThis.fetch, info:console.info, error:console.error };
try {
    console.info = console.error = event => logs.push(event?.event ?? event);
    globalThis.fetch = async (url,init) => {
        if(String(url).startsWith("https://challenges.cloudflare.com/"))
            return Response.json({success:true,action:"checkout_cod",hostname:"coffee.example"});
        assert.equal(String(url),env.WOO_ORDER_ENDPOINT);
        if(init.method==="GET") {
            if(mode==="offline") throw new Error("fixture offline");
            return Response.json(policy);
        }
        const {quote}=JSON.parse(init.body);
        price=quote.unitPrices[0];
        if(mode==="invalid-json") return new Response("unavailable",{status:201});
        const subtotal = mode==="wrong-price" ? 1 : price;
        const shippingFee = mode==="wrong-fee" ? 2000000 : 25000;
        const total = subtotal + shippingFee + (mode==="invalid-sum" ? 1 : 0);
        return Response.json({orderNumber:"test",subtotal,shippingFee,total},{status:201});
    };
    for (mode of ["normal","invalid-sum","invalid-json","wrong-price","wrong-fee"]) {
        const response=await post();
        assert.equal(price,119000);
        const value=await response.json();
        record(mode,mode==="normal"?response.status===201:!response.ok,
            {status:response.status,expectedTotal:price+25000,receivedTotal:value.total});
    }
    const version = JSON.parse(readFileSync("public/data/vietnam-addresses.json","utf8")).version;
    for (mode of ["unavailable","corrupt","empty-object"]) {
        env.ADDRESS_CATALOG = { async getWithMetadata() {
            if(mode==="unavailable")throw new Error("fixture unavailable");
            return {metadata:{version},value:mode==="corrupt"?"{":"{}"};
        }};
        const res=await worker.fetch(new Request(origin+"/data/vietnam-addresses.json"),env);
        const fallback=(await res.text())==="bundled";
        record("address-"+mode,fallback,{status:res.status,fallback});
    }
    mode="cron";
    env.CHECKOUT_POLICY={async put(){throw new Error("fixture write failed");}};
    logs.length=0;
    try {await worker.scheduled({cron:"*/3 * * * *"},env);} catch {logs.push("scheduled_failed");}
    record("failed-kv-write",!logs.includes("checkout_policy_refreshed"),[...logs]);
    mode="offline";
    for(const age of [23,24]) {
        env.CHECKOUT_POLICY={async get(){return JSON.stringify({checkedAt:Date.now()-age*3600000,policy});}};
        const res=await worker.fetch(new Request(origin+"/api/checkout-config"),env);
        record("offline-"+age+"h",res.status===(age===23?200:503),{status:res.status});
    }
} finally {
    globalThis.fetch=original.fetch;
    console.info=original.info;
    console.error=original.error;
}
console.log(JSON.stringify(results,null,2));
if(results.some(result=>!result.pass))process.exitCode=1;
