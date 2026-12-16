import { z } from "zod";
import { priceOrder, UnavailableOrderLine, type OrderInput } from "../src/lib/orders";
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

export class UncertainOrder extends Error {
    constructor(readonly reason: "invalid_receipt" | "receipt_mismatch" | "upstream_response") {
        super(reason);
    }
}

function checkQuote({ items, quotedUnitPrices, quotedShippingFee, quotedSizeLabels }: OrderInput) {
    try {
        const { lines, subtotal } = priceOrder(items);
        const unitPrices = lines.map(line => line.unitPrice);
        const sizeLabels = lines.map(line => line.sizeLabel);
        const changedSize = lines.findIndex((line, i) => line.variationId !== undefined && sizeLabels[i] !== quotedSizeLabels?.[i]);
        if (changedSize >= 0) return { quote: null, reason: "product_changed", index: changedSize } as const;
        const index = unitPrices.findIndex((price, i) => price !== quotedUnitPrices?.[i]);
        if (index >= 0) return { quote: null, reason: "price_changed", index, unitPrice: unitPrices[index], unitPrices } as const;
        if (quotedUnitPrices?.length !== items.length || quotedShippingFee === undefined) return { quote: null, reason: "product_changed" } as const;
        return { quote: { unitPrices, sizeLabels, shippingFee: quotedShippingFee }, subtotal } as const;
    } catch (error) {
        return { quote: null, reason: "product_changed", index: error instanceof UnavailableOrderLine ? error.index : undefined } as const;
    }
}

export async function submitWooCommerceOrder(
    input: OrderInput,
    config: NonNullable<ReturnType<typeof wooCommerceOrderConfig>>,
    send: typeof fetch,
) {
    const { quotedShippingFee, quotedUnitPrices, quotedSizeLabels, ...order } = input;
    // Preserve the original hash format, including line order, for existing receipts.
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(order)));
    const requestHash = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
    // A null quote permits only a durable receipt lookup. WordPress checks that before pricing.
    const checked = checkQuote({ ...order, quotedShippingFee, quotedUnitPrices, quotedSizeLabels });
    const { quote } = checked;

    const response = await send(config.endpoint, {
        method: "POST",
        redirect: "manual",
        headers: { "Content-Type": "application/json", "X-Lavuon-Order-Secret": config.secret },
        body: JSON.stringify({ ...order, requestHash, quote }),
        signal: AbortSignal.timeout(9000),
    });
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 200 || response.status === 201) {
        const parsed = receiptSchema.safeParse(body);
        if (!parsed.success) throw new UncertainOrder("invalid_receipt");
        const receipt = parsed.data;
        if (response.status === 201 && (!quote || receipt.subtotal !== checked.subtotal || receipt.shippingFee !== quote.shippingFee)) {
            throw new UncertainOrder("receipt_mismatch");
        }
        return { status: response.status, receipt } as const;
    }
    const error = z.object({ code: z.string(), data: z.unknown().optional() }).safeParse(body);
    if (error.success) {
        if (response.status === 400 && error.data.code === "lavuon_order_invalid") return { status: 400 } as const;
        if (response.status === 409 && error.data.code === "lavuon_order_changed") return { status: 409, reason: "order_changed" } as const;
        if (response.status === 409 && error.data.code === "lavuon_shipping_changed") {
            const updated = z.object({ checkoutConfig: checkoutConfigSchema }).safeParse(error.data.data);
            return { status: 409, reason: "shipping_changed", checkoutConfig: updated.data?.checkoutConfig } as const;
        }
        const line = z.object({ index: z.number().int().min(0).lt(order.items.length), unitPrice: amount.optional() }).safeParse(error.data.data);
        if (response.status === 409 && error.data.code === "lavuon_price_changed") {
            return { status: 409, reason: "price_changed", index: line.data?.index, unitPrice: line.data?.unitPrice } as const;
        }
        if ([400, 409].includes(response.status) && error.data.code === "lavuon_product_changed") {
            if (!quote && checked.reason === "price_changed") {
                return { status: 409, reason: "price_changed", index: checked.index, unitPrice: checked.unitPrice, quotedUnitPrices: checked.unitPrices } as const;
            }
            return { status: 409, reason: "product_changed", index: checked.index ?? line.data?.index } as const;
        }
        if (response.status === 503 && error.data.code === "lavuon_checkout_paused") return { status: 503 } as const;
    }
    throw new UncertainOrder("upstream_response");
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
    const data = await response.json() as Record<string, unknown>;
    const policy = checkoutConfigSchema.parse(data);
    // Independent of WP-Cron. Never put the queue status into public policy or KV.
    const health = z.object({ oldestSeconds: amount, manual: amount }).safeParse(data.queueHealth);
    if (!health.success) console.warn({ event: "checkout_queue_health_unavailable" });
    else if (health.data.oldestSeconds >= 180 || health.data.manual > 0) {
        console.warn({ event: "checkout_queue_attention", ...health.data });
    }
    return policy;
}
