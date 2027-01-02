import { z } from "zod";
import { products } from "../src/data/products";
import type { OrderInput } from "../src/lib/orders";
import type { Env } from "./index";

const consent = z.object({
    clientId: z.string().regex(/^\d{1,20}\.\d{1,20}$/),
    grant: z.string().uuid(),
    measurementId: z.string().regex(/^G-[A-Z0-9]{6,20}$/),
    checkoutType: z.enum(["cart", "buy_now"]).optional(),
});

export async function linkPurchase(env: Env, body: unknown, reference: string) {
    if (!env.ORDERS_DB || !env.GA4_API_SECRET || !env.GA4_MEASUREMENT_ID) return;
    const parsed = consent.safeParse((body as { analytics?: unknown }).analytics);
    if (!parsed.success || parsed.data.measurementId !== env.GA4_MEASUREMENT_ID) return;
    const { grant, clientId, checkoutType } = parsed.data;
    // Link only within the initial acceptance window.
    await env.ORDERS_DB.prepare(`INSERT OR IGNORE INTO ga_purchases
        (reference,consent_key,client_id,measurement_id,transaction_id,checkout_type,expires_at)
        SELECT reference,?,?,?,?,?,accepted_at+2592000 FROM order_requests
        WHERE reference=? AND storefront='lavuon.cafe' AND accepted_at>=unixepoch()-60
        AND NOT EXISTS (SELECT 1 FROM ga_revocations WHERE consent_key=?)`)
        .bind(grant, clientId, env.GA4_MEASUREMENT_ID, crypto.randomUUID(), checkoutType ?? null, reference, grant).run();
}

export async function revokeAnalytics(request: Request, env: Env, readBody: (request: Request) => Promise<unknown>) {
    const origin = new URL(request.url).origin;
    if (request.method !== "POST" || origin !== "https://lavuon.cafe" || request.headers.get("Origin") !== origin ||
        request.headers.get("Content-Type") !== "application/json") return new Response(null, { status: 403 });
    if (!env.ORDERS_DB) return new Response(null, { status: 503 });
    const parsed = z.object({ grant: z.string().uuid() }).safeParse(await readBody(request).catch(() => null));
    if (!parsed.success) return new Response(null, { status: 400 });
    // Keep a short tombstone in case withdrawal arrives before the order response.
    await env.ORDERS_DB.prepare("INSERT OR IGNORE INTO ga_revocations VALUES(?,unixepoch()+3600)")
        .bind(parsed.data.grant).run();
    return new Response(null, { status: 204 });
}

type Ready = { reference: string; items: string; displayed: string; amounts: string; shipping: number; total: number };

export async function sendPurchases(env: Env, send = fetch) {
    const db = env.ORDERS_DB;
    if (!db || !env.GA4_API_SECRET || !env.GA4_MEASUREMENT_ID) return;
    await db.prepare("DELETE FROM ga_revocations WHERE expires_at<=unixepoch()").run();
    await db.prepare("DELETE FROM ga_purchases WHERE expires_at<=unixepoch()").run();
    const { results } = await db.prepare(`SELECT p.reference,r.payload->'$.items' AS items,r.payload->'$.displayed' AS displayed,
        s.details->'$.items' AS amounts,s.details->>'$.shipping' AS shipping,s.details->>'$.total' AS total
        FROM ga_purchases p JOIN order_requests r ON p.reference=r.reference
        JOIN order_snapshots s ON s.woo_id=r.woo_id AND s.reference=r.reference
        WHERE p.retry_at<=unixepoch() AND p.measurement_id=? AND r.storefront='lavuon.cafe'
        AND r.accepted_at<unixepoch()-60 AND s.details->>'$.status'='completed'
        AND s.details->>'$.refunded'=0 LIMIT 10`).bind(env.GA4_MEASUREMENT_ID).all<Ready>();
    for (const row of results) {
        const selected: OrderInput["items"] = JSON.parse(row.items);
        const displayed: OrderInput["displayed"] = JSON.parse(row.displayed);
        const amounts: { quantity: number; amount: number }[] = JSON.parse(row.amounts);
        const items = selected.map(({ slug, quantity }, i) => {
            const product = products.find(p => p.slug === slug || p.sku === slug);
            if (!product || amounts[i]?.quantity !== quantity || !displayed[i]) return null;
            return { item_id: String(product.wooId), item_name: product.name, item_category: product.category,
                item_variant: displayed[i].size, quantity, price: amounts[i].amount / quantity };
        });
        if (items.includes(null) || items.length !== amounts.length) {
            await db.prepare("DELETE FROM ga_purchases WHERE reference=?").bind(row.reference).run();
            continue;
        }
        const link = await db.prepare(`UPDATE ga_purchases SET retry_at=unixepoch()+1800
            WHERE reference=? AND retry_at<=unixepoch() RETURNING client_id,transaction_id,checkout_type`)
            .bind(row.reference).first<{ client_id: string; transaction_id: string; checkout_type: string | null }>();
        if (!link) continue;
        const params = { transaction_id: link.transaction_id, currency: "VND", value: row.total - row.shipping,
            shipping: row.shipping, payment_type: "COD", checkout_type: link.checkout_type ?? undefined, items };
        const query = new URLSearchParams({ measurement_id: env.GA4_MEASUREMENT_ID, api_secret: env.GA4_API_SECRET });
        const response = await send("https://www.google-analytics.com/mp/collect?" + query, {
            method: "POST", redirect: "manual", signal: AbortSignal.timeout(4500),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ client_id: link.client_id, events: [{ name: "purchase", params }] }),
        }).catch(() => null);
        if (response?.ok) await db.prepare("DELETE FROM ga_purchases WHERE reference=?").bind(row.reference).run();
    }
}
