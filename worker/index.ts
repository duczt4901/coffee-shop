import { orderSchema } from "../src/lib/orders";
import { protectCheckout, uncertainOrder, type CheckoutProtectionEnv, type CheckoutTrace } from "./checkout-protection";
import { submitWooCommerceOrder, UncertainOrder, wooCommerceOrderConfig, type WooCommerceOrderEnv } from "./woocommerce-order";
import { ADDRESS_CATALOG_PATH } from "../src/lib/vietnam-addresses";
import { currentAddressCatalog, refreshAddressCatalog, type AddressCatalogStore } from "./address-catalog";
import { checkoutChallengeConfig, verifyCheckoutChallenge, type CheckoutChallengeEnv } from "./checkout-challenge";
import { CHECKOUT_POLICY_CRON, readCheckoutPolicy, refreshCheckoutPolicy, type CheckoutPolicyStore } from "./checkout-policy";
import { SyncDeferred } from "./sync";

const ADDRESS_CATALOG_CRON = "17 21 * * *";

export interface Env extends WooCommerceOrderEnv, CheckoutProtectionEnv, CheckoutChallengeEnv {
    ASSETS: { fetch(request: Request): Promise<Response> };
    ADDRESS_CATALOG?: AddressCatalogStore;
    CHECKOUT_POLICY?: CheckoutPolicyStore;
}

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const unavailable = () => json({ code: "checkout_unavailable", error: "Cửa hàng chưa thể nhận đơn lúc này. Vui lòng thử lại sau." }, 503);

const fields = new Map([
    ["name", "họ tên"], ["phone", "số điện thoại"], ["email", "email"],
    ["city", "tỉnh hoặc thành phố"], ["ward", "phường hoặc xã"], ["address", "địa chỉ"],
    ["notes", "ghi chú"], ["items", "sản phẩm và số lượng"], ["quotedUnitPrices", "đơn giá"], ["quotedShippingFee", "phí giao hàng"],
]);

export async function handleCheckoutConfig(request: Request, env: Env, send: typeof fetch = fetch, trace: CheckoutTrace = { stage: "policy" }) {
    const config = wooCommerceOrderConfig(env);
    const challenge = checkoutChallengeConfig(env, new URL(request.url).hostname);
    if (!config || !challenge) {
        trace.reason = "checkout_unavailable";
        return unavailable();
    }
    try {
        const cached = await readCheckoutPolicy(env.CHECKOUT_POLICY);
        const policy = cached ?? (await refreshCheckoutPolicy(config, env.CHECKOUT_POLICY, send)).policy;
        trace.reason = cached ? "cached" : "live";
        return json({ ...policy, turnstileSiteKey: challenge.siteKey });
    } catch (error) {
        trace.reason = error instanceof SyncDeferred ? "source_deferred" : "source_failed";
        const response = unavailable();
        if (error instanceof SyncDeferred) response.headers.set("Retry-After", String(error.seconds));
        return response;
    }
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

export async function handleOrder(request: Request, env: Env, send: typeof fetch = fetch, trace: CheckoutTrace = { stage: "validation" }) {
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

    const config = wooCommerceOrderConfig(env);
    const challenge = checkoutChallengeConfig(env, url.hostname);
    if (!config || !challenge) {
        trace.reason = "checkout_unavailable";
        return unavailable();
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
    trace.stage = "woocommerce";
    try {
        // Correlate retries without logging checkout IDs, form fields or tokens.
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(parsed.data.checkoutId));
        trace.orderRef = Array.from(new Uint8Array(digest, 0, 12), byte => byte.toString(16).padStart(2, "0")).join("");
        const result = await submitWooCommerceOrder(parsed.data, config, (url, init) => {
            trace.orderAttempts = (trace.orderAttempts ?? 0) + 1;
            return send(url, init);
        });
        if (result.status === 400) {
            trace.reason = "invalid_order";
            return json({ code: "invalid_order", error: "Vui lòng kiểm tra lại họ tên, số điện thoại, email và địa chỉ giao hàng." }, 400);
        }
        if (result.status === 409) {
            trace.reason = result.reason;
            if (result.reason === "shipping_changed") {
                const checkoutConfig = result.checkoutConfig && { ...result.checkoutConfig, turnstileSiteKey: challenge.siteKey };
                return json({ code: result.reason, checkoutConfig, error: "Phí giao hàng vừa thay đổi. Vui lòng kiểm tra tổng tiền rồi gửi lại đơn." }, 409);
            }
            if (result.reason === "price_changed") {
                return json({
                    code: result.reason,
                    index: result.index,
                    unitPrice: result.unitPrice,
                    quotedUnitPrices: result.quotedUnitPrices,
                    error: result.quotedUnitPrices
                        ? "Giá sản phẩm vừa thay đổi. Vui lòng kiểm tra lại giá trước khi đặt hàng."
                        : "Giá sản phẩm vừa thay đổi. Vui lòng tải lại trang và kiểm tra giá trước khi đặt hàng.",
                }, 409);
            }
            if (result.reason === "product_changed") {
                return json({ code: result.reason, index: result.index, error: "Sản phẩm hoặc số lượng đã thay đổi. Vui lòng kiểm tra lại giỏ hàng." }, 409);
            }
            return json({ code: result.reason, error: "Thông tin khác với giao dịch trước. Vui lòng liên hệ cửa hàng để kiểm tra đơn trước khi đặt lại." }, 409);
        }
        if (result.status === 503) {
            trace.reason = "checkout_paused";
            return json({ code: "checkout_paused", error: "Cửa hàng đang tạm ngưng nhận đơn." }, 503);
        }
        trace.stage = "receipt";
        trace.reason = result.status === 201 ? "created" : "replayed";
        return json(result.receipt, result.status);
    } catch (error) {
        trace.reason = error instanceof UncertainOrder ? error.reason : "order_uncertain";
        if (trace.reason === "invalid_receipt" || trace.reason === "receipt_mismatch") trace.stage = "receipt";
        return uncertainOrder();
    }
}

const worker = {
    async scheduled({ cron }: { cron: string }, env: Env) {
        if (cron === ADDRESS_CATALOG_CRON && env.ADDRESS_CATALOG) await refreshAddressCatalog(env.ADDRESS_CATALOG);
        if (cron === CHECKOUT_POLICY_CRON && env.CHECKOUT_POLICY) {
            const config = wooCommerceOrderConfig(env);
            if (!config) throw new Error("Checkout policy sync requires WordPress configuration");
            const { policy, stored } = await refreshCheckoutPolicy(config, env.CHECKOUT_POLICY);
            if (!stored) throw new Error("checkout_policy_cache_write_failed");
            console.info({ event: "checkout_policy_refreshed", enabled: policy.enabled });
        }
    },
    async fetch(request: Request, env: Env) {
        const path = new URL(request.url).pathname.replace(/\/$/, "");
        if (path === ADDRESS_CATALOG_PATH && request.method === "GET") {
            return await currentAddressCatalog(env.ADDRESS_CATALOG) ?? env.ASSETS.fetch(request);
        }
        if (path === "/gio-hang" || path === "/gio-hang/index.html") return Response.redirect(new URL("/thanh-toan/", request.url), 301);
        if (path === "/api/checkout-config") return request.method === "GET"
            ? protectCheckout(request, env, trace => handleCheckoutConfig(request, env, fetch, trace), "config")
            : json({ error: "Method not allowed" }, 405);
        if (path === "/api/orders") {
            if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
            return protectCheckout(request, env, trace => handleOrder(request, env, fetch, trace));
        }
        if (path.startsWith("/api/")) return json({ error: "Not found" }, 404);
        return env.ASSETS.fetch(request);
    },
};
export default worker;
