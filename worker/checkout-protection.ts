import type { ReportStep } from "../src/lib/order-progress";

export interface CheckoutProtectionEnv {
    ORDER_RATE_LIMITER?: { limit(input: { key: string }): Promise<{ success: boolean }> };
    CHECKOUT_CONFIG_RATE_LIMITER?: CheckoutProtectionEnv["ORDER_RATE_LIMITER"];
}

export type CheckoutTrace = {
    report?: ReportStep;
    stage: "rate_limit" | "validation" | "challenge" | "policy" | "woocommerce" | "catalog" | "receipt";
    wooWaitMs?: number;
    wooStatus?: number;
    reason?: string;
    orderRef?: string;
    orderAttempts?: number;
};

const unavailable = () =>
    Response.json(
        { code: "checkout_unavailable", error: "Cửa hàng chưa thể nhận đơn lúc này. Vui lòng thử lại sau." },
        { status: 503, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
    );

export function uncertainOrder() {
    return Response.json(
        { code: "order_uncertain", error: "Chưa xác nhận được kết quả đặt hàng. Vui lòng kiểm tra với cửa hàng trước khi đặt đơn mới." },
        { status: 503, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
    );
}

export async function protectCheckout(request: Request, env: CheckoutProtectionEnv, submit: (trace: CheckoutTrace) => Promise<Response>, kind: "order" | "config" = "order", requestId = crypto.randomUUID()) {
    const started = performance.now();
    const limiter = kind === "order" ? env.ORDER_RATE_LIMITER : env.CHECKOUT_CONFIG_RATE_LIMITER;
    const trace: CheckoutTrace = { stage: "rate_limit" };

    function finish(response: Response, outcome: string) {
        response.headers.set("X-Request-ID", requestId);
        const entry = {
            event: kind === "order" ? "checkout_order_request" : "checkout_config_request",
            requestId,
            ...(kind === "order" ? { orderAttempts: trace.orderAttempts ?? 0 } : {}),
            ...(trace.orderRef ? { orderRef: trace.orderRef } : {}),
            ...(trace.wooWaitMs !== undefined ? { wooWaitMs: trace.wooWaitMs, wooStatus: trace.wooStatus } : {}),
            stage: trace.stage,
            outcome: trace.reason ?? outcome,
            status: response.status,
            durationMs: Math.round(performance.now() - started),
        };
        if (response.status >= 500) console.error(entry);
        else console.info(entry);
        return response;
    }

    if (limiter) {
        let success: boolean;
        try {
            ({ success } = await limiter.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" }));
        } catch {
            return finish(unavailable(), "rate_limiter_unavailable");
        }
        if (!success) {
            const response = Response.json(
                { code: "rate_limited", error: kind === "order" ? "Bạn đã gửi nhiều đơn trong thời gian ngắn. Vui lòng thử lại sau 60 giây." : "Bạn đã tải thông tin giao hàng nhiều lần. Vui lòng thử lại sau 60 giây." },
                { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60", "X-Content-Type-Options": "nosniff" } },
            );
            return finish(response, "rate_limited");
        }
    } else if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname)) {
        return finish(unavailable(), "rate_limiter_unconfigured");
    }

    try {
        trace.stage = kind === "order" ? "validation" : "policy";
        return finish(await submit(trace), kind === "order" ? "order_response" : "config_response");
    } catch {
        return kind === "order" ? finish(uncertainOrder(), "order_uncertain") : finish(unavailable(), "config_failure");
    }
}
