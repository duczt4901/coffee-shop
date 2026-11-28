"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { useTransitionRouter } from "next-transition-router";
import { Button } from "@/components/ui/Button";
import { products, type Product } from "@/data/products";
import { formatPrice, getCheckoutHref, MAX_QUANTITY } from "@/lib/commerce";
import { Quantity } from "./Quantity";
import { useCart } from "./useCart";
import styles from "./Commerce.module.css";

export function BuyNow({ product, disabled }: { product: Product; disabled: boolean }) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [slug, setSlug] = useState(product.slug);
    const [quantity, setQuantity] = useState(1);
    const [error, setError] = useState("");
    const router = useTransitionRouter();
    const cart = useCart();
    const sizes = products.filter(size => size.category === product.category);
    const selected = sizes.find(size => size.slug === slug) ?? product;
    const remaining = MAX_QUANTITY - (cart.items.find(item => item.slug === selected.slug)?.quantity ?? 0);

    const open = () => {
        setSlug(product.slug);
        setQuantity(1);
        setError("");
        dialogRef.current?.showModal();
    };
    const checkout = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        const dialog = dialogRef.current;
        if (!dialog?.open || disabled || !selected.available || quantity > remaining) return;

        const result = cart.add(selected.slug, quantity, { exact: true });
        if (!result.added) {
            setError("Giỏ hàng vừa thay đổi. Vui lòng kiểm tra lại số lượng.");
            return;
        }
        dialog.close();
        router.push(getCheckoutHref([{ slug: selected.slug, quantity: result.added }]));
    };

    return (
        <>
            <Button className={styles.buyNowButton} onClick={open} disabled={disabled} aria-haspopup="dialog" aria-controls="buy-now">
                Mua ngay
            </Button>
            <dialog ref={dialogRef} id="buy-now" className={styles.buyNowDialog} aria-labelledby="buy-now-title" data-lenis-prevent data-reveal-skip>
                <header className={styles.buyNowHeading}>
                    <h1 id="buy-now-title">Mua ngay</h1>
                    <form method="dialog">
                        <button type="submit" className={styles.buyNowClose}>Đóng</button>
                    </form>
                </header>
                <form aria-labelledby="buy-now-title" className={styles.buyNowBody} onSubmit={checkout}>
                    <p className="font-medium">{selected.name}</p>
                    <fieldset className={styles.buyNowSizes}>
                        <legend className="mb-2 text-sm">Khối lượng</legend>
                        {sizes.map(size => (
                            <label key={size.slug} className={styles.buyNowSize}>
                                <input
                                    type="radio"
                                    name="size"
                                    value={size.slug}
                                    autoFocus={size.slug === product.slug}
                                    checked={size.slug === selected.slug}
                                    disabled={!size.available}
                                    onChange={() => {
                                        setSlug(size.slug);
                                        setQuantity(1);
                                        setError("");
                                    }}
                                />
                                <span>{size.sizeLabel}</span>
                                <span>{size.available ? formatPrice(size.priceVnd) : "Tạm hết hàng"}</span>
                            </label>
                        ))}
                    </fieldset>
                    <fieldset disabled={remaining === 0} className={styles.buyNowQuantity}>
                        <legend className="mb-2 text-sm">Số lượng</legend>
                        <Quantity value={quantity} max={Math.max(1, remaining)} onChange={next => {
                            setQuantity(next);
                            setError("");
                        }} />
                    </fieldset>
                    {(error || quantity > remaining) && <p role="alert" className={styles.error}>{error || (remaining ? `Có thể thêm tối đa ${remaining} gói.` : "Khối lượng này đã đạt giới hạn trong giỏ hàng.")}</p>}
                    <p className={styles.buyNowTotal}><span>Tạm tính</span><strong>{formatPrice(selected.priceVnd * quantity)}</strong></p>
                    <Button type="submit" fullWidth disabled={disabled || !selected.available || quantity > remaining}>Tiến hành thanh toán</Button>
                </form>
            </dialog>
        </>
    );
}
