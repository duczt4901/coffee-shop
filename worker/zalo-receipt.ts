import { formatPrice, getPurchasableProduct } from "../src/lib/commerce";
import { orderShipping, type StoredOrder } from "./woocommerce-order";
import ownerTemplate from "../wordpress/zalo-template.json";
import { resolveLines, type OrderInput } from "../src/lib/orders";
import type { OrderEnv, OrdersDatabase, WorkContext } from "./order-processing";

export const receiptLifetime = 15 * 60;

// Once either new setting exists, an old "both" switch cannot enable paid sends.
export function notificationChannels(env: OrderEnv) {
    const legacy = env.ZALO_OWNER_ENABLED === undefined && env.ZALO_CUSTOMER_MODE === undefined;
    const customer = legacy ? env.ZALO_NOTIFICATIONS : env.ZALO_CUSTOMER_MODE;
    return {
        owner: legacy ? env.ZALO_NOTIFICATIONS === "both" : env.ZALO_OWNER_ENABLED === "true",
        zbs: legacy ? customer === "both" : customer === "zbs",
        buyerBot: customer === "buyer_bot",
    };
}

const ordersUrl = "https://lavuon.cu.ma/wp-admin/admin.php?page=wc-orders";

const vietnamTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const vietnamDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh" });

// Zalo offsets use UTF-16. Style the final text without interpreting markup in customer input.
export function ownerTextStyles(text: string) {
    const styles = [];
    for (const match of text.matchAll(/^.+$/gm)) {
        const line = match[0];
        const title = match.index === 0 && line.startsWith("Đơn hàng mới - ");
        const label = line === "Sản phẩm" || line === "Danh sách đơn ↗";
        const value = line.indexOf(": ");
        if (!title && !label && value < 0) continue;
        const offset = title || label ? 0 : value + 2;
        if (offset < line.length) styles.push({
            start: match.index + offset, len: line.length - offset, st: title ? ["b", "f_18"] : ["b"],
        });
    }
    return styles.length ? styles : undefined;
}

export function ownerMessage(orderNumber: string, payload: string, template?: string, acceptedAt = Date.now() / 1000) {
    const date = new Date(acceptedAt * 1000);
    const orderTime = vietnamTime.format(date) + " " + vietnamDate.format(date);
    const fallback = [
        "Đơn hàng mới - " + orderTime, "Mã đơn hàng: " + orderNumber,
        "Cần kiểm tra lại sản phẩm, giá và phí giao hàng.", "Danh sách đơn ↗\n" + ordersUrl,
    ].join("\n──────────────────\n");
    if (template?.trim() === ownerTemplate.previousDefault) template = ownerTemplate.default;
    try {
        const order = JSON.parse(payload) as StoredOrder;
        const { items, displayed, customer, notes } = order;
        const lines = resolveLines(items);
        const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
        if (!Number.isSafeInteger(subtotal) || !lines.every((line, i) =>
            line.price === displayed[i]?.price && line.size === displayed[i]?.size)) return fallback;
        const fee = orderShipping(subtotal, order);
        const details = lines.map((line, i) => {
            const product = getPurchasableProduct(items[i])!;
            const name = product.name.replace(/^Là Vườn Coffee\s+/i, "").slice(0, 48);
            return `• ${name} · ${line.size.slice(0, 20)} × ${line.quantity}`;
        });
        // Keep buyer input on one line. Values are never interpreted as additional placeholders.
        const plain = (s: string) => s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ").trim();
        const values: Record<keyof typeof ownerTemplate.variables, string> = {
            order_time: orderTime, order_id: orderNumber, order_url: ordersUrl, products: details.join("\n"),
            quantity: String(lines.reduce((sum, line) => sum + line.quantity, 0)),
            subtotal: formatPrice(subtotal),
            shipping_fee: fee === null ? "Chờ xác nhận" : fee === 0 ? "Miễn phí" : formatPrice(fee),
            total: fee === null ? formatPrice(subtotal) + " (chưa gồm phí giao hàng)" : formatPrice(subtotal + fee),
            customer_name: plain(customer.name), phone: plain(customer.phone),
            email: plain(customer.email || "") || "Không cung cấp",
            address: [customer.address, customer.ward, customer.city].map(plain).join(", "),
            notes: plain(notes || "") || "Không có",
        };
        const render = (source: string) => {
            let valid = true;
            const result = source.replace(/\{([a-z_]+)\}|[{}]/g, (_, name: keyof typeof values) => {
                if (Object.hasOwn(values, name)) return values[name];
                valid = false;
                return "";
            }).trim();
            return valid && result.length <= 2000 ? result : "";
        };
        return (template && template.length <= 1500 && render(template)) || render(ownerTemplate.fallback) || fallback;
    } catch { return fallback; }
}

export function buyerBotUrl(env: OrderEnv, hostname: string) {
    if (hostname !== "lavuon.cafe" || !notificationChannels(env).buyerBot ||
        !env.ZALO_BOT_TOKEN || !env.ZALO_WEBHOOK_SECRET || env.ZALO_WEBHOOK_SECRET.length < 32) return;
    const url = env.ZALO_BOT_URL;
    if (url && /^https:\/\/zalo\.me\/[a-zA-Z0-9_/-]+$/.test(url)) return url;
}

function receiptText(orderNumber: string, payload: string) {
    const text = ["Là Vườn Coffee đã nhận yêu cầu đặt hàng.", "Mã đơn hàng: " + orderNumber];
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

type BuyerReceipt = { reference: string; payload: string; number: string };

async function reply(db: OrdersDatabase, token: string, chatId: string, row: BuyerReceipt) {
    let messageId: string | null = null;
    let reason: string | null = "buyer_bot_uncertain";
    try {
        const response = await fetch(`https://bot-api.zaloplatforms.com/bot${token}/sendMessage`, {
            method: "POST", redirect: "manual", signal: AbortSignal.timeout(6000),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: chatId, text: receiptText(row.number, row.payload) }),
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

type BotEvent = {
    event_name?: string;
    message?: { text?: string; date?: number; from?: { is_bot?: boolean }; chat?: { id?: string; chat_type?: string } };
};

function privateText(event?: BotEvent | null) {
    const message = event?.message;
    const chatId = message?.chat?.id;
    if (event?.event_name === "message.text.received" && message?.chat?.chat_type === "PRIVATE" &&
        message.from?.is_bot === false && typeof chatId === "string" && chatId && typeof message.text === "string") {
        return { chatId, text: message.text.trim(), date: message.date };
    }
}

// Discovery only. Never register a recipient based on an incoming chat.
async function respondToOwnerPairing(env: OrderEnv, message: NonNullable<ReturnType<typeof privateText>>) {
    if (env.ZALO_CHAT_ID || notificationChannels(env).owner) return;
    const token = env.ZALO_BOT_TOKEN;
    const code = env.ZALO_PAIR_CODE;
    if (!token || !code || !/^[A-Za-z0-9_-]{8,64}$/.test(code) || code === token || code === env.ZALO_WEBHOOK_SECRET) {
        console.warn("zalo_pair_unconfigured");
        return;
    }
    if (message.text.slice(3).trim() !== code) {
        console.warn("zalo_pair_code_mismatch");
        return;
    }
    if (typeof message.date !== "number" || !Number.isSafeInteger(message.date) ||
        Math.abs(Date.now() - message.date) > 5 * 60_000) {
        console.warn("zalo_pair_expired");
        return;
    }
    try {
        const sent = await fetch(`https://bot-api.zaloplatforms.com/bot${token}/sendMessage`, {
            method: "POST", redirect: "manual", signal: AbortSignal.timeout(9000),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                chat_id: message.chatId,
                text: "Là Vườn Coffee · ZALO_CHAT_ID của bạn\n" + message.chatId +
                    "\nLưu ID này vào Secret trên Cloudflare, xóa ZALO_PAIR_CODE và bật ZALO_OWNER_ENABLED.",
            }),
        });
        const result = sent.ok ? await sent.json() : null;
        if (result?.ok === true && result.result?.message_id) console.info("zalo_pair_replied");
        else console.warn("zalo_pair_reply_failed", sent.status);
    } catch { console.warn("zalo_pair_unavailable"); }
}

export async function receiveZaloWebhook(request: Request, env: OrderEnv, ctx: WorkContext | undefined, readBody: (r: Request) => Promise<unknown>) {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    const secret = env.ZALO_WEBHOOK_SECRET;
    const url = new URL(request.url);
    // Zalo accepts 8–256 characters. Keep the 32-character minimum for buyer receipts.
    const pairingOnly = url.pathname.replace(/\/$/, "") === "/api/zalo/webhook" && !notificationChannels(env).buyerBot;
    if (url.hostname !== "lavuon.cafe" || !secret || secret.length < (pairingOnly ? 8 : 32) || secret.length > 256 ||
        secret === env.ZALO_BOT_TOKEN || secret === env.ZALO_PAIR_CODE ||
        request.headers.get("X-Bot-Api-Secret-Token") !== secret) return new Response(null, { status: 403 });
    const ok = new Response(null, { status: 200 });
    const message = privateText(await readBody(request).catch(() => null) as BotEvent | null);
    if (!message) return ok;
    if (/^\/id(?:\s|$)/i.test(message.text)) {
        const delivery = respondToOwnerPairing(env, message);
        if (ctx) ctx.waitUntil(delivery);
        else await delivery;
        return ok;
    }
    if (!buyerBotUrl(env, "lavuon.cafe")) return ok;
    const { chatId } = message;
    const code = message.text.toUpperCase();
    if (!/^LV-[A-F0-9]{20}$/.test(code)) return ok;
    const db = env.ORDERS_DB;
    if (!db) return new Response(null, { status: 503 });
    const row = await db.prepare(`UPDATE order_requests SET buyer_code=NULL
        WHERE buyer_code=? AND accepted_at > unixepoch()-? AND storefront='lavuon.cafe'
        AND NOT EXISTS (SELECT 1 FROM order_notifications n
            WHERE n.reference=order_requests.reference AND n.recipient='customer')
        RETURNING reference, payload, (SELECT number FROM order_numbers n WHERE n.reference=order_requests.reference) AS number`)
        .bind(code, receiptLifetime).first<BuyerReceipt>();
    if (row) {
        const delivery = reply(db, env.ZALO_BOT_TOKEN!, chatId, row).catch(() => console.error("buyer_receipt_interrupted"));
        if (ctx) ctx.waitUntil(delivery);
        else await delivery;
    }
    return ok;
}
