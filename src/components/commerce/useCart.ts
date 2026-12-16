"use client";

import { useMemo, useSyncExternalStore } from "react";
import { cartItemKey, getCartLines, MAX_QUANTITY, readCart, type CartItem } from "@/lib/commerce";
import { repairCart } from "@/lib/checkout-attempt";

const KEY = "coffee-shop-cart-v1";
const listeners = new Set<() => void>();
let memory = "[]";
let storageUnavailable = false;
let revision = 0;
let initialized = typeof window === "undefined";
let initializing = false;
function snapshot() {
    if (storageUnavailable) return memory;
    try {
        return localStorage.getItem(KEY) ?? "[]";
    } catch {
        storageUnavailable = true;
        return memory;
    }
}
function subscribe(listener: () => void) {
    listeners.add(listener);
    if (!initialized && !initializing) {
        initializing = true;
        void repairCart(({ before, after }) => {
            if (snapshot() === before) write(readCart(after));
            return !storageUnavailable;
        }).catch(() => {
            // The order path independently requires a readable journal before submitting.
        }).finally(() => {
            initialized = true;
            listeners.forEach(notify => notify());
        });
    }
    if (listeners.size === 1) window.addEventListener("storage", sync);
    return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener("storage", sync);
    };
}
function sync(event: StorageEvent) {
    if (event.key === KEY || event.key === null) {
        revision++;
        listeners.forEach(notify => notify());
    }
}
function write(items: CartItem[]) {
    revision++;
    memory = JSON.stringify(items);
    try {
        localStorage.setItem(KEY, memory);
        storageUnavailable = false;
    } catch {
        storageUnavailable = true;
    }
    listeners.forEach((listener) => listener());
}

export function useCart() {
    const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
    const ready = useSyncExternalStore(
        subscribe,
        () => initialized,
        () => false,
    );
    const items = useMemo(() => readCart(raw), [raw]);
    const lines = useMemo(() => getCartLines(items), [items]);
    const renderedRevision = useSyncExternalStore(subscribe, () => revision, () => 0);
    return {
        isCurrent: () => raw === snapshot() && renderedRevision === revision,
        ready,
        items,
        lines,
        count: items.reduce((sum, item) => sum + item.quantity, 0),
        subtotal: lines.reduce((sum, line) => sum + line.lineTotal, 0),
        add(slug: string, quantity = 1, { exact = false, variationId }: { exact?: boolean; variationId?: number } = {}) {
            const selection = { slug, variationId };
            const key = cartItemKey(selection);
            const before = readCart(snapshot());
            const next = readCart(JSON.stringify([...before, { ...selection, quantity }]));
            const previousQuantity = before.find((item) => cartItemKey(item) === key)?.quantity ?? 0;
            const nextQuantity = next.find((item) => cartItemKey(item) === key)?.quantity ?? 0;
            const added = nextQuantity - previousQuantity;
            if (exact && added !== quantity) return { added: 0, count: before.reduce((sum, item) => sum + item.quantity, 0), persisted: !storageUnavailable };
            write(next);
            return { added, count: next.reduce((sum, item) => sum + item.quantity, 0), persisted: !storageUnavailable };
        },
        update(slug: string, quantity: number, variationId?: number) {
            if (!Number.isInteger(quantity)) return;
            const key = cartItemKey({ slug, variationId });
            write(
                readCart(snapshot()).flatMap((item) =>
                    cartItemKey(item) !== key ? [item] : quantity > 0 ? [{ ...item, quantity: Math.min(MAX_QUANTITY, quantity) }] : [],
                ),
            );
        },
        remove(slug: string, variationId?: number) {
            const key = cartItemKey({ slug, variationId });
            write(readCart(snapshot()).filter((item) => cartItemKey(item) !== key));
        },
        removeOrdered(ordered: CartItem[]) {
            const before = snapshot();
            const quantities = new Map(ordered.map(item => [cartItemKey(item), item.quantity]));
            write(readCart(before).flatMap(item => {
                const remaining = item.quantity - (quantities.get(cartItemKey(item)) ?? 0);
                return remaining > 0 ? [{ ...item, quantity: remaining }] : [];
            }));
            return storageUnavailable ? { before, after: memory } : undefined;
        },
    };
}
