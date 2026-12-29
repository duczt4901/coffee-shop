import type { OrderInput } from "../src/lib/orders";
import { notificationChannels, ownerMessage, ownerTextStyles } from "./zalo-receipt";
import { submitWooCommerceOrder, wooCommerceOrderConfig, type WooCommerceOrderEnv, type WooResult } from "./woocommerce-order";
import { shippingPolicy } from "../src/lib/checkout-config";

interface Statement {
    bind(...values: (string | number | null)[]): Statement;
    first<T>(): Promise<T | null>;
    all<T>(): Promise<{ results: T[] }>;
    run(): Promise<unknown>;
}
export interface OrdersDatabase { prepare(sql: string): Statement }
export interface WorkContext { waitUntil(task: Promise<unknown>): void }
export interface OrderEnv extends WooCommerceOrderEnv {
    ORDERS_DB?: OrdersDatabase;
    ORDER_QUEUE?: { send(reference: string): Promise<unknown> };
    ZALO_NOTIFICATIONS?: string;
    ZALO_OWNER_ENABLED?: string;
    ZALO_CUSTOMER_MODE?: string;
    ZALO_BOT_TOKEN?: string;
    ZALO_PAIR_CODE?: string;
    ZALO_BOT_URL?: string;
    ZALO_WEBHOOK_SECRET?: string;
    ZALO_CHAT_ID?: string;
    ZBS_ACCESS_TOKEN?: string;
    ZBS_TEMPLATE_ID?: string;
}
const now = () => Math.floor(Date.now() / 1000);
const backoff = (attempt: number) => Math.min(1800, 60 * 2 ** Math.min(attempt - 1, 5));
type Ref = { reference: string };
type Notice = Ref & { recipient: "owner" | "customer"; attempts: number; payload: string; number: string; accepted_at: number };

type AcceptedOrder = { code?: string; acceptedAt: number };
// A replay is compared with the original buyer input. The policy stamp is
// server-owned and can change between acceptance and a lost-response retry.
export async function previousAcceptance(db: OrdersDatabase, input: OrderInput, buyerBot: boolean) {
    const existing = await db.prepare(`SELECT payload, accepted_at${buyerBot ? ", buyer_code" : ""}
        FROM order_requests WHERE reference = ?`)
        .bind(input.reference).first<{ payload: string; accepted_at: number; buyer_code?: string }>();
    if (!existing) return undefined;
    const stored = JSON.parse(existing.payload);
    const retry = { ...input };
    delete stored.shippingThreshold;
    delete stored.shippingBaseFee;
    delete retry.shippingThreshold;
    // A retry cannot change the acceptance recorded with the original request.
    delete stored.policyAcceptance;
    delete retry.policyAcceptance;
    return JSON.stringify(stored) === JSON.stringify(retry) ? { code: existing.buyer_code, acceptedAt: existing.accepted_at } : null;
}

export async function acceptOrder(db: OrdersDatabase, env: OrderEnv, input: OrderInput, hostname: string,
    ctx?: WorkContext, buyerBot = false): Promise<AcceptedOrder | null> {
    // Store the server policy with the accepted order, independent of subsequent CMS changes.
    const payload = JSON.stringify({ ...input, shippingThreshold: shippingPolicy.freeShippingThreshold,
        shippingBaseFee: shippingPolicy.shippingFee });
    const { owner, zbs } = notificationChannels(env);
    const notify = hostname === "lavuon.cafe" && (owner || zbs);
    const only = notify && owner !== zbs ? (owner ? "owner" : "customer") : null;
    const time = now();
    const params = [input.reference, payload, hostname, time, time + 90, Number(notify)];
    const code = buyerBot && !zbs ? "LV-" + Array.from(crypto.getRandomValues(new Uint8Array(10)),
        byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase() : undefined;
    let inserted: Ref | null;
    try {
        inserted = await db.prepare(`INSERT INTO order_requests
            (reference, payload, storefront, accepted_at, dispatch_at, notify${only ? ", notify_only" : ""}${code ? ", buyer_code" : ""})
            VALUES (?, ?, ?, ?, ?, ?${only ? ", ?" : ""}${code ? ", ?" : ""}) ON CONFLICT(reference) DO NOTHING RETURNING reference`)
            .bind(...params, ...(only ? [only] : []), ...(code ? [code] : [])).first<Ref>();
    } catch (error) {
        // A premature feature switch must not block checkout on the old D1 schema.
        if (only && error instanceof Error && /no column named notify_only/i.test(error.message)) {
            console.error("notification_channels_migration_missing");
            return acceptOrder(db, { ...env, ZALO_OWNER_ENABLED: "false", ZALO_CUSTOMER_MODE: "off" },
                input, hostname, ctx, buyerBot);
        }
        if (code && error instanceof Error && /no column named buyer_code/i.test(error.message)) {
            console.error("buyer_receipt_migration_missing");
            return acceptOrder(db, env, input, hostname, ctx);
        }
        throw error;
    }
    if (!inserted) {
        const existing = await previousAcceptance(db, input, !!code);
        if (existing === undefined) throw new Error("acceptance_unknown");
        return existing;
    }
    // Nothing after the commit can turn an accepted request into a rejection.
    try {
        ctx?.waitUntil(dispatch(env, db, inserted.reference, notify).catch(() => console.error("order_dispatch_interrupted")));
    } catch { console.error("order_dispatch_unscheduled"); }
    return { code, acceptedAt: time };
}

async function loadOwnerTemplate(woo: NonNullable<ReturnType<typeof wooCommerceOrderConfig>>) {
    try {
        const response = await fetch(woo.base + "/lavuon-zalo-template", {
            method: "GET", redirect: "manual", signal: AbortSignal.timeout(8000),
            headers: { Authorization: woo.authorization, "Cache-Control": "no-store", "X-Lavuon-Order-Time": "1" },
        });
        if (response.ok) {
            const data = await response.json();
            if (typeof data?.template === "string") return data.template.replace(/\r\n?/g, "\n");
        }
    } catch { /* A CMS failure must not suppress or delay checkout. */ }
    console.warn("zalo_owner_template_fallback");
}

async function deliver(env: OrderEnv, db: OrdersDatabase, notice: Notice) {
    const { reference, recipient, attempts } = notice;
    const owner = recipient === "owner";
    const channels = notificationChannels(env);
    const configured = owner ? env.ZALO_BOT_TOKEN && env.ZALO_CHAT_ID : env.ZBS_ACCESS_TOKEN && env.ZBS_TEMPLATE_ID;
    let state = "review", reason: string | null = "zalo_uncertain", messageId: string | null = null;
    if (!(owner ? channels.owner : channels.zbs)) {
        reason = "zalo_disabled";
    } else if (!configured) {
        state = attempts < 5 ? "pending" : "review";
        reason = "zalo_unconfigured";
    } else {
        try {
            const url = owner ? `https://bot-api.zaloplatforms.com/bot${env.ZALO_BOT_TOKEN}/sendMessage`
                : "https://business.openapi.zalo.me/message/template";
            const headers = new Headers({ "Content-Type": "application/json" });
            if (!owner) headers.set("access_token", env.ZBS_ACCESS_TOKEN!);
            const woo = owner && wooCommerceOrderConfig(env, "lavuon.cafe");
            const text = owner ? ownerMessage(notice.number, notice.payload, woo ? await loadOwnerTemplate(woo) : undefined, notice.accepted_at) : "";
            const body = owner ? { chat_id: env.ZALO_CHAT_ID, text, text_styles: ownerTextStyles(text) }
                : zbsMessage(env.ZBS_TEMPLATE_ID!, notice);
            const response = await fetch(url, {
                method: "POST", redirect: "manual", signal: AbortSignal.timeout(6000), headers, body: JSON.stringify(body),
            });
            const data = response.status >= 300 && response.status < 400 ? null : await response.json();
            const id = owner ? data?.result?.message_id : data?.data?.msg_id ?? data?.msg_id;
            if (response.ok && id && (owner ? data?.ok === true : data?.error === 0)) {
                state = "sent";
                messageId = String(id);
                reason = null;
            } else if (owner && (response.status === 429 || data?.error_code === 429)) {
                reason = "zalo_quota";
            } else if (response.status < 500 && (owner ? data?.ok === false : Number.isInteger(data?.error) && data.error !== 0)) {
                state = attempts < 5 ? "pending" : "review";
                reason = "zalo_rejected";
            }
        } catch { /* A timeout may follow delivery. Do not resend automatically or log the token-bearing URL. */ }
    }
    await db.prepare(`UPDATE order_notifications SET state=?, reason=?, message_id=?, due_at=?
        WHERE reference=? AND recipient=? AND state='sending' AND attempts=?`)
        .bind(state, reason, messageId, now() + backoff(attempts), reference, recipient, attempts).run();
    if (state === "review") console.warn({ event: "notification_review", reference, recipient, reason });
}

function zbsMessage(templateId: string, { reference, number, payload, attempts }: Notice) {
    const { customer } = JSON.parse(payload) as OrderInput;
    return { phone: "84" + customer.phone.slice(1), template_id: templateId,
        template_data: { customer_name: customer.name, order_code: number },
        tracking_id: reference.replaceAll("-", "") + "c" + attempts };
}

async function dispatch(env: OrderEnv, db: OrdersDatabase, reference: string, notify: boolean, publish = true) {
    const deliveries: Promise<void>[] = [];
    if (notify) {
        const time = now();
        try {
            const { results } = await db.prepare(`UPDATE order_notifications SET state='sending', due_at=?, attempts=attempts+1
                WHERE reference=? AND state='pending' AND due_at<=?
                AND EXISTS (SELECT 1 FROM order_requests WHERE reference=? AND storefront='lavuon.cafe')
                RETURNING reference, recipient, attempts,
                (SELECT accepted_at FROM order_requests WHERE reference=?) AS accepted_at,
                (SELECT payload FROM order_requests WHERE reference=?) AS payload,
                (SELECT number FROM order_numbers WHERE reference=?) AS number`)
                .bind(time + 90, reference, time, reference, reference, reference, reference).all<Notice>();
            for (const row of results) deliveries.push(deliver(env, db, row));
        } catch { console.error({ event: "notification_claim_failed", reference }); }
    }
    // Template lookup and notification delivery never gate Queue publication.
    if (publish) {
        try {
            if (!env.ORDER_QUEUE) throw new Error("queue_unconfigured");
            deliveries.push(env.ORDER_QUEUE.send(reference).then(() => {}));
        } catch { console.error({ event: "queue_unavailable", reference }); }
    }
    const results = await Promise.allSettled(deliveries);
    if (results.some(r => r.status === "rejected")) console.error({ event: "dispatch_failed", reference });
}

export async function consumeOrder(env: OrderEnv, reference: string) {
    const db = env.ORDERS_DB;
    if (!db) throw new Error("orders_db_unavailable");
    const time = now();
    const token = crypto.randomUUID();
    // ready_at is the lease deadline while processing. A stale consumer cannot finish its successor's job.
    const row = await db.prepare(`UPDATE order_requests SET state='processing', attempts=attempts+1,
        lease=?, ready_at=?, dispatch_at=? WHERE reference=? AND state IN ('pending','processing')
        AND ready_at<=? AND (SELECT resume_at FROM woo_gate WHERE id=1)<=?
        RETURNING payload, storefront, attempts, (SELECT number FROM order_numbers WHERE reference=?) AS number`)
        .bind(token, time + 90, time + 90, reference, time, time, reference)
        .first<{ payload: string; storefront: string; attempts: number; number: string }>();
    if (!row) return;
    const config = wooCommerceOrderConfig(env, row.storefront);
    let result: WooResult;
    try {
        result = config ? await submitWooCommerceOrder(JSON.parse(row.payload), config, fetch, row.number)
            : { state: "pending", reason: "woo_unconfigured" };
    } catch {
        result = { state: "pending", reason: "woo_unreachable" };
    }
    if (result.state === "pending" && result.reason === "woo_claimed" && row.attempts >= 3) {
        result = { state: "review", reason: "woo_claimed" };
    }
    const due = now() + backoff(row.attempts);
    if (result.state === "pending" && result.reason !== "woo_claimed") {
        await db.prepare(`UPDATE woo_gate SET resume_at=MAX(resume_at, ?) WHERE id=1
            AND EXISTS (SELECT 1 FROM order_requests WHERE reference=? AND lease=?)`)
            .bind(Math.min(due, now() + 300), reference, token).run();
    }
    const reason = result.state === "completed" ? null : result.reason;
    await db.prepare(`UPDATE order_requests SET state=?, woo_id=?, reason=?, lease=NULL, ready_at=?, dispatch_at=?
        WHERE reference=? AND lease=?`).bind(result.state, result.state === "completed" ? result.id : null,
        reason, due, due, reference, token).run();
    console.info({ event: "order_processing", reference, state: result.state, reason });
    return result.state;
}

export async function recoverOrders(env: OrderEnv) {
    const db = env.ORDERS_DB;
    if (!db) throw new Error("orders_db_unavailable");
    const time = now();
    // Reserve a bounded window. If the cron itself stops or a message expires, it becomes due again.
    const orders = await db.prepare(`UPDATE order_requests SET dispatch_at=? WHERE reference IN (
        SELECT reference FROM order_requests WHERE state IN ('pending','processing') AND dispatch_at<=?
        AND (SELECT resume_at FROM woo_gate WHERE id=1)<=? ORDER BY dispatch_at LIMIT 10)
        RETURNING reference, notify`).bind(time + 90, time, time).all<Ref & { notify: number }>();
    const notices = await db.prepare(`SELECT reference, state FROM order_notifications
        WHERE state IN ('pending','sending') AND due_at<=? ORDER BY due_at LIMIT 6`)
        .bind(time).all<Ref & { state: string }>();
    const work: Promise<unknown>[] = orders.results.map(row => dispatch(env, db, row.reference, !!row.notify));
    const dispatched = new Set(orders.results.map(row => row.reference));
    for (const row of notices.results) {
        if (row.state === "sending") {
            work.push(db.prepare(`UPDATE order_notifications SET state='review', reason='zalo_uncertain'
                WHERE reference=? AND state='sending' AND due_at<=?`).bind(row.reference, time).run());
        } else if (!dispatched.has(row.reference)) {
            dispatched.add(row.reference);
            work.push(dispatch(env, db, row.reference, true, false));
        }
    }
    await Promise.all(work);
}
