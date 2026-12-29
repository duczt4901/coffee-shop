-- Existing notify=1 writers still select both recipients. Leave historical jobs untouched.
ALTER TABLE order_requests ADD COLUMN notify_only TEXT
    CHECK (notify_only IS NULL OR (notify = 1 AND notify_only IN ('owner', 'customer')));

DROP TRIGGER create_notifications;
CREATE TRIGGER create_notifications AFTER INSERT ON order_requests WHEN NEW.notify = 1
BEGIN
    INSERT INTO order_notifications(reference, recipient, due_at)
        SELECT NEW.reference, 'owner', NEW.accepted_at
        WHERE NEW.notify_only IS NULL OR NEW.notify_only = 'owner';
    INSERT INTO order_notifications(reference, recipient, due_at)
        SELECT NEW.reference, 'customer', NEW.accepted_at
        WHERE NEW.notify_only IS NULL OR NEW.notify_only = 'customer';
END;
