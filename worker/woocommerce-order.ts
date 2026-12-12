import { z } from "zod";
import { priceOrder, type OrderInput } from "../src/lib/orders";
import type { CheckoutConfig } from "../src/lib/checkout-config";

export interface WooCommerceOrderEnv {
    WOO_ORDER_ENDPOINT?: string;
    WOO_ORDER_SECRET?: string;
}

const orderRoute = "/lavuon/v1/cod-orders";
const amount = z.number().nonnegative().safe();
export const checkoutConfigSchema = z.object({
    enabled: z.boolean(),
    shippingFee: z.number().int().min(0).max(1000000).nullable(),
    freeShippingThreshold: z.number().int().min(0).max(1000000000).nullable(),
});
const receiptSchema = z.object({
    orderNumber: z.string().trim().min(1).max(100),
    subtotal: amount,
    shippingFee: amount.nullable(),
    total: amount.nullable(),
}).refine(({ subtotal, shippingFee, total }) => total === (shippingFee === null ? null : subtotal + shippingFee));

export function wooCommerceOrderConfig(env: WooCommerceOrderEnv) {
    const secret = env.WOO_ORDER_SECRET;
    if (!env.WOO_ORDER_ENDPOINT || !secret || !/^[a-zA-Z0-9_-]{32,}$/.test(secret)) return;

    try {
        const endpoint = new URL(env.WOO_ORDER_ENDPOINT);
        const local = endpoint.hostname === "localhost" || endpoint.hostname === "127.0.0.1";
        if (endpoint.protocol !== "https:" && !(local && endpoint.protocol === "http:")) return;
        if (endpoint.username || endpoint.password || endpoint.hash) return;
        if (!endpoint.pathname.endsWith(orderRoute) && endpoint.searchParams.get("rest_route") !== orderRoute) return;
        return { endpoint, secret };
    } catch {
        return;
    }
}

export async function submitWooCommerceOrder(
    input: OrderInput,
    config: NonNullable<ReturnType<typeof wooCommerceOrderConfig>>,
    send: typeof fetch,
) {
    const { quotedShippingFee, ...order } = input;
    // A re-quote does not change the identity of an order or an existing receipt.
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(order)));
    const requestHash = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
    let quote = null;
    try {
        const priced = priceOrder(order.items);
        quote = {
            unitPrices: priced.lines.map((item) => item.unitPrice),
            shippingFee: quotedShippingFee,
        };
    } catch {
        // WordPress still resolves an existing checkout when its products or shipping policy changed.
    }

    const response = await send(config.endpoint, {
        method: "POST",
        redirect: "manual",
        headers: { "Content-Type": "application/json", "X-Lavuon-Order-Secret": config.secret },
        body: JSON.stringify({ ...order, requestHash, quote }),
        signal: AbortSignal.timeout(9000),
    });
    if (response.status >= 300 && response.status < 400) throw new Error("woocommerce_order_redirected");
    const body: unknown = await response.json();
    if (response.status === 200 || response.status === 201) {
        return { status: response.status, receipt: receiptSchema.parse(body) } as const;
    }
    const error = z.object({ code: z.string(), data: z.unknown().optional() }).safeParse(body);
    if (error.success) {
        if (response.status === 409 && error.data.code === "lavuon_order_changed") return { status: 409, reason: "order_changed" } as const;
        if (response.status === 409 && error.data.code === "lavuon_shipping_changed") {
            const updated = z.object({ checkoutConfig: checkoutConfigSchema }).safeParse(error.data.data);
            return { status: 409, reason: "shipping_changed", checkoutConfig: updated.data?.checkoutConfig } as const;
        }
        if ([400, 409].includes(response.status) && error.data.code === "lavuon_product_changed") return { status: 400 } as const;
        if (response.status === 503 && error.data.code === "lavuon_checkout_paused") return { status: 503 } as const;
    }
    throw new Error("woocommerce_order_unavailable");
}

export async function fetchWooCommerceCheckoutConfig(
    config: NonNullable<ReturnType<typeof wooCommerceOrderConfig>>,
    send: typeof fetch,
): Promise<CheckoutConfig> {
    const response = await send(config.endpoint, {
        method: "GET",
        redirect: "manual",
        headers: { Accept: "application/json", "X-Lavuon-Order-Secret": config.secret },
        signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`WooCommerce checkout config returned HTTP ${response.status}`);
    return checkoutConfigSchema.parse(await response.json());
}
