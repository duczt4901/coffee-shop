import { freeShippingThreshold, getShipping } from "../src/lib/checkout-config";
import { resolveLines, type OrderInput } from "../src/lib/orders";
import type { CheckoutTrace } from "./checkout-protection";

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
    return { base, policy: checkoutPolicy(env), authorization: "Basic " + btoa(key + ":" + secret) };
}

type Config = NonNullable<ReturnType<typeof wooCommerceOrderConfig>>;
function checkoutPolicy(env: WooCommerceOrderEnv) {
    return { enabled: env.CHECKOUT_PAUSED !== "true", freeShippingThreshold, shippingFee: null };
}

const invalidProduct = { code: "product_changed", error: "Sản phẩm hoặc số lượng không còn phù hợp. Vui lòng kiểm tra lại giỏ hàng." } as const;

export async function submitWooCommerceOrder(input: OrderInput, config: Config, send: typeof fetch, trace: CheckoutTrace) {
    let lines;
    try { lines = resolveLines(input.items); } catch { return invalidProduct; }
    if (lines.some((line, i) => line.size !== input.displayed[i].size)) return invalidProduct;
    // These are estimates from the built catalogue. Never set Woo prices from browser data.
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    if (!Number.isSafeInteger(subtotal)) return invalidProduct;
    const fee = getShipping(subtotal, config.policy);

    const { name, phone, email, city, ward, address } = input.customer;
    const destination = { first_name: name, address_1: address, address_2: ward, city, country: "VN", phone };
    const body = JSON.stringify({
        payment_method: "cod", payment_method_title: "Thanh toán khi nhận hàng", set_paid: false, status: "lavuon-review",
        billing: { ...destination, email: email || undefined }, shipping: destination, customer_note: input.notes,
        line_items: lines.map(({ product_id, variation_id, quantity }) => ({ product_id, variation_id, quantity })),
        shipping_lines: [{ method_id: "other",
            method_title: fee === null ? "Cửa hàng sẽ gọi xác nhận phí giao hàng. Tổng tiền bên dưới chưa gồm phí giao hàng." : "Dự kiến miễn phí giao hàng", total: "0" }],
        meta_data: [{ key: "lavuon_reference", value: input.reference }, { key: "lavuon_estimate_vnd", value: String(subtotal) }],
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
        if (response.status === 400) {
            const error = await response.json();
            if (error?.code === "rest_invalid_param" && error.data?.params?.status) {
                // Woo rejected the unregistered review status before calling the order handler.
                return { code: "checkout_unavailable", error: "Cửa hàng chưa thể nhận đơn lúc này. Vui lòng liên hệ cửa hàng." } as const;
            }
        }
        if (response.status === 409 && (await response.json())?.code === "lavuon_stock_changed") return invalidProduct;
        if (response.status !== 201) throw new Error("woo_create_failed");
        trace.report?.("create", "done", performance.now() - start);
        trace.report?.("receipt", "running");
        trace.stage = "receipt";
        const order = await response.json();
        if (!Number.isSafeInteger(order.id) || order.id <= 0 || typeof order.number !== "string" || !order.number.trim() ||
            order.status !== "lavuon-review" || order.payment_method !== "cod" || order.date_paid !== null ||
            !Array.isArray(order.meta_data) || !order.meta_data.some((entry: Record<string, unknown>) =>
                entry.key === "lavuon_reference" && entry.value === input.reference) ||
            !Array.isArray(order.line_items) || order.line_items.length !== lines.length ||
            !lines.every(line => order.line_items.some((item: Record<string, unknown>) =>
                item.product_id === line.product_id && item.variation_id === (line.variation_id ?? 0) && item.quantity === line.quantity))) throw new Error("receipt_mismatch");
        return { orderNumber: order.number, sellerReview: true, reference: input.reference, subtotal, shippingFee: fee, total: fee === null ? null : subtotal };
    } finally {
        trace.wooWaitMs = Math.round(performance.now() - start);
    }
}
