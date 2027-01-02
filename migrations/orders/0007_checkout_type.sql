-- Older consent records do not identify the checkout flow.
ALTER TABLE ga_purchases ADD COLUMN checkout_type TEXT
    CHECK (checkout_type IN ('cart', 'buy_now'));
