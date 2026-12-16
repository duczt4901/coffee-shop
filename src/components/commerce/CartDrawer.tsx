"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { cartItemKey, formatPrice, getCheckoutHref } from "@/lib/commerce";
import { loadCheckoutConfig, type CheckoutConfig } from "@/lib/checkout-config";
import { CartItems } from "./CartItems";
import { useCart } from "./useCart";
import styles from "./CartDrawer.module.css";

export function CartDrawer() {
    const drawerRef = useRef<HTMLDialogElement>(null);
    const pressedOutside = useRef(false);
    const pathname = usePathname();
    const cart = useCart();
    const [opened, setOpened] = useState(false);
    const [config, setConfig] = useState<CheckoutConfig | null>(null);
    const [excluded, setExcluded] = useState<Set<string>>(() => new Set());
    const selected = cart.lines.filter(line => !excluded.has(cartItemKey(line)));
    const subtotal = selected.reduce((sum, line) => sum + line.lineTotal, 0);
    const checkoutHint = selected.length === 0
        ? "Chọn sản phẩm bạn muốn thanh toán."
        : config?.enabled && config.shippingFee !== 0 && config.freeShippingThreshold !== null && subtotal < config.freeShippingThreshold
          ? `Thêm ${formatPrice(config.freeShippingThreshold - subtotal)} để được miễn phí giao hàng.`
          : null;
    const allSelected = selected.length === cart.lines.length;
    const select = (key: string, checked: boolean) => setExcluded(current => {
        const next = new Set(current);
        if (checked) next.delete(key);
        else next.add(key);
        return next;
    });
    useEffect(() => {
        const drawer = drawerRef.current;
        return () => drawer?.close();
    }, [pathname]);
    const hasItems = cart.lines.length > 0;
    useEffect(() => {
        if (!opened || !hasItems) return;
        const controller = new AbortController();
        loadCheckoutConfig(controller.signal)
            .then(value => { if (!controller.signal.aborted) setConfig(value); })
            .catch(() => {});
        return () => controller.abort();
    }, [opened, hasItems]);
    const close = async () => {
        const drawer = drawerRef.current;
        if (!drawer?.open || drawer.dataset.closing) return;
        drawer.dataset.closing = "true";
        // Keep the native modal active until slide-out finishes, including Safari/Firefox.
        await Promise.allSettled(drawer.getAnimations().map(animation => animation.finished));
        if (!drawer.dataset.closing) return;
        drawer.close();
        delete drawer.dataset.closing;
    };
    const outside = (event: { clientX: number; clientY: number }, drawer: HTMLDialogElement) => {
        const bounds = drawer.getBoundingClientRect();
        return event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
    };
    return (
        <dialog ref={drawerRef} id="cart-drawer" className={styles.dialog} aria-labelledby="cart-drawer-title" closedby="any" data-lenis-prevent data-reveal-skip
            onCancel={event => { event.preventDefault(); void close(); }}
            onClose={event => { delete event.currentTarget.dataset.closing; }}
            onToggle={event => {
                setOpened(event.newState === "open");
                if (event.newState === "closed") setConfig(null);
            }}
            onPointerDown={event => { pressedOutside.current = outside(event, event.currentTarget); }}
            onPointerUp={event => {
                if (!("closedBy" in HTMLDialogElement.prototype) && pressedOutside.current && outside(event, event.currentTarget)) void close();
                pressedOutside.current = false;
            }}>
            <div className={styles.header}>
                <h2 id="cart-drawer-title">Giỏ hàng <span>({cart.count})</span></h2>
                <button type="button" autoFocus className={styles.close} aria-label="Đóng giỏ hàng" onClick={() => void close()}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 4 12 12m0-12L4 16" stroke="currentColor" strokeWidth="1.2" /></svg>
                </button>
            </div>
            <div className={styles.body}>
                {cart.ready && cart.lines.length > 0 && (
                    <label className={styles.selectAll}>
                        <input
                            type="checkbox"
                            checked={allSelected}
                            ref={input => { if (input) input.indeterminate = !allSelected && selected.length > 0; }}
                            onChange={event => setExcluded(new Set(event.currentTarget.checked ? [] : cart.lines.map(cartItemKey)))}
                        />
                        Chọn tất cả
                    </label>
                )}
                <CartItems excluded={excluded} onSelect={select} />
            </div>
            {cart.ready && cart.lines.length > 0 && (
                <div className={styles.summary}>
                    <p className={styles.subtotal}><span>Tạm tính</span><strong>{formatPrice(subtotal)}</strong></p>
                    {checkoutHint && <p className={styles.note}>{checkoutHint}</p>}
                    {selected.length > 0 ? (
                        <Button href={getCheckoutHref(selected)} fullWidth onClick={() => void close()}>Tiến hành thanh toán</Button>
                    ) : <Button fullWidth disabled>Tiến hành thanh toán</Button>}
                    <button type="button" className={styles.continue} onClick={() => void close()}>Tiếp tục mua sắm</button>
                </div>
            )}
        </dialog>
    );
}
