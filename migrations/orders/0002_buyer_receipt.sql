-- Opt-in codes are separate from the public order reference. Existing orders stay ineligible.
ALTER TABLE order_requests ADD COLUMN buyer_code TEXT;
CREATE UNIQUE INDEX orders_buyer_code ON order_requests(buyer_code) WHERE buyer_code IS NOT NULL;

-- Consuming the code and recording the delivery attempt must commit together.
CREATE TRIGGER claim_buyer_receipt AFTER UPDATE OF buyer_code ON order_requests
WHEN OLD.buyer_code IS NOT NULL AND NEW.buyer_code IS NULL
BEGIN
    INSERT INTO order_notifications(reference, recipient, state, due_at, attempts, reason)
    VALUES (NEW.reference, 'customer', 'sending', unixepoch() + 90, 1, 'buyer_bot_sending');
END;
