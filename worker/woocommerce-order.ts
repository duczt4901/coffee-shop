import { z } from "zod";
import { freeShippingThreshold, getShipping } from "../src/lib/checkout-config";
import { resolveLines, type OrderInput } from "../src/lib/orders";
import type { CheckoutTrace } from "./checkout-protection";

export interface WooCommerceOrderEnv {
    WOO_ORDER_ENDPOINT?: string;
    WOO_CONSUMER_KEY?: string;
    WOO_CONSUMER_SECRET?: string;
    WOO_VN_ZONE_ID?: string;
}

export function wooCommerceOrderConfig(env: WooCommerceOrderEnv, hostname: string) {
    const base = hostname === "lavuon.cafe" ? "https://lavuon.cu.ma/wp-json/wc/v3"
        : ["localhost", "127.0.0.1"].includes(hostname) ? "https://localhost:8443/wp-json/wc/v3" : null;
    const { WOO_CONSUMER_KEY: key, WOO_CONSUMER_SECRET: secret, WOO_VN_ZONE_ID: zone } = env;
    if (!base || env.WOO_ORDER_ENDPOINT !== base + "/orders" || !key || !secret || !zone ||
        !/^ck_[a-f0-9]{40}$/.test(key) || !/^cs_[a-f0-9]{40}$/.test(secret) || !/^[1-9]\d*$/.test(zone)) return;
    return { base, zone, authorization: "Basic " + btoa(key + ":" + secret) };
}

type Config = NonNullable<ReturnType<typeof wooCommerceOrderConfig>>;
async function get(config: Config, path: string, send: typeof fetch, signal: AbortSignal) {
    const response = await send(config.base + path, {
        method: "GET", redirect: "manual", signal, cache: "no-store",
        headers: { Authorization: config.authorization, Accept: "application/json" },
    });
    if (response.status !== 200) throw new Error("woo_read_failed");
    if (path === "/payment_gateways/cod" && response.headers.get("X-Lavuon-Order-Guard") !== "1") throw new Error("order_guard_unavailable");
    return response.json();
}

export async function checkoutPolicy(config: Config, send: typeof fetch, signal = AbortSignal.timeout(16000)) {
    const zone = "/shipping/zones/" + config.zone;
    const [gateway, locations, methods] = await Promise.all([
        get(config, "/payment_gateways/cod", send, signal),
        get(config, zone + "/locations", send, signal),
        get(config, zone + "/methods", send, signal),
    ]);
    const active = methods.filter((m: { enabled: boolean }) => m.enabled);
    const method = active[0];
    const restrictions = gateway.settings?.enable_for_methods?.value;
    // An unconditional free-shipping zone would silently waive the shop's phone quote.
    if (gateway.id !== "cod" || typeof gateway.enabled !== "boolean" || restrictions?.length ||
        locations.length !== 1 || locations[0].type !== "country" || locations[0].code !== "VN" ||
        active.length !== 1 || method.method_id !== "free_shipping" || method.settings?.requires?.value !== "min_amount" ||
        Number(method.settings.min_amount?.value) !== freeShippingThreshold) throw new Error("unsupported_policy");
    return { enabled: gateway.enabled, freeShippingThreshold, shippingFee: null };
}

const stockFields = {
    id: z.number().int().positive(), status: z.literal("publish"), stock_status: z.literal("instock"),
    manage_stock: z.union([z.boolean(), z.literal("parent")]), stock_quantity: z.number().int().nullable(),
    price: z.string(), purchasable: z.boolean(),
};
const product = z.object({
    ...stockFields, slug: z.string(), type: z.enum(["simple", "variable"]), sold_individually: z.boolean(),
    attributes: z.array(z.object({ name: z.string(), options: z.array(z.string()) })),
    variations: z.array(z.number()), catalog_visibility: z.enum(["visible", "catalog"]),
});
const variation = z.object({
    ...stockFields, parent_id: z.number().optional(),
    attributes: z.array(z.object({ name: z.string(), option: z.string() })),
});
const money = (value: unknown) => typeof value === "string" && /^\d+(?:\.0+)?$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : NaN;
type Lines = ReturnType<typeof resolveLines>;

async function livePrices(lines: Lines, config: Config, send: typeof fetch, signal: AbortSignal) {
    const ids = [...new Set(lines.map(line => line.product_id))];
    const [parents, ...groups] = await Promise.all([
        get(config, "/products?include=" + ids.join(",") + "&per_page=20", send, signal),
        ...ids.map(id => {
            const selected = lines.filter(l => l.product_id === id && l.variation_id).map(l => l.variation_id);
            return selected.length ? get(config, "/products/" + id + "/variations?include=" + selected.join(",") + "&per_page=20", send, signal) : [];
        }),
    ]);
    const products = product.array().safeParse(parents);
    const options = variation.array().array().safeParse(groups);
    if (!products.success || !options.success) return;
    const quantities = new Map<number, number>();
    const prices = [];
    for (const line of lines) {
        const parent = products.data.find(p => p.id === line.product_id && p.slug === line.slug);
        if (!parent || !parent.purchasable) return;
        const variant = options.data[ids.indexOf(parent.id)].find(v => v.id === line.variation_id);
        if (line.variation_id) {
            if (parent.type !== "variable" || !parent.variations.includes(line.variation_id) || !variant?.purchasable ||
                (variant.parent_id !== undefined && variant.parent_id !== parent.id) || variant.attributes.length !== 1 ||
                variant.attributes[0].name !== "Khối lượng" || variant.attributes[0].option !== line.size) return;
        } else if (parent.type !== "simple" || !parent.attributes.some(a => a.name === "Khối lượng" && a.options.length === 1 && a.options[0] === line.size)) return;
        const stock = variant?.manage_stock === true ? variant : parent;
        const needed = (quantities.get(stock.id) ?? 0) + line.quantity;
        if ((parent.sold_individually && needed > 1) || (stock.manage_stock && (stock.stock_quantity ?? 0) < needed)) return;
        quantities.set(stock.id, needed);
        const price = money((variant ?? parent).price);
        if (!(price > 0)) return;
        prices.push(price);
    }
    return prices;
}

const invalidProduct = { code: "product_changed", error: "Sản phẩm hoặc số lượng không còn phù hợp. Vui lòng kiểm tra lại giỏ hàng." } as const;

export async function submitWooCommerceOrder(input: OrderInput, config: Config, send: typeof fetch, trace: CheckoutTrace) {
    let lines;
    try { lines = resolveLines(input.items); } catch { return invalidProduct; }
    if (lines.some((line, i) => line.size !== input.displayed[i].size)) return invalidProduct;
    const signal = AbortSignal.timeout(22000);
    async function check<T>(step: "products" | "shipping" | "store", task: Promise<T>) {
        const start = performance.now();
        trace.report?.(step, "running");
        try {
            const result = await task;
            trace.report?.(step, "done", performance.now() - start);
            return result;
        } catch (error) {
            trace.report?.(step, "failed", performance.now() - start);
            throw error;
        }
    }
    const [policy, prices] = await Promise.all([
        check("shipping", checkoutPolicy(config, send, signal)),
        check("products", livePrices(lines, config, send, signal)),
        check("store", get(config, "/settings/general?_fields=id,value", send, signal).then(settings => {
            const general = Object.fromEntries(settings.map((s: {id: string; value: string}) => [s.id, s.value]));
            if (general.woocommerce_currency !== "VND" || general.woocommerce_calc_taxes !== "no") throw new Error("unsupported_store");
        })),
    ]);
    if (!policy.enabled) return { code: "checkout_paused", error: "Cửa hàng đang tạm dừng nhận đơn COD." } as const;
    if (!prices) return invalidProduct;
    const subtotal = prices.reduce((sum, price, i) => sum + price * lines[i].quantity, 0);
    if (!Number.isSafeInteger(subtotal)) return invalidProduct;
    if (prices.some((price, i) => price !== input.displayed[i].price)) {
        return { code: "price_changed", prices, error: "Giá sản phẩm vừa thay đổi. Vui lòng kiểm tra lại tổng tiền mới." } as const;
    }
    const fee = getShipping(subtotal, policy);
    if (fee !== input.shippingFee) return { code: "shipping_changed", policy, error: "Phí giao hàng vừa thay đổi. Vui lòng kiểm tra lại trước khi đặt." } as const;

    const { name, phone, email, city, ward, address } = input.customer;
    const destination = { first_name: name, address_1: address, address_2: ward, city, country: "VN", phone };
    const body = JSON.stringify({
        payment_method: "cod", payment_method_title: "Thanh toán khi nhận hàng", set_paid: false, status: "on-hold",
        billing: { ...destination, email: email || undefined }, shipping: destination, customer_note: input.notes,
        line_items: lines.map(({ product_id, variation_id, quantity }) => ({ product_id, variation_id, quantity })),
        shipping_lines: [{ method_id: fee === null ? "other" : "free_shipping",
            method_title: fee === null ? "Cửa hàng sẽ gọi xác nhận phí giao hàng. Tổng tiền bên dưới chưa gồm phí giao hàng." : "Miễn phí giao hàng", total: "0" }],
        meta_data: [{ key: "lavuon_reference", value: input.reference }],
    });
    // From dispatch on, even an error response can follow a successful database write.
    trace.stage = "woocommerce";
    trace.orderAttempts = 1;
    trace.report?.("create", "running");
    const start = performance.now();
    try {
        const response = await send(config.base + "/orders", {
            method: "POST", redirect: "manual", signal: AbortSignal.timeout(22000),
            headers: { Authorization: config.authorization, "Content-Type": "application/json" }, body,
        });
        trace.wooStatus = response.status;
        if (response.status === 409 && (await response.json())?.code === "lavuon_stock_changed") return invalidProduct;
        if (response.status !== 201) throw new Error("woo_create_failed");
        trace.report?.("create", "done", performance.now() - start);
        trace.report?.("receipt", "running");
        trace.stage = "receipt";
        const order = await response.json();
        if (!Number.isSafeInteger(order.id) || order.id <= 0 || typeof order.number !== "string" || !order.number.trim() ||
            order.currency !== "VND" || order.status !== "on-hold" || order.payment_method !== "cod" || order.date_paid !== null ||
            !Array.isArray(order.meta_data) || !order.meta_data.some((entry: Record<string, unknown>) =>
                entry.key === "lavuon_reference" && entry.value === input.reference) ||
            !Array.isArray(order.shipping_lines) || order.shipping_lines.length !== 1 ||
            order.shipping_lines[0].method_id !== (fee === null ? "other" : "free_shipping") ||
            money(order.shipping_lines[0].total) !== 0 || money(order.shipping_total) !== 0 || money(order.total_tax) !== 0 || money(order.total) !== subtotal ||
            !Array.isArray(order.line_items) || order.line_items.length !== lines.length ||
            !lines.every((line, i) => order.line_items.some((item: Record<string, unknown>) =>
                item.product_id === line.product_id && item.variation_id === (line.variation_id ?? 0) && item.quantity === line.quantity &&
                money(item.total) === prices[i] * line.quantity && money(item.subtotal) === money(item.total)))) throw new Error("receipt_mismatch");
        return { orderNumber: order.number, subtotal, shippingFee: fee, total: fee === null ? null : subtotal };
    } finally {
        trace.wooWaitMs = Math.round(performance.now() - start);
    }
}
