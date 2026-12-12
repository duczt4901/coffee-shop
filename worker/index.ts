import { orderSchema } from "../src/lib/orders";
import { protectCheckout, type CheckoutProtectionEnv } from "./checkout-protection";
import { submitWooCommerceOrder, wooCommerceOrderConfig, type WooCommerceOrderEnv } from "./woocommerce-order";
import { ADDRESS_CATALOG_PATH } from "../src/lib/vietnam-addresses";
import { currentAddressCatalog, refreshAddressCatalog, type AddressCatalogStore } from "./address-catalog";
import { checkoutChallengeConfig, verifyCheckoutChallenge, type CheckoutChallengeEnv } from "./checkout-challenge";
import { CHECKOUT_POLICY_CRON, readCheckoutPolicy, refreshCheckoutPolicy, type CheckoutPolicyStore } from "./checkout-policy";

const ADDRESS_CATALOG_CRON = "17 21 * * *";

export interface Env extends WooCommerceOrderEnv, CheckoutProtectionEnv, CheckoutChallengeEnv {
    ASSETS: { fetch(request: Request): Promise<Response> };
    ADDRESS_CATALOG?: AddressCatalogStore;
    CHECKOUT_POLICY?: CheckoutPolicyStore;
}

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const unavailable = () => json({ error: "Cửa hàng chưa thể nhận đơn lúc này. Vui lòng thử lại sau." }, 503);

export async function handleCheckoutConfig(request: Request, env: Env, send: typeof fetch = fetch) {
    const config = wooCommerceOrderConfig(env);
    const challenge = checkoutChallengeConfig(env, new URL(request.url).hostname);
    if (!config || !challenge) return unavailable();
    try {
        const policy = await readCheckoutPolicy(env.CHECKOUT_POLICY) ?? await refreshCheckoutPolicy(config, env.CHECKOUT_POLICY, send);
        return json({ ...policy, turnstileSiteKey: challenge.siteKey });
    } catch {
        return unavailable();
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
    const challenge = checkoutChallengeConfig(env, url.hostname);
    if (!config || !challenge) return unavailable();
    const token = (body as { turnstileToken?: unknown }).turnstileToken;
    const challengeFailed = () => json({ code: "challenge_failed", error: "Chưa xác minh được lượt đặt hàng. Vui lòng bấm đặt hàng để thử lại." }, 403);
    if (typeof token !== "string" || !token.trim() || token.length > 2048) return challengeFailed();
    try {
        if (!await verifyCheckoutChallenge(token, url.hostname, challenge, send)) return challengeFailed();
    } catch {
        return json({ code: "challenge_unavailable", error: "Dịch vụ xác minh đang gián đoạn. Vui lòng thử lại." }, 503);
    }
    try {
        const result = await submitWooCommerceOrder(parsed.data, config, send);
        if (result.status === 409) {
            if (result.reason === "shipping_changed") {
                const checkoutConfig = result.checkoutConfig && { ...result.checkoutConfig, turnstileSiteKey: challenge.siteKey };
                return json({ code: result.reason, checkoutConfig, error: "Phí giao hàng vừa thay đổi. Vui lòng kiểm tra tổng tiền rồi gửi lại đơn." }, 409);
            }
            return json({ error: "Thông tin đơn đã thay đổi. Vui lòng tải lại và thử lại." }, 409);
        }
        if (result.status === 503) return unavailable();
        if (result.status === 400) return json({ error: "Sản phẩm hoặc phí giao hàng chưa hợp lệ. Vui lòng thử lại sau." }, 400);
        return json(result.receipt, result.status);
    } catch {
        console.error("Order storage failed");
        return json({ error: "Chưa lưu được đơn hàng. Vui lòng thử lại; đơn sẽ không bị tạo trùng." }, 503);
    }
}

const worker = {
    async scheduled({ cron }: { cron: string }, env: Env) {
        if (cron === ADDRESS_CATALOG_CRON && env.ADDRESS_CATALOG) await refreshAddressCatalog(env.ADDRESS_CATALOG);
        if (cron === CHECKOUT_POLICY_CRON && env.CHECKOUT_POLICY) {
            const config = wooCommerceOrderConfig(env);
            if (!config) throw new Error("Checkout policy sync requires WordPress configuration");
            const policy = await refreshCheckoutPolicy(config, env.CHECKOUT_POLICY);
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
            ? protectCheckout(request, env, () => handleCheckoutConfig(request, env), "config")
            : json({ error: "Method not allowed" }, 405);
        if (path === "/api/orders") {
            if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
            return protectCheckout(request, env, () => handleOrder(request, env));
        }
        if (path.startsWith("/api/")) return json({ error: "Not found" }, 404);
        return env.ASSETS.fetch(request);
    },
};
export default worker;
