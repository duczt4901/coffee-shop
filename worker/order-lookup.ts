import type { OrdersDatabase } from "./order-processing";
import type { OrderInput } from "../src/lib/orders";
import { normalizePhone, getPurchasableProduct } from "../src/lib/commerce";

// Issued only after acceptance (including a verified identical retry).
// A missing migration must not turn an already accepted checkout into an error.
export async function receiptNumber(db: OrdersDatabase, reference: string) {
    try {
        const row = await db.prepare("SELECT number FROM order_numbers WHERE reference=?")
            .bind(reference).first<{ number: string }>();
        return row?.number;
    } catch {
        console.error("order_number_unavailable");
    }
}

type Row = { payload: string | null; state: string; accepted_at: number; details: string | null; checked_at: number | null; number: string | null };

export async function findOrder(db: OrdersDatabase, input: unknown, host: string) {
    const body = input as { code?: unknown; phone?: unknown } | null;
    if (typeof body?.code !== "string" || typeof body.phone !== "string") return;
    const code = body.code.replace(/[-\s]/g, "");
    const phone = normalizePhone(body.phone);
    if (!/^\d{1,25}$/.test(code) || !/^0[35789]\d{8}$/.test(phone)) return;
    // Never fall back to the original receipt after deletion, reassignment or a phone change.
    const row = await db.prepare(`SELECT r.payload,r.state,r.accepted_at,s.details,t.checked_at,n.number
        FROM order_requests r LEFT JOIN order_snapshots s ON s.woo_id=r.woo_id
        JOIN order_numbers n ON n.reference=r.reference
        JOIN order_sync t ON t.id=1
        WHERE n.number=? AND r.storefront=?
        AND ((s.woo_id IS NULL AND json_extract(r.payload,'$.customer.phone')=?)
            OR (s.reference=r.reference AND s.phone=? AND s.details IS NOT NULL))
        UNION ALL SELECT NULL,'completed',0,s.details,t.checked_at,?
        FROM order_snapshots s JOIN order_sync t ON t.id=1
        WHERE ?='lavuon.cafe' AND s.woo_id=? AND s.reference='' AND s.phone=?
        AND json_extract(s.details,'$.number')=?
        AND NOT EXISTS (SELECT 1 FROM order_requests WHERE woo_id=s.woo_id)
        AND NOT EXISTS (SELECT 1 FROM order_numbers WHERE number=?) LIMIT 1`)
        .bind(code,host,phone,phone,code,host,code,phone,code,code).first<Row>();
    if (!row) return;
    if (row.details) {
        const { status, updated, items, shipping, total, refunded } = JSON.parse(row.details);
        return {
            number: row.number, status, updated, checkedAt: row.checked_at, shipping, total, refunded,
            items: items.map(({ name, quantity, amount }: { name: string; quantity: number; amount: number }) => ({ name, quantity, amount })),
        };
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
