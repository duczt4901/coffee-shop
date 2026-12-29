import type { OrdersDatabase } from "./order-processing";
import type { OrderInput } from "../src/lib/orders";
import { normalizePhone, getPurchasableProduct } from "../src/lib/commerce";

// Issued only after acceptance (including a verified identical retry).
// A missing migration must not turn an already accepted checkout into an error.
export async function receiptCodes(db: OrdersDatabase, reference: string) {
    const fresh = Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2,"0")).join("").toUpperCase();
    try {
        const row = await db.prepare(`UPDATE order_requests SET lookup_code=COALESCE(lookup_code,?)
            WHERE reference=? RETURNING lookup_code,
            (SELECT number FROM order_numbers WHERE reference=?) AS number`)
            .bind(fresh, reference, reference).first<{ lookup_code: string; number: string }>();
        if (row) return { orderNumber: row.number, lookupCode: row.lookup_code.match(/.{4}/g)?.join("-") };
    } catch {
        console.error("order_lookup_code_unavailable");
        // A lookup-code write failure need not hide an already committed public number.
        try {
            const row = await db.prepare("SELECT number FROM order_numbers WHERE reference=?")
                .bind(reference).first<{ number: string }>();
            if (row) return { orderNumber: row.number };
        } catch { /* Older schema or unavailable D1. Keep the accepted response. */ }
    }
}

type Row = { payload: string | null; state: string; accepted_at: number; details: string | null; checked_at: number | null; number: string | null };

export async function findOrder(db: OrdersDatabase, input: unknown, host: string) {
    const body = input as { code?: unknown; phone?: unknown } | null;
    if (typeof body?.code !== "string" || typeof body.phone !== "string") return;
    const code = body.code.replace(/[-\s]/g, "").toUpperCase();
    const phone = normalizePhone(body.phone);
    if (!/^[A-F0-9]{24}$/.test(code) || !/^0[35789]\d{8}$/.test(phone)) return;
    // Never fall back to the original receipt after deletion, reassignment or a phone change.
    const row = await db.prepare(`SELECT r.payload,r.state,r.accepted_at,s.details,t.checked_at,n.number
        FROM order_requests r LEFT JOIN order_snapshots s ON s.woo_id=r.woo_id
        JOIN order_numbers n ON n.reference=r.reference
        JOIN order_sync t ON t.id=1
        WHERE r.lookup_code=? AND r.storefront=? AND json_extract(r.payload,'$.customer.phone')=?
        AND (s.woo_id IS NULL OR (s.reference=r.reference AND s.phone=? AND s.details IS NOT NULL))
        UNION ALL SELECT NULL,'completed',0,s.details,t.checked_at,n.number
        FROM order_snapshots s JOIN order_sync t ON t.id=1
        LEFT JOIN order_requests r ON r.woo_id=s.woo_id AND r.reference=s.reference
        LEFT JOIN order_numbers n ON n.reference=r.reference
        WHERE s.lookup_code=? AND s.phone=? AND s.details IS NOT NULL LIMIT 1`)
        .bind(code,host,phone,phone,code,phone).first<Row>();
    if (!row) return;
    if (row.details) {
        const details = JSON.parse(row.details);
        return { ...details, number: row.number ?? details.number, checkedAt: row.checked_at };
    }
    if (!row.payload) return;
    const order: OrderInput = JSON.parse(row.payload);
    const items = order.items.map((item,i) => ({
        name: (getPurchasableProduct(item)?.name ?? "Cà phê") + " · " + order.displayed[i].size,
        quantity: item.quantity, amount: item.quantity * order.displayed[i].price,
    }));
    return {
        number: row.number, status: row.state === "review" ? "review" : "received",
        updated: row.accepted_at, checkedAt: null, items, shipping: order.shippingFee,
        total: order.shippingFee === null ? null : items.reduce((sum,item) => sum + item.amount,order.shippingFee),
        refunded: 0,
    };
}
