-- Preserve the immutable request, guard state and notification jobs.
ALTER TABLE order_requests ADD COLUMN lookup_code TEXT;
CREATE UNIQUE INDEX requests_lookup_code ON order_requests(lookup_code) WHERE lookup_code IS NOT NULL;
CREATE TABLE order_snapshots (
    woo_id INTEGER PRIMARY KEY,
    revision INTEGER NOT NULL,
    reference TEXT,
    lookup_code TEXT UNIQUE,
    phone TEXT,
    details TEXT
);
CREATE TABLE order_sync (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    cursor INTEGER NOT NULL DEFAULT 0,
    checked_at INTEGER,
    online INTEGER,
    lease TEXT,
    lease_until INTEGER NOT NULL DEFAULT 0,
    waiting_since INTEGER
);
INSERT INTO order_sync(id) VALUES (1);
