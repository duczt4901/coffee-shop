import { CONTACT_ACTION, contactTopics, isContactTopic } from "../src/lib/contact-topics";
import { checkoutChallengeConfig, verifyCheckoutChallenge } from "./checkout-challenge";
import type { Env } from "./index";

const reply = (status: number, body: object = {}) =>
    Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function handleContact(request: Request, env: Env, readBody: (request: Request) => Promise<unknown>) {
    const { hostname, origin } = new URL(request.url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
    if (!local && hostname !== "lavuon.cafe") return reply(403);
    if (request.method !== "GET" && request.method !== "POST") return reply(405);
    const challenge = checkoutChallengeConfig(env, hostname);
    if (!challenge || !env.ZALO_BOT_TOKEN || !env.ZALO_CHAT_ID || (!local && !env.CONTACT_RATE_LIMITER)) return reply(503);
    if (request.method === "GET") return reply(200, { siteKey: challenge.siteKey });
    const source = request.headers.get("Origin") ?? "";
    const localDev = local && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(source);
    if (source !== origin && !localDev) return reply(403);
    if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") return reply(415);
    try {
        if (env.CONTACT_RATE_LIMITER && !(await env.CONTACT_RATE_LIMITER.limit({
            key: request.headers.get("CF-Connecting-IP") || "unknown",
        })).success) return reply(429);
        const body = await readBody(request).catch(() => null);
        if (!body || typeof body !== "object") return reply(400);
        const { name, phone, topic, message, product, consent, token } = body as Record<string, unknown>;
        if (typeof name !== "string" || !name.trim() || name.length > 100 || /[\r\n]/.test(name) ||
            typeof phone !== "string" || phone.length > 24 || !/^\+?\d{7,15}$/.test(phone.replace(/[ ().-]/g, "")) ||
            !isContactTopic(topic) || typeof message !== "string" || message.length > 600 ||
            typeof product !== "string" || product.length > 240 || /[\r\n]/.test(product) || consent !== true) return reply(400);
        if (typeof token !== "string" || !token.trim() || token.length > 2048 ||
            !await verifyCheckoutChallenge(token, hostname, challenge, fetch, CONTACT_ACTION)) return reply(403);
        const text = [
            "Yêu cầu liên hệ mới · Là Vườn Coffee",
            "Chủ đề: " + contactTopics[topic], "Họ tên: " + name.trim(), "Điện thoại: " + phone.trim(),
            product && "Sản phẩm: " + product, message.trim() && "Nội dung: " + message.trim(),
        ].filter(Boolean).join("\n");
        const sent = await fetch(`https://bot-api.zaloplatforms.com/bot${env.ZALO_BOT_TOKEN}/sendMessage`, {
            method: "POST", redirect: "manual", signal: AbortSignal.timeout(6500),
            headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: env.ZALO_CHAT_ID, text }),
        });
        if (!sent.ok) return reply(502);
        const result = await sent.json() as { ok?: boolean; result?: { message_id?: unknown } };
        return result?.ok === true && result.result?.message_id ? reply(200, { sent: true }) : reply(502);
    } catch {
        return reply(503);
    }
}
