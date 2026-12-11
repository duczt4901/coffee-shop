"use client";

import { useLayoutEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { useTransitionRouter } from "next-transition-router";
import type { Product } from "@/data/products";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { cartItemKey, formatPrice, getCheckoutHref, getInitialProductOption, getProductOptions, MAX_QUANTITY } from "@/lib/commerce";
import { openCartDrawer } from "./cart-drawer";
import { Quantity } from "./Quantity";
import { useCart } from "./useCart";
import styles from "./Commerce.module.css";

export const PURCHASE_DIALOG_ID = "purchase-dialog";
export type PurchaseMode = "cart" | "checkout";

export function PurchaseDialog({ product, disabled, initialVariationId, children }: {
    product: Product;
    disabled: boolean;
    initialVariationId?: number;
    children: (open: (mode: PurchaseMode) => void) => ReactNode;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const initialOption = getInitialProductOption(product, initialVariationId);
    const [mode, setMode] = useState<PurchaseMode | null>(null);
    const [variationId, setVariationId] = useState(initialOption.id);
    const [quantity, setQuantity] = useState(1);
    const [error, setError] = useState("");
    const router = useTransitionRouter();
    const notify = useToast();
    const cart = useCart();
    const sizes = getProductOptions(product);
    const selected = sizes.find(size => size.id === variationId) ?? initialOption;
    const selection = { slug: product.slug, variationId: selected.id };
    const key = cartItemKey(selection);
    const inCart = cart.items.find(item => cartItemKey(item) === key)?.quantity ?? 0;
    const remaining = MAX_QUANTITY - inCart;
    const unavailable = !product.available || !selected.available;
    const limitMessage = remaining === 0
        ? `Khối lượng này đã có ${MAX_QUANTITY} gói trong giỏ.`
        : quantity > remaining ? `Bạn có thể thêm tối đa ${remaining} gói của khối lượng này.` : "";
    const title = mode === "checkout" ? "Mua ngay" : "Thêm vào giỏ hàng";

    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (mode && dialog && !dialog.open) dialog.showModal();
    }, [mode]);

    const open = (nextMode: PurchaseMode) => {
        if (mode || disabled) return;
        setMode(nextMode);
        setVariationId(initialOption.id);
        setQuantity(1);
        setError("");
    };

    const submit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        const dialog = dialogRef.current;
        if (!dialog?.open || disabled || unavailable || limitMessage) return;

        let result: ReturnType<typeof cart.add>;
        try {
            result = cart.add(product.slug, quantity, { exact: true, variationId: selected.id });
        } catch {
            setError("Chưa thêm được vào giỏ. Vui lòng thử lại.");
            return;
        }
        if (result.added !== quantity) {
            setError("Giỏ hàng vừa thay đổi. Vui lòng kiểm tra lại số lượng.");
            return;
        }

        dialog.close();
        if (mode === "checkout") {
            router.push(getCheckoutHref([{ ...selection, quantity: result.added }]));
            return;
        }

        notify({
            tone: result.persisted ? "success" : "warning",
            message: result.persisted ? `Đã thêm ${result.added} gói vào giỏ.` : `Đã thêm ${result.added} gói. Giỏ chỉ được lưu trong phiên này.`,
            action: { label: "Xem giỏ hàng", run: openCartDrawer },
        });
    };

    return (
        <>
            {children(open)}
            <dialog ref={dialogRef} id={PURCHASE_DIALOG_ID} className={styles.buyNowDialog} aria-labelledby="purchase-dialog-title" data-lenis-prevent data-reveal-skip onClose={() => setMode(null)}>
                <header className={styles.buyNowHeading}>
                    <h2 id="purchase-dialog-title">{title}</h2>
                    <form method="dialog">
                        <button type="submit" autoFocus className={styles.buyNowClose} aria-label="Đóng hộp thoại mua hàng">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 4 12 12m0-12L4 16" stroke="currentColor" strokeWidth="1.2" /></svg>
                        </button>
                    </form>
                </header>
                <form aria-labelledby="purchase-dialog-title" className={styles.buyNowBody} onSubmit={submit}>
                    <p className="font-medium">{product.name}</p>
                    <fieldset className={styles.buyNowSizes}>
                        <legend className="mb-2 text-sm">Khối lượng</legend>
                        {sizes.map(size => (
                            <label key={size.id ?? product.slug} className={styles.buyNowSize}>
                                <input
                                    type="radio"
                                    name="size"
                                    value={size.id ?? product.slug}
                                    checked={size.id === selected.id}
                                    disabled={!product.available || !size.available}
                                    onChange={() => {
                                        setVariationId(size.id);
                                        setQuantity(1);
                                        setError("");
                                    }}
                                />
                                <span>{size.sizeLabel}</span>
                                <span>{product.available && size.available ? formatPrice(size.priceVnd) : "Tạm hết hàng"}</span>
                            </label>
                        ))}
                    </fieldset>
                    <div className={styles.buyNowQuantity}>
                        <span aria-hidden="true">Số lượng</span>
                        <Quantity value={quantity} max={Math.max(remaining, 1)} disabled={unavailable || remaining === 0} onChange={value => {
                            setQuantity(value);
                            setError("");
                        }} />
                    </div>
                    <p className={styles.buyNowTotal}><span>Tạm tính</span><strong>{formatPrice(selected.priceVnd * quantity)}</strong></p>
                    {(error || limitMessage || unavailable) && <p role="alert" className={styles.error}>{error || limitMessage || "Khối lượng này tạm hết hàng."}</p>}
                    <Button type="submit" fullWidth disabled={disabled || unavailable || Boolean(limitMessage)}>
                        {mode === "checkout" ? "Tiến hành thanh toán" : title}
                    </Button>
                </form>
            </dialog>
        </>
    );
}
