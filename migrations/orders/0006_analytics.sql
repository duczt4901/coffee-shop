-- Optional, expiring links to opted-in COD checkouts. Never part of the buyer payload.
CREATE TABLE ga_purchases (
    reference TEXT PRIMARY KEY REFERENCES order_requests(reference) ON DELETE CASCADE,
    consent_key TEXT NOT NULL,
    measurement_id TEXT NOT NULL,
    client_id TEXT NOT NULL,
    transaction_id TEXT NOT NULL UNIQUE,
    expires_at INTEGER NOT NULL,
    retry_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX ga_purchase_consent ON ga_purchases(consent_key);
CREATE TABLE ga_revocations (
    consent_key TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL
);
CREATE TRIGGER ga_revoke AFTER INSERT ON ga_revocations
BEGIN
    DELETE FROM ga_purchases WHERE consent_key = NEW.consent_key;
END;
