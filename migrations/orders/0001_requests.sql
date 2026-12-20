-- Times are UTC Unix seconds. One commit records both independent tasks.
CREATE TABLE order_requests (
    reference TEXT PRIMARY KEY NOT NULL,
    payload TEXT NOT NULL,
    storefront TEXT NOT NULL,
    accepted_at INTEGER NOT NULL,
    state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','processing','completed','review')),
    attempts INTEGER NOT NULL DEFAULT 0,
    ready_at INTEGER NOT NULL DEFAULT 0,
    dispatch_at INTEGER NOT NULL,
    lease TEXT,
    woo_id INTEGER UNIQUE,
    reason TEXT,
    notify INTEGER NOT NULL CHECK (notify IN (0,1)),
    CHECK ((state = 'processing') = (lease IS NOT NULL)),
    CHECK ((state = 'completed') = (woo_id IS NOT NULL))
);
CREATE INDEX orders_due ON order_requests(dispatch_at) WHERE state IN ('pending','processing');
CREATE TABLE order_notifications (
    reference TEXT NOT NULL REFERENCES order_requests(reference),
    recipient TEXT NOT NULL CHECK (recipient IN ('owner','customer')),
    state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','sending','sent','review')),
    due_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    reason TEXT,
    message_id TEXT,
    PRIMARY KEY (reference, recipient)
);
CREATE INDEX notifications_due ON order_notifications(due_at) WHERE state IN ('pending','sending');
CREATE TRIGGER create_notifications AFTER INSERT ON order_requests WHEN NEW.notify = 1
BEGIN
    INSERT INTO order_notifications(reference, recipient, due_at) VALUES
        (NEW.reference, 'owner', NEW.accepted_at), (NEW.reference, 'customer', NEW.accepted_at);
END;
CREATE TABLE woo_gate (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    resume_at INTEGER NOT NULL
);
INSERT INTO woo_gate VALUES (1, 0);
