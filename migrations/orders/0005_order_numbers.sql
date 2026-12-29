-- Preserve UUIDs as the idempotency keys. Only a successful first insert allocates a number.
CREATE TABLE order_numbers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference TEXT NOT NULL UNIQUE,
    accepted_at INTEGER NOT NULL,
    number TEXT GENERATED ALWAYS AS (
        substr(strftime('%Y%m%d',accepted_at,'unixepoch','+7 hours'),3)
        || printf('%04d',id)
    ) STORED NOT NULL UNIQUE
);

INSERT INTO order_numbers(reference,accepted_at)
    SELECT reference,accepted_at FROM order_requests ORDER BY accepted_at,rowid;

CREATE TRIGGER assign_order_number AFTER INSERT ON order_requests
BEGIN
    INSERT INTO order_numbers(reference,accepted_at) VALUES(NEW.reference,NEW.accepted_at);
END;

-- Old Woo orders already linked to a D1 request can be labelled without another order POST.
CREATE TABLE pending_order_numbers (
    woo_id INTEGER PRIMARY KEY,
    reference TEXT NOT NULL UNIQUE REFERENCES order_numbers(reference),
    retry_at INTEGER NOT NULL DEFAULT 0
);
INSERT INTO pending_order_numbers(woo_id,reference)
    SELECT woo_id,reference FROM order_requests WHERE woo_id IS NOT NULL;

-- Also repair orders written by an older consumer while the new Worker rolls out.
CREATE TRIGGER reconcile_order_number AFTER UPDATE OF woo_id ON order_requests
WHEN NEW.woo_id IS NOT NULL AND OLD.woo_id IS NULL
BEGIN
    INSERT INTO pending_order_numbers(woo_id,reference) VALUES(NEW.woo_id,NEW.reference);
END;
