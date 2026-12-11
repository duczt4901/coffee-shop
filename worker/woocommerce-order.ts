import { z } from "zod";
import { priceOrder, type OrderInput } from "../src/lib/orders";

export interface WooCommerceOrderEnv {
    WOO_ORDER_ENDPOINT?: string;
    WOO_ORDER_SECRET?: string;
    SHIPPING_FEE_VND?: string;
}

const orderRoute = "/lavuon/v1/cod-orders";
const amount = z.number().nonnegative().safe();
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
    shippingFee: string | undefined,
    send: typeof fetch,
) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(input)));
    const requestHash = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
    let quote = null;
    try {
        const priced = priceOrder(input.items, shippingFee);
        quote = {
            unitPrices: priced.lines.map((item) => item.unitPrice),
            shippingFee: priced.shippingFee,
        };
    } catch {
        // WordPress still resolves an existing checkout when its products or shipping policy changed.
    }

    const response = await send(config.endpoint, {
        method: "POST",
        redirect: "manual",
        headers: { "Content-Type": "application/json", "X-Lavuon-Order-Secret": config.secret },
        body: JSON.stringify({ ...input, requestHash, quote }),
        signal: AbortSignal.timeout(9000),
    });
    if (response.status >= 300 && response.status < 400) throw new Error("woocommerce_order_redirected");
    const body: unknown = await response.json();
    if (response.status === 200 || response.status === 201) {
        return { status: response.status, receipt: receiptSchema.parse(body) };
    }
    const error = z.object({ code: z.string() }).safeParse(body);
    if (error.success) {
        if (response.status === 409 && error.data.code === "lavuon_order_changed") return { status: 409 };
        if ([400, 409].includes(response.status) && error.data.code === "lavuon_product_changed") return { status: 400 };
    }
    throw new Error("woocommerce_order_unavailable");
}
