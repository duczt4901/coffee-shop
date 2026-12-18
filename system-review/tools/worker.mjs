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
const { importTypeScript } = await import("../../scripts/lib/import-typescript.mjs");
const {env, input, mockWoo, origin}=await importTypeScript(new URL("../../tests/fixtures/woo-v3.ts",import.meta.url));
const original = {fetch:globalThis.fetch, info:console.info, error:console.error};
const logs=[];
try {
    console.info=console.error=event=>logs.push(event);
    for(const mode of ["normal","read-failed","lost","bad-total","bad-ref","bad-method","bad-fee","invalid-json","bad-line"]){
        const m=mockWoo();
        globalThis.fetch=async(url,init)=>{
            if(mode==="read-failed" && init.method==="GET")throw new TypeError("offline");
            const res=await m.send(url,init);
            if(String(url)!==env.WOO_ORDER_ENDPOINT)return res;
            if(mode==="lost")throw new TypeError("lost");
            if(mode==="invalid-json")return new Response("{",{status:201});
            const data=await res.json();
            if(mode==="bad-ref")data.meta_data[0].value="wrong";
            if(mode==="bad-method")data.shipping_lines[0].method_id="pickup";
            if(mode==="bad-total")data.total="1";
            if(mode==="bad-fee")data.shipping_total="1000";
            if(mode==="bad-line")data.line_items[0].quantity=4;
            return Response.json(data,{status:201});
        };
        const res=await worker.fetch(new Request(origin+"/api/orders",{method:"POST",
            headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(input)}),env);
        const body=await res.json();
        const review = ["normal","read-failed","bad-total","bad-method","bad-fee"].includes(mode);
        assert.equal(res.status,review?201:503);
        assert.deepEqual(m.reads,[]);
        assert.equal(m.posts.length,1);
        if(review){
            assert.equal(body.sellerReview,true);
            assert.equal(body.reference,input.reference);
            assert.equal(body.subtotal,238000);
            assert.equal(body.total,null);
        }else assert.equal(body.code,"order_uncertain");
        const log=logs.at(-1);
        assert.equal(log.orderAttempts,1);
        assert.equal(log.orderRef,input.reference);
        assert.equal(log.requestId,res.headers.get("X-Request-ID"));
        for(const value of [input.customer.name,input.customer.phone,input.notes,input.turnstileToken,env.WOO_CONSUMER_SECRET,"Authorization"])
            assert(!JSON.stringify(log).includes(value));
        original.info("PASS",mode);
    }
    env.ASSETS={fetch:async()=>new Response("bundled")};
    const version = JSON.parse(readFileSync("public/data/vietnam-addresses.json","utf8")).version;
    for (const mode of ["unavailable","corrupt","empty-object"]) {
        env.ADDRESS_CATALOG = { async getWithMetadata() {
            if(mode==="unavailable")throw new Error("fixture unavailable");
            return {metadata:{version},value:mode==="corrupt"?"{":"{}"};
        }};
        const res=await worker.fetch(new Request(origin+"/data/vietnam-addresses.json"),env);
        const fallback=(await res.text())==="bundled";
        assert(fallback); original.info("PASS","address-"+mode);
    }
} finally {
    globalThis.fetch=original.fetch;
    console.info=original.info;
    console.error=original.error;
}
