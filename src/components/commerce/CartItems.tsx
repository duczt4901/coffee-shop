"use client";

import Link from "next/link";
import { productHref } from "@/lib/product-url";
import { useLayoutEffect, useRef, useState } from "react";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { cartItemKey, formatPrice } from "@/lib/commerce";
import { Quantity } from "./Quantity";
import { useCart } from "./useCart";
import { commerceEvent } from "@/lib/analytics";
import styles from "./Commerce.module.css";

// Keep only a visual copy while the cart, totals and keyboard focus update immediately.
function animateRemoval(row?: HTMLElement | null) {
    if (!row?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const height = row.getBoundingClientRect().height;
    const list = row.parentElement;
    const last = list?.querySelectorAll("[data-cart-item]").length === 1;
    const spacer = document.createElement(last ? "div" : "li");
    spacer.inert = true;
    spacer.setAttribute("aria-hidden", "true");
    spacer.setAttribute("data-reveal-skip", "");
    spacer.style.overflow = "hidden";
    const copy = document.createElement("div");
    copy.className = row.className;
    copy.setAttribute("data-cart-exit", "");
    copy.append(...Array.from(row.children, child => child.cloneNode(true)));
    copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
    copy.querySelectorAll("input").forEach(input => { input.disabled = true; });
    spacer.append(copy);
    if (last) list.before(spacer);
    else row.before(spacer);
    const exit = spacer.animate([
        { height: `${height}px`, opacity: 1 },
        { height: `${height}px`, opacity: 0, transform: "translateX(12px)", offset: 0.4 },
        { height: "0px", opacity: 0 },
    ], { duration: 360, easing: "ease-in-out", fill: "forwards" });
    exit.onfinish = exit.oncancel = () => spacer.remove();
}

export function CartItems({ disabled = false, excluded, onSelect }: {
    disabled?: boolean;
    excluded?: ReadonlySet<string>;
    onSelect?: (key: string, selected: boolean) => void;
}) {
    const cart = useCart();
    const root = useRef<HTMLDivElement>(null);
    const focusAfterRemove = useRef<string | null>(null);
    const [status, setStatus] = useState("");
    const notify = useToast();
    const announce = (message: string) => {
        // The modal cart owns its live region while the page is inert.
        if (root.current?.closest("dialog")) setStatus(message);
        else notify({ tone: "success", message });
    };
    useLayoutEffect(() => {
        const slug = focusAfterRemove.current;
        if (slug === null) return;
        focusAfterRemove.current = null;
        const target = slug ? root.current?.querySelector<HTMLElement>(`[data-cart-item="${slug}"] button:not(:disabled)`) : root.current?.querySelector<HTMLElement>("a");
        target?.focus();
    }, [cart.lines]);
    return (
        <div ref={root} data-cart-items>
            <p role="status" aria-atomic="true" className="sr-only">{status}</p>
            {!cart.ready ? <p role="status">Đang tải giỏ hàng…</p> : !cart.lines.length ? (
                <div className={styles.empty}>
                    <p>Giỏ hàng của bạn đang trống. Chọn một hương vị cà phê cho ngày mới.</p>
                    <Button href="/san-pham/">Xem sản phẩm</Button>
                </div>
            ) : (
                <ul className={styles.items}>
                    {cart.lines.map((line, index) => {
                        const { product, variationId, quantity, lineTotal } = line;
                        const key = cartItemKey(line);
                        const itemName = variationId === undefined ? product.name : `${product.name} · ${product.sizeLabel}`;
                        return <li key={key} data-cart-item={key} data-reveal-wrap className={styles.item}>
                            {onSelect && (
                                <label className={styles.itemSelection}>
                                    <input
                                        type="checkbox"
                                        aria-label={`Chọn ${product.name} · ${product.sizeLabel}`}
                                        checked={!excluded?.has(key)}
                                        disabled={disabled}
                                        onChange={event => onSelect(key, event.currentTarget.checked)}
                                    />
                                </label>
                            )}
                            <Link href={productHref(product, variationId)} className={styles.itemImage} tabIndex={-1} aria-hidden="true">
                                <Image src={product.image} alt="" width={120} height={140} style={{ objectFit: "contain" }} />
                            </Link>
                            <div className={styles.itemDetails}>
                                <Link href={productHref(product, variationId)} className={styles.itemTitle}>{product.name}</Link>
                                <p className={styles.muted}>{product.sizeLabel} · {formatPrice(product.priceVnd)} / gói</p>
                                <fieldset data-reveal-wrap disabled={disabled} className={styles.itemActions}>
                                    <legend className="sr-only">Điều chỉnh {itemName}</legend>
                                    <Quantity label={`Số lượng ${itemName}`} value={quantity} onChange={next => {
                                        cart.update(product.slug, next, variationId);
                                        if (next !== quantity) commerceEvent(next > quantity ? "add_to_cart" : "remove_from_cart",
                                            [{ product, quantity: Math.abs(next - quantity) }], { placement: "cart" });
                                        if (next !== quantity) announce(`${itemName} · ${next} gói`);
                                    }} />
                                    <button type="button" className={styles.remove} aria-label={`Xóa ${itemName}`} onClick={event => {
                                        animateRemoval(event?.currentTarget.closest<HTMLElement>("[data-cart-item]"));
                                        const next = cart.lines[index + 1] ?? cart.lines[index - 1];
                                        focusAfterRemove.current = next ? cartItemKey(next) : "";
                                        cart.remove(product.slug, variationId);
                                        commerceEvent("remove_from_cart", [line]);
                                        announce(`Đã xóa ${itemName} khỏi giỏ.`);
                                    }}>Xóa</button>
                                </fieldset>
                            </div>
                            <span key={quantity} className={styles.itemPrice}>{formatPrice(lineTotal)}</span>
                        </li>;
                    })}
                </ul>
            )}
        </div>
    );
}
