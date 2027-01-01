import { z } from "zod";
import type { OrderEnv, OrdersDatabase } from "./order-processing";
import { wooCommerceOrderConfig } from "./woocommerce-order";

const integer = z.number().int().nonnegative();
const key = z.object({ id: integer.positive(), revision: integer.positive() });
const snapshot = key.extend({
    reference: z.string(), phone: z.string().regex(/^0[35789]\d{8}$/),
    details: z.object({
        number: z.string(), status: z.string(), updated: integer,
        items: z.array(z.object({ name: z.string(), quantity: integer, amount: z.number().int() })),
        shipping: z.number().int(), total: z.number().int(), refunded: integer,
    }),
});
const responseSchema = z.object({
    version: z.literal(1), revision: integer,
    changes: z.array(z.union([key.extend({ deleted: z.literal(true) }), snapshot])).max(20),
});

type Lease = { cursor: number; online: number | null; waiting_since: number | null };

type NumberUpdate = { woo_id: number; reference: string; number: string };

async function reconcileNumbers(db: OrdersDatabase, config: NonNullable<ReturnType<typeof wooCommerceOrderConfig>>, send: typeof fetch) {
    const { results } = await db.prepare(`SELECT p.woo_id,p.reference,n.number FROM pending_order_numbers p
        JOIN order_numbers n ON n.reference=p.reference WHERE p.retry_at<=unixepoch()
        ORDER BY p.retry_at,p.woo_id LIMIT 10`).all<NumberUpdate>();
    if (!results.length) return;
    const reply = await send(config.base + "/lavuon-order-numbers", {
        method: "POST", redirect: "manual", signal: AbortSignal.timeout(12000),
        headers: { Authorization: config.authorization, "Content-Type": "application/json" },
        body: JSON.stringify({ orders: results }),
    });
    if (!reply.ok) throw new Error("numbers_unavailable");
    const { saved } = z.object({ saved: z.array(integer.positive()).max(10) }).parse(await reply.json());
    const ids = results.map(row => row.woo_id);
    if (saved.some(id => !ids.includes(id))) throw new Error("unexpected_order");
    await db.prepare("DELETE FROM pending_order_numbers WHERE woo_id IN (SELECT value FROM json_each(?))")
        .bind(JSON.stringify(saved)).run();
    if (saved.length < ids.length) {
        await db.prepare(`UPDATE pending_order_numbers SET retry_at=unixepoch()+3600
            WHERE woo_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).run();
        console.warn("woo_order_number_review");
    }
}

// One authenticated GET is both the probe and, when idle, the first page.
// Never treat a successfully published Queue message as a Woo receipt.
export async function pollOrders(env: OrderEnv, send: typeof fetch = fetch, afterWrite = false) {
    const db = env.ORDERS_DB;
    const host = env.WOO_ORDER_ENDPOINT?.startsWith("https://localhost:") ? "localhost" : "lavuon.cafe";
    const config = wooCommerceOrderConfig(env, host);
    if (!db || !config) return;
    const token = crypto.randomUUID();
    // Only the last successful consumer may resume a read deferred by the cron.
    const resume = afterWrite ? `AND waiting_since IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM order_requests WHERE state IN ('pending','processing')
        AND (state='processing' OR ready_at<=unixepoch()))` : "";
    const state = await db.prepare(`UPDATE order_sync SET lease=?, lease_until=unixepoch()+50
        WHERE id=1 AND lease_until<=unixepoch() ${resume} RETURNING cursor,online,waiting_since`).bind(token).first<Lease>();
    if (!state) return;
    let stage = "queue";
    let status: number | undefined;
    try {
        const busy = await db.prepare(`SELECT 1 FROM order_requests
            WHERE state IN ('pending','processing') AND (state='processing' OR ready_at<=unixepoch()
            OR (?=0 AND reason IN ('woo_unreachable','guard_unavailable','woo_uncertain'))) LIMIT 1`)
            .bind(state.online).first();
        // Orders in review or waiting for a later retry do not block other updates.
        const wait = !!busy;
        const url = config.base + "/lavuon-sync" + (wait ? "" : "?after=" + state.cursor);
        stage = "fetch";
        const reply = await send(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(12000),
            headers: { Authorization: config.authorization, "Cache-Control": "no-store" } }).catch(() => null);
        // A failing lookup endpoint must not keep postponing every order write.
        // The order consumer owns the retry delay for failed writes.
        status = reply?.status;
        if (reply?.status !== 200) throw new Error("sync_unavailable");
        stage = "response";
        const data = responseSchema.parse(await reply.json());
        let cursor = state.cursor;
        if (data.revision < cursor || (wait && data.changes.length)) throw new Error("unexpected_revision");
        for (const row of data.changes) {
            if (row.revision <= cursor || row.revision > data.revision) throw new Error("invalid_revision");
            cursor = row.revision;
        }
        stage = "persist";
        if (data.changes.length) {
            // One atomic statement per page. Replay is safe even if the cursor write fails.
            await db.prepare(`INSERT INTO order_snapshots (woo_id,revision,reference,lookup_code,phone,details)
                SELECT value->>'$.id',value->>'$.revision',value->>'$.reference',NULL,
                    value->>'$.phone',value->>'$.details' FROM json_each(?)
                WHERE EXISTS (SELECT 1 FROM order_sync WHERE id=1 AND lease=?)
                ON CONFLICT(woo_id) DO UPDATE SET revision=excluded.revision,reference=excluded.reference,
                    lookup_code=excluded.lookup_code,phone=excluded.phone,details=excluded.details
                WHERE excluded.revision>order_snapshots.revision`).bind(JSON.stringify(data.changes), token).run();
            // Current Woo creates already carry the number. Avoid a second HTTP call for them.
            await db.prepare(`DELETE FROM pending_order_numbers WHERE woo_id IN (SELECT value FROM json_each(?))
                AND EXISTS (SELECT 1 FROM order_snapshots s JOIN order_numbers n ON n.reference=s.reference
                    WHERE s.woo_id=pending_order_numbers.woo_id AND s.reference=pending_order_numbers.reference
                    AND json_extract(s.details,'$.number')=n.number)`)
                .bind(JSON.stringify(data.changes.map(row => row.id))).run();
        }
        if (state.online === 0) {
            // Wake requests held back during an outage, without stealing a live lease.
            await db.prepare(`UPDATE woo_gate SET resume_at=0 WHERE id=1`).run();
            await db.prepare(`UPDATE order_requests SET ready_at=0,dispatch_at=0
                WHERE state='pending' AND reason IN ('woo_unreachable','guard_unavailable','woo_uncertain')`).run();
        }
        if (!wait) await reconcileNumbers(db, config, send).catch(() => console.warn("woo_number_sync_deferred"));
        await db.prepare(`UPDATE order_sync SET cursor=?,checked_at=CASE WHEN ? THEN unixepoch() ELSE checked_at END,
            online=1,lease=NULL,lease_until=0,
            waiting_since=CASE WHEN ? THEN COALESCE(waiting_since,unixepoch()) ELSE NULL END
            WHERE id=1 AND lease=?`).bind(cursor, Number(!wait && cursor === data.revision), Number(!!wait), token).run();
    } catch {
        await db.prepare(`UPDATE order_sync SET online=0,lease=NULL,lease_until=0 WHERE id=1 AND lease=?`).bind(token).run();
        console.warn({ event: "order_sync_unavailable", stage, status });
    }
}
