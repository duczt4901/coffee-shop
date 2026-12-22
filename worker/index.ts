import { orderSchema } from "../src/lib/orders";
import { protectCheckout, uncertainOrder, type CheckoutProtectionEnv, type CheckoutTrace } from "./checkout-protection";
import { checkoutPolicy } from "./woocommerce-order";
import { ADDRESS_CATALOG_PATH } from "../src/lib/vietnam-addresses";
import { currentAddressCatalog, refreshAddressCatalog, type AddressCatalogStore } from "./address-catalog";
import { checkoutChallengeConfig, verifyCheckoutChallenge, type CheckoutChallengeEnv } from "./checkout-challenge";
import { acceptOrder, previousAcceptance, consumeOrder, recoverOrders, type OrderEnv, type WorkContext } from "./order-processing";
import { buyerBotUrl, receiptLifetime, receiveBuyerMessage } from "./zalo-receipt";

const ADDRESS_CATALOG_CRON = "17 21 * * *";

export interface Env extends OrderEnv, CheckoutProtectionEnv, CheckoutChallengeEnv {
    ASSETS: { fetch(request: Request): Promise<Response> };
    ADDRESS_CATALOG?: AddressCatalogStore;
}

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const unavailable = () => json({ code: "checkout_unavailable", error: "Cửa hàng chưa thể nhận đơn lúc này. Vui lòng thử lại sau." }, 503);

const fields = new Map([
    ["name", "họ tên"], ["phone", "số điện thoại"], ["email", "email"],
    ["city", "tỉnh hoặc thành phố"], ["ward", "phường hoặc xã"], ["address", "địa chỉ"],
    ["notes", "ghi chú"], ["items", "sản phẩm và số lượng"], ["displayed", "đơn giá"], ["shippingFee", "phí giao hàng"],
]);

export async function handleCheckoutConfig(request: Request, env: Env, trace: CheckoutTrace = { stage: "policy" }) {
    const config = checkoutPolicy(env, new URL(request.url).hostname);
    const challenge = checkoutChallengeConfig(env, new URL(request.url).hostname);
    if (!env.ORDERS_DB || !config || !challenge) {
        trace.reason = "checkout_unavailable";
        return unavailable();
    }
    trace.reason = "storefront";
    return json({ ...config, turnstileSiteKey: challenge.siteKey });
}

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

export async function handleOrder(request: Request, env: Env, send: typeof fetch = fetch, trace: CheckoutTrace = { stage: "validation" }, ctx?: WorkContext) {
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
    if (!sameOrigin) {
        trace.reason = "invalid_origin";
        return json({ error: "Nguồn gửi đơn không hợp lệ." }, 403);
    }
    if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
        trace.reason = "invalid_content_type";
        return json({ error: "Dữ liệu gửi không hợp lệ." }, 415);
    }

    let body: unknown;
    try {
        body = await readBody(request);
    } catch {
        trace.reason = "invalid_body";
        return json({ error: "Dữ liệu đơn hàng không hợp lệ hoặc quá lớn." }, 400);
    }
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
        trace.reason = "invalid_order";
        const path = parsed.error.issues[0].path;
        const field = String(path[0] === "customer" ? path[1] : path[0]);
        return json({ code: "invalid_order", field: fields.has(field) ? field : undefined, error: `Vui lòng kiểm tra lại ${fields.get(field) ?? "thông tin đơn hàng"}.` }, 400);
    }

    const config = checkoutPolicy(env, new URL(request.url).hostname);
    const challenge = checkoutChallengeConfig(env, url.hostname);
    if (!env.ORDERS_DB || !config || !challenge) {
        trace.reason = "checkout_unavailable";
        return unavailable();
    }
    if (!config.enabled) {
        trace.reason = "checkout_paused";
        return json({ code: "checkout_paused", error: "Cửa hàng đang tạm dừng nhận đơn COD." }, 503);
    }
    trace.stage = "challenge";
    const token = (body as { turnstileToken?: unknown }).turnstileToken;
    const challengeFailed = () => {
        trace.reason = "challenge_failed";
        return json({ code: "challenge_failed", error: "Chưa xác minh được lượt đặt hàng. Vui lòng bấm đặt hàng để thử lại." }, 403);
    };
    if (typeof token !== "string" || !token.trim() || token.length > 2048) return challengeFailed();
    try {
        if (!await verifyCheckoutChallenge(token, url.hostname, challenge, send)) return challengeFailed();
    } catch {
        trace.reason = "challenge_unavailable";
        return json({ code: "challenge_unavailable", error: "Dịch vụ xác minh đang gián đoạn. Vui lòng thử lại." }, 503);
    }
    trace.stage = "persistence";
    const input = parsed.data;
    input.reference = input.reference.toLowerCase();
    trace.orderRef = input.reference;
    try {
        const bot = buyerBotUrl(env, url.hostname);
        // Keep catalog and price checks in the COD queue. A retry of an accepted
        // order must still recover its receipt after a shipping policy change.
        let accepted;
        if (input.shippingThreshold !== undefined && input.shippingThreshold !== config.freeShippingThreshold) {
            accepted = await previousAcceptance(env.ORDERS_DB, input, !!bot);
            if (accepted === undefined) {
                return json({ code: "shipping_changed", policy: config, error: "Chính sách giao hàng đã thay đổi. Kiểm tra tổng tiền rồi bấm đặt hàng lại." }, 409);
            }
        } else {
            accepted = await acceptOrder(env.ORDERS_DB, env, input, url.hostname, ctx, !!bot);
        }
        if (!accepted) {
            trace.reason = "reference_conflict";
            return json({ code: trace.reason, error: "Mã yêu cầu đã được dùng cho nội dung khác. Vui lòng liên hệ cửa hàng." }, 409);
        }
        trace.reason = "accepted";
        const expiresAt = (accepted.acceptedAt + receiptLifetime) * 1000;
        const zalo = bot && accepted.code && expiresAt > Date.now() ? { url: bot, code: accepted.code, expiresAt } : undefined;
        return json({ accepted: true, reference: input.reference, zalo }, 202);
    } catch {
        // A failed D1 response can still mean a committed write. Retry with this UUID.
        trace.reason = "persistence_uncertain";
        return uncertainOrder();
    }
}

const worker = {
    async queue(batch: { messages: readonly { body: unknown }[] }, env: Env) {
        for (const message of batch.messages) {
            if (typeof message.body === "string") await consumeOrder(env, message.body);
        }
    },
    async scheduled({ cron }: { cron: string }, env: Env) {
        if (cron === "* * * * *") await recoverOrders(env);
        if (cron === ADDRESS_CATALOG_CRON && env.ADDRESS_CATALOG) await refreshAddressCatalog(env.ADDRESS_CATALOG);
    },
    async fetch(request: Request, env: Env, ctx?: WorkContext) {
        const path = new URL(request.url).pathname.replace(/\/$/, "");
        if (path === "/api/zalo/receipt") return receiveBuyerMessage(request, env, ctx, readBody);
        if (path === ADDRESS_CATALOG_PATH && request.method === "GET") {
            return await currentAddressCatalog(env.ADDRESS_CATALOG) ?? env.ASSETS.fetch(request);
        }
        if (path === "/gio-hang" || path === "/gio-hang/index.html") return Response.redirect(new URL("/thanh-toan/", request.url), 301);
        if (path === "/api/checkout-config") return request.method === "GET"
            ? protectCheckout(request, env, trace => handleCheckoutConfig(request, env, trace), "config")
            : json({ error: "Method not allowed" }, 405);
        if (path === "/api/orders") {
            if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
            return protectCheckout(request, env, trace => handleOrder(request, env, fetch, trace, ctx));
        }
        if (path.startsWith("/api/")) return json({ error: "Not found" }, 404);
        return env.ASSETS.fetch(request);
    },
};
export default worker;
