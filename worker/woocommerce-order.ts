import { getShipping, shippingPolicy } from "../src/lib/checkout-config";
import { resolveLines, type OrderInput } from "../src/lib/orders";


export interface WooCommerceOrderEnv {
    WOO_ORDER_ENDPOINT?: string;
    WOO_CONSUMER_KEY?: string;
    WOO_CONSUMER_SECRET?: string;
    CHECKOUT_PAUSED?: string;
}

export function wooCommerceOrderConfig(env: WooCommerceOrderEnv, hostname: string) {
    const base = hostname === "lavuon.cafe" ? "https://lavuon.cu.ma/wp-json/wc/v3"
        : ["localhost", "127.0.0.1"].includes(hostname) ? "https://localhost:8443/wp-json/wc/v3" : null;
    const { WOO_CONSUMER_KEY: key, WOO_CONSUMER_SECRET: secret } = env;
    if (!base || env.WOO_ORDER_ENDPOINT !== base + "/orders" || !key || !secret ||
        !/^ck_[a-f0-9]{40}$/.test(key) || !/^cs_[a-f0-9]{40}$/.test(secret)) return;
    return { base, policy: checkoutPolicy(env, hostname)!, authorization: "Basic " + btoa(key + ":" + secret) };
}

type Config = NonNullable<ReturnType<typeof wooCommerceOrderConfig>>;
export function checkoutPolicy(env: WooCommerceOrderEnv, hostname: string) {
    if (!["lavuon.cafe", "localhost", "127.0.0.1"].includes(hostname)) return;
    return { enabled: env.CHECKOUT_PAUSED !== "true", ...shippingPolicy };
}

export type WooResult =
    | { state: "completed"; id: number }
    | { state: "pending" | "review"; reason: string };

const invalidProduct = { state: "review", reason: "product_changed" } as const;
const uncertain = { state: "pending", reason: "woo_uncertain" } as const;

export type StoredOrder = OrderInput & { shippingBaseFee?: number | null };

export function orderShipping(subtotal: number, input: StoredOrder, policy = shippingPolicy) {
    return getShipping(subtotal, {
        freeShippingThreshold: input.shippingThreshold ?? policy.freeShippingThreshold,
        // Legacy receipts with an unquoted fee still require manual confirmation.
        shippingFee: input.shippingBaseFee === undefined
            ? (input.shippingFee === null ? null : policy.shippingFee) : input.shippingBaseFee,
    });
}

export async function submitWooCommerceOrder(input: StoredOrder, config: Config, send: typeof fetch, orderNumber?: string): Promise<WooResult> {
    // Probe the authenticated guard even after a lost POST or expired Worker lease.
    // An empty order search is not permission to retry. Only the guard can authorize a POST.
    const headers = { Authorization: config.authorization, "Cache-Control": "no-store" };
    const probe = await send(config.base + "/lavuon-requests/" + input.reference, {
        method: "GET", headers, redirect: "manual", signal: AbortSignal.timeout(6000),
    });
    if (probe.status !== 200) return { state: "pending", reason: "guard_unavailable" };
    const guard = await probe.json();
    if (guard?.version !== 2 || guard.reference !== input.reference) return uncertain;
    if (guard.state === "claimed") return { state: "pending", reason: "woo_claimed" };
    if (guard.state === "review") return { state: "review", reason: "woo_ambiguous" };
    if (guard.state === "created" && Number.isSafeInteger(guard.id) && guard.id > 0) {
        return { state: "completed", id: guard.id };
    }
    if (guard.state !== "available") return uncertain;
    let lines;
    try { lines = resolveLines(input.items); } catch { return invalidProduct; }
    if (lines.some((line, i) => line.size !== input.displayed[i].size)) return invalidProduct;
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    if (!Number.isSafeInteger(subtotal)) return invalidProduct;
    const fee = orderShipping(subtotal, input, config.policy);
    const { name, phone, email, city, ward, address } = input.customer;
    const destination = { first_name: name, address_1: address, address_2: ward, city, country: "VN", phone };
    const body = JSON.stringify({
        payment_method: "cod", payment_method_title: "Thanh toán khi nhận hàng", set_paid: false, status: "lavuon-review",
        billing: { ...destination, email: email || undefined }, shipping: destination, customer_note: input.notes,
        line_items: lines.map(({ product_id, variation_id, quantity }) => ({ product_id, variation_id, quantity })),
        shipping_lines: [{ method_id: "other",
            method_title: fee === null ? "Cửa hàng sẽ gọi xác nhận phí giao hàng. Tổng tiền bên dưới chưa gồm phí giao hàng."
                : fee === 0 ? "Dự kiến miễn phí giao hàng" : "Phí giao hàng cố định",
            total: String(fee ?? 0) }],
        meta_data: [{ key: "lavuon_reference", value: input.reference }, { key: "lavuon_estimate_vnd", value: String(subtotal) },
            ...(orderNumber ? [{ key: "_lavuon_order_number", value: orderNumber }] : []),
            ...(input.policyAcceptance ? [{ key: "lavuon_policy_acceptance", value: JSON.stringify(input.policyAcceptance) }] : []),
            ...(input.shippingThreshold ? [{ key: "lavuon_shipping_threshold_vnd", value: String(input.shippingThreshold) }] : [])],
    });
    const response = await send(config.base + "/orders", {
        method: "POST", redirect: "manual", signal: AbortSignal.timeout(22000),
        headers: { ...headers, "Content-Type": "application/json", "X-Lavuon-Guard": "2" }, body,
    });
    if (response.status === 409 && (await response.json())?.code === "lavuon_stock_changed") return invalidProduct;
    if (response.status !== 201) return uncertain;
    const order = await response.json();
    if (!Number.isSafeInteger(order.id) || order.id <= 0 || typeof order.number !== "string" || !order.number.trim() ||
        order.status !== "lavuon-review" || order.payment_method !== "cod" || order.date_paid !== null ||
        !Array.isArray(order.meta_data) || !order.meta_data.some((entry: Record<string, unknown>) =>
            entry.key === "lavuon_reference" && entry.value === input.reference) ||
        !Array.isArray(order.line_items) || order.line_items.length !== lines.length ||
        !lines.every(line => order.line_items.some((item: Record<string, unknown>) =>
            item.product_id === line.product_id && item.variation_id === (line.variation_id ?? 0) && item.quantity === line.quantity))) return { state: "review", reason: "receipt_mismatch" };
    return { state: "completed", id: order.id };
}
