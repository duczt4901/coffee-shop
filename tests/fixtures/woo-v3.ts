import assert from "node:assert/strict";
import { policyVersion } from "../../src/data/sales-policy";

export const origin = "https://lavuon.cafe";
export const env = {
    WOO_ORDER_ENDPOINT: "https://lavuon.cu.ma/wp-json/wc/v3/orders",
    WOO_CONSUMER_KEY: "ck_" + "a".repeat(40), WOO_CONSUMER_SECRET: "cs_" + "b".repeat(40),
    TURNSTILE_SITE_KEY: "fixture", TURNSTILE_SECRET_KEY: "fixture",
    ORDER_RATE_LIMITER: { async limit() { return {success: true}; } },
    CHECKOUT_CONFIG_RATE_LIMITER: { async limit() { return {success: true}; } },
    ASSETS: { async fetch() { throw new Error("Unexpected asset"); } },
};
export const input = {
    policyAcceptance: { terms: true, privacy: true, version: policyVersion },
    reference: "d91b9e36-cb6a-4be2-862f-7a073d8be925",
    customer: { name: "Khách thử nghiệm", phone: "+84 912 345 678", email: "", city: "Hồ Chí Minh", ward: "Phường thử nghiệm", address: "123 Đường thử nghiệm" },
    items: [{ slug: "trung-toan-coffee-robusta", variationId: 424, quantity: 2 }],
    notes: "Không gửi đơn này", website: "", displayed: [{ price: 119000, size: "200 g" }], shippingFee: 30000, turnstileToken: "fixture-token",
};

export function mockWoo() {
    const stock = { status: "publish", stock_status: "instock", purchasable: true, stock_quantity: 10, manage_stock: true, price: "119000" };
    const parent = { ...stock, id: 17, slug: input.items[0].slug, type: "variable", sold_individually: false,
        attributes: [{name: "Khối lượng", options: ["200 g"]}], variations: [424,425,426], catalog_visibility: "visible" };
    const variants = ["119000","219000","389000"].map((price,i) => ({ ...stock, price, parent_id: 17, id: 424+i,
        attributes: [{name:"Khối lượng", option: ["200 g","500 g","1000 g"][i]}] }));
    const method = { enabled: true, method_id: "free_shipping", settings: {requires:{value:"min_amount"}, min_amount:{value:"500000"} } };
    const gateway = {id: "cod", enabled: true, settings:{enable_for_methods:{value:[] as string[]}}};
    const challenge = {success: true, hostname: "lavuon.cafe", action: "checkout_cod"};
    const settings = [{id:"woocommerce_currency",value:"VND"}, {id:"woocommerce_calc_taxes",value:"no"}];
    const locations = [{type:"country",code:"VN"}];
    const posts: ReturnType<typeof JSON.parse>[] = [];
    const reads: string[] = [];
    const send: typeof fetch = async (url, init) => {
        assert.equal(init?.redirect, "manual");
        if (String(url) === "https://challenges.cloudflare.com/turnstile/v0/siteverify") return Response.json(challenge);
        const target = new URL(String(url));
        assert.equal(target.origin, "https://lavuon.cu.ma");
        assert.equal(target.search.includes("consumer_"), false);
        assert.equal(new Headers(init?.headers).get("Authorization"), "Basic " + btoa(env.WOO_CONSUMER_KEY + ":" + env.WOO_CONSUMER_SECRET));
        const path = target.pathname.replace("/wp-json/wc/v3/", "");
        if (init?.method === "GET") {
            reads.push(path);
            if (path.startsWith("lavuon-requests/")) {
                return Response.json({ version: 2, state: "available", reference: path.split("/")[1] });
            }
            const data = new Map<string,unknown>([
                ["payment_gateways/cod",gateway], ["shipping/zones/1/methods",[method]], ["shipping/zones/1/locations",locations],
                ["settings/general",settings], ["products",[parent]], ["products/17/variations",variants],
            ]);
            assert(data.has(path));
            return Response.json(data.get(path), path === "payment_gateways/cod" ? { headers: { "X-Lavuon-Order-Guard": "1" } } : {});
        }
        assert.equal(String(url),env.WOO_ORDER_ENDPOINT);
        assert.equal(init?.method,"POST");
        const body = JSON.parse(String(init.body));
        posts.push(body);
        const line_items = body.line_items.map((line: {variation_id?:number; quantity:number}) => {
            const price = (variants.find(v=>v.id===line.variation_id) ?? parent).price;
            const total = String(line.quantity * Number(price));
            return {...line, variation_id:line.variation_id ?? 0, total, subtotal:total};
        });
        const total = String(line_items.reduce((sum:number,l:{total:string})=>sum+Number(l.total),0));
        return Response.json({ ...body, number:String(posts.length), id:posts.length, currency:"VND", total, line_items,
            date_paid:null, shipping_total:"0", total_tax:"0", order_key:"private" }, {status:201});
    };
    return {parent, variants, method, gateway, challenge, settings, locations, posts, reads, send};
}
