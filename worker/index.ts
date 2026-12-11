import { orderSchema } from "../src/lib/orders";
import { CHECKOUT_ENABLED, FREE_SHIPPING_THRESHOLD, getShipping } from "../src/lib/commerce";
import { protectCheckout, type CheckoutProtectionEnv } from "./checkout-protection";
import { submitWooCommerceOrder, wooCommerceOrderConfig, type WooCommerceOrderEnv } from "./woocommerce-order";
import { ADDRESS_CATALOG_PATH } from "../src/lib/vietnam-addresses";
import { currentAddressCatalog, refreshAddressCatalog, type AddressCatalogStore } from "./address-catalog";

export interface Env extends WooCommerceOrderEnv, CheckoutProtectionEnv {
    ASSETS: { fetch(request: Request): Promise<Response> };
    ADDRESS_CATALOG?: AddressCatalogStore;
}

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

async function readBody(request: Request) {
    const reader = request.body?.getReader();
    if (!reader) throw new Error("invalid_body");
    const decoder = new TextDecoder();
    let size = 0;
    let text = "";
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 16000) {
                await reader.cancel();
                throw new Error("body_too_large");
            }
            text += decoder.decode(value, { stream: true });
        }
        return JSON.parse(text + decoder.decode());
    } finally {
        reader.releaseLock();
    }
}

export async function handleOrder(request: Request, env: Env, send: typeof fetch = fetch) {
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);
    const local = ["localhost", "127.0.0.1"].includes(url.hostname);
    let sameOrigin = origin === url.origin;
    if (local && origin) {
        try {
            sameOrigin = ["localhost", "127.0.0.1"].includes(new URL(origin).hostname);
        } catch {
            sameOrigin = false;
        }
    }
    if (!sameOrigin) return json({ error: "Nguồn gửi đơn không hợp lệ." }, 403);
    if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
        return json({ error: "Dữ liệu gửi không hợp lệ." }, 415);
    }

    let body: unknown;
    try {
        body = await readBody(request);
    } catch {
        return json({ error: "Dữ liệu đơn hàng không hợp lệ hoặc quá lớn." }, 400);
    }
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) return json({ error: "Vui lòng kiểm tra họ tên, số điện thoại, địa chỉ và sản phẩm trong đơn." }, 400);

    const config = wooCommerceOrderConfig(env);
    if (!config) return json({ error: "Cửa hàng chưa thể nhận đơn lúc này. Vui lòng thử lại sau." }, 503);
    try {
        const result = await submitWooCommerceOrder(parsed.data, config, env.SHIPPING_FEE_VND, send);
        if (result.status === 409) return json({ error: "Thông tin đơn đã thay đổi. Vui lòng tải lại và thử lại." }, 409);
        if (result.status === 400) return json({ error: "Sản phẩm hoặc phí giao hàng chưa hợp lệ. Vui lòng thử lại sau." }, 400);
        return json(result.receipt, result.status);
    } catch {
        console.error("Order storage failed");
        return json({ error: "Chưa lưu được đơn hàng. Vui lòng thử lại; đơn sẽ không bị tạo trùng." }, 503);
    }
}

const worker = {
    async scheduled(_controller: unknown, env: Env) {
        if (env.ADDRESS_CATALOG) await refreshAddressCatalog(env.ADDRESS_CATALOG);
    },
    async fetch(request: Request, env: Env) {
        const path = new URL(request.url).pathname.replace(/\/$/, "");
        if (path === ADDRESS_CATALOG_PATH && request.method === "GET") {
            return await currentAddressCatalog(env.ADDRESS_CATALOG) ?? env.ASSETS.fetch(request);
        }
        if (path === "/gio-hang" || path === "/gio-hang/index.html") return Response.redirect(new URL("/thanh-toan/", request.url), 301);
        if (!CHECKOUT_ENABLED && (path === "/thanh-toan" || path.startsWith("/thanh-toan/"))) {
            const page = await env.ASSETS.fetch(new Request(new URL("/404.html", request.url)));
            const headers = new Headers(page.headers);
            headers.set("Cache-Control", "no-store");
            return new Response(page.body, { status: 404, headers });
        }
        if (!CHECKOUT_ENABLED && (path === "/api/orders" || path === "/api/checkout-config")) return json({ error: "Not found" }, 404);
        if (path === "/api/checkout-config" && request.method === "GET") {
            try {
                return json({ shippingFee: getShipping(0, env.SHIPPING_FEE_VND), freeShippingThreshold: FREE_SHIPPING_THRESHOLD });
            } catch {
                return json({ error: "Phí giao hàng chưa được cấu hình." }, 503);
            }
        }
        if (path === "/api/orders") {
            if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
            return protectCheckout(request, env, () => handleOrder(request, env));
        }
        if (path.startsWith("/api/")) return json({ error: "Not found" }, 404);
        return env.ASSETS.fetch(request);
    },
};
export default worker;
