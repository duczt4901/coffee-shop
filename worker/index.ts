import { orderSchema } from "../src/lib/orders";
import { protectCheckout, uncertainOrder, type CheckoutProtectionEnv, type CheckoutTrace } from "./checkout-protection";
import { checkoutPolicy, submitWooCommerceOrder, wooCommerceOrderConfig, type WooCommerceOrderEnv } from "./woocommerce-order";
import { ADDRESS_CATALOG_PATH } from "../src/lib/vietnam-addresses";
import { currentAddressCatalog, refreshAddressCatalog, type AddressCatalogStore } from "./address-catalog";
import { checkoutChallengeConfig, verifyCheckoutChallenge, type CheckoutChallengeEnv } from "./checkout-challenge";

const ADDRESS_CATALOG_CRON = "17 21 * * *";

export interface Env extends WooCommerceOrderEnv, CheckoutProtectionEnv, CheckoutChallengeEnv {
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

export async function handleCheckoutConfig(request: Request, env: Env, send: typeof fetch = fetch, trace: CheckoutTrace = { stage: "policy" }) {
    const config = wooCommerceOrderConfig(env, new URL(request.url).hostname);
    const challenge = checkoutChallengeConfig(env, new URL(request.url).hostname);
    if (!config || !challenge) {
        trace.reason = "checkout_unavailable";
        return unavailable();
    }
    try {
        const cache = (globalThis.caches as CacheStorage & { default?: Cache } | undefined)?.default;
        const key = new URL("/api/checkout-config", request.url).href;
        const cached = await cache?.match(key).catch(() => undefined);
        const policy = cached ? await cached.json() : await checkoutPolicy(config, send);
        if (!cached) await cache?.put(key, Response.json(policy, { headers: { "Cache-Control": "public, max-age=60" } })).catch(() => {});
        trace.reason = cached ? "cached" : "live";
        return json({ ...policy, turnstileSiteKey: challenge.siteKey });
    } catch {
        trace.reason = "source_failed";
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

    const config = wooCommerceOrderConfig(env, new URL(request.url).hostname);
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
    trace.report?.("request", "done");
    trace.stage = "catalog";
    trace.orderRef = parsed.data.reference;
    try {
        const result = await submitWooCommerceOrder(parsed.data, config, send, trace);
        if ("code" in result) {
            trace.reason = result.code;
            return json(result, result.code === "checkout_paused" ? 503 : 409);
        }
        trace.reason = "created";
        return json(result, 201);
    } catch (error) {
        trace.reason = error instanceof Error && error.name === "TimeoutError" ? "woo_timeout"
            : trace.orderAttempts ? "order_uncertain" : "preflight_failed";
        return trace.orderAttempts ? uncertainOrder() : unavailable();
    }
}

// New checkout clients opt in. The last line carries the original JSON status and body.
// Keep the same rate limiter, validation and single order submission for both formats.
function streamOrder(request: Request, env: Env) {
    const requestId = crypto.randomUUID();
    const encoder = new TextEncoder();
    let closed = false;
    const body = new ReadableStream<Uint8Array>({
        async start(controller) {
            function write(event: unknown) {
                if (!closed) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
            }
            const response = await protectCheckout(request, env, trace => {
                trace.report = (step, state, duration) => write({ step, state, duration });
                return handleOrder(request, env, fetch, trace);
            }, "order", requestId);
            write({ status: response.status, result: await response.json() });
            if (!closed) controller.close();
            closed = true;
        },
        cancel() { closed = true; },
    });
    return new Response(body, { headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform",
        "X-Content-Type-Options": "nosniff", "X-Request-ID": requestId,
    } });
}

const worker = {
    async scheduled({ cron }: { cron: string }, env: Env) {
        if (cron === ADDRESS_CATALOG_CRON && env.ADDRESS_CATALOG) await refreshAddressCatalog(env.ADDRESS_CATALOG);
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
            if (request.headers.get("Accept") === "application/x-ndjson") return streamOrder(request, env);
            return protectCheckout(request, env, trace => handleOrder(request, env, fetch, trace));
        }
        if (path.startsWith("/api/")) return json({ error: "Not found" }, 404);
        return env.ASSETS.fetch(request);
    },
};
export default worker;
