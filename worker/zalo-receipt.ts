import { formatPrice } from "../src/lib/commerce";
import { resolveLines, type OrderInput } from "../src/lib/orders";
import type { OrderEnv, OrdersDatabase, WorkContext } from "./order-processing";

export const receiptLifetime = 15 * 60;

export function buyerBotUrl(env: OrderEnv, hostname: string) {
    if (hostname !== "lavuon.cafe" || env.ZALO_NOTIFICATIONS !== "buyer_bot" ||
        !env.ZALO_BOT_TOKEN || !env.ZALO_WEBHOOK_SECRET || env.ZALO_WEBHOOK_SECRET.length < 32) return;
    const url = env.ZALO_BOT_URL;
    if (url && /^https:\/\/zalo\.me\/[a-zA-Z0-9_/-]+$/.test(url)) return url;
}

function receiptText(reference: string, payload: string) {
    const text = ["Là Vườn Coffee đã nhận yêu cầu đặt hàng.", "Mã yêu cầu: " + reference];
    try {
        const { items, displayed } = JSON.parse(payload) as OrderInput;
        const lines = resolveLines(items);
        const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
        text.push("Số lượng: " + lines.reduce((count, line) => count + line.quantity, 0));
        if (lines.every((line, i) => line.price === displayed[i]?.price && line.size === displayed[i]?.size)) {
            text.push("Tiền hàng tạm tính: " + formatPrice(subtotal));
        }
    } catch { /* If the catalogue changed, acknowledge receipt without quoting a price. */ }
    text.push("Cửa hàng sẽ kiểm tra tồn kho và gọi xác nhận giá, phí giao hàng cùng số tiền cần thanh toán.");
    return text.join("\n");
}

async function reply(db: OrdersDatabase, token: string, chatId: string, row: { reference: string; payload: string }) {
    let messageId: string | null = null;
    let reason: string | null = "buyer_bot_uncertain";
    try {
        const response = await fetch(`https://bot-api.zaloplatforms.com/bot${token}/sendMessage`, {
            method: "POST", redirect: "manual", signal: AbortSignal.timeout(6000),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: chatId, text: receiptText(row.reference, row.payload) }),
        });
        const result = response.status >= 300 && response.status < 400 ? null : await response.json();
        if (response.ok && result?.ok === true && result.result?.message_id) {
            messageId = String(result.result.message_id);
            reason = null;
        } else if (result?.ok === false) {
            reason = result.error_code === 429 ? "buyer_bot_quota" : "buyer_bot_rejected";
        }
    } catch { /* Never log the token-bearing URL or repeat an uncertain send. */ }
    await db.prepare(`UPDATE order_notifications SET state=?, reason=?, message_id=?
        WHERE reference=? AND recipient='customer' AND state='sending' AND reason='buyer_bot_sending'`)
        .bind(messageId ? "sent" : "review", reason, messageId, row.reference).run();
}

export async function receiveBuyerMessage(request: Request, env: OrderEnv, ctx: WorkContext | undefined, readBody: (r: Request) => Promise<unknown>) {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    const secret = env.ZALO_WEBHOOK_SECRET;
    if (new URL(request.url).hostname !== "lavuon.cafe" || !secret || secret.length < 32 ||
        request.headers.get("X-Bot-Api-Secret-Token") !== secret) return new Response(null, { status: 403 });
    const ok = new Response(null, { status: 200 });
    if (!buyerBotUrl(env, "lavuon.cafe")) return ok;
    const event = await readBody(request).catch(() => null) as {
        event_name?: string;
        message?: { text?: string; from?: { is_bot?: boolean }; chat?: { id?: string; chat_type?: string } };
    } | null;
    const message = event?.message;
    const chatId = message?.chat?.id;
    if (event?.event_name !== "message.text.received" || message?.chat?.chat_type !== "PRIVATE" ||
        message.from?.is_bot !== false || typeof chatId !== "string" || !chatId || typeof message.text !== "string") return ok;
    const code = message.text.trim().toUpperCase();
    if (!/^LV-[A-F0-9]{20}$/.test(code)) return ok;
    const db = env.ORDERS_DB;
    if (!db) return new Response(null, { status: 503 });
    const row = await db.prepare(`UPDATE order_requests SET buyer_code=NULL
        WHERE buyer_code=? AND accepted_at > unixepoch()-? AND storefront='lavuon.cafe' AND notify=0
        RETURNING reference, payload`).bind(code, receiptLifetime).first<{ reference: string; payload: string }>();
    if (row) {
        const delivery = reply(db, env.ZALO_BOT_TOKEN!, chatId, row).catch(() => console.error("buyer_receipt_interrupted"));
        if (ctx) ctx.waitUntil(delivery);
        else await delivery;
    }
    return ok;
}
