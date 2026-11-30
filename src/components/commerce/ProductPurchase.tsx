"use client";

import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Product } from "@/data/products";
import { CHECKOUT_ENABLED, formatPrice, MAX_QUANTITY } from "@/lib/commerce";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { Button } from "@/components/ui/Button";
import { LinkMarker } from "@/components/ui/LinkMarker";
import { BuyNow } from "./BuyNow";
import { useCart } from "./useCart";
import { openCartDrawer } from "./cart-drawer";
import styles from "./Commerce.module.css";

export function ProductPurchase({ product, details }: { product: Product; details: ReactNode }) {
    const [feedback, setFeedback] = useState<{ added: number; total?: number; message?: string } | null>(null);
    const barRef = useRef<HTMLDivElement>(null);
    const cart = useCart();
    const purchaseDisabled = !cart.ready || !product.available;

    useLayoutEffect(() => {
        const bar = barRef.current;
        if (!bar || typeof ResizeObserver === "undefined") return;
        const root = document.documentElement;
        const heightProperty = "--product-purchase-bar-height";
        const measure = () => root.style.setProperty(heightProperty, `${bar.getBoundingClientRect().height}px`);
        const observer = new ResizeObserver(measure);
        observer.observe(bar);
        measure();
        return () => {
            observer.disconnect();
            root.style.removeProperty(heightProperty);
        };
    }, []);

    const add = () => {
        if (purchaseDisabled) return;
        try {
            const result = cart.add(product.slug);
            setFeedback(result.added > 0
                ? { added: result.added, total: result.count }
                : { added: 0, message: `Tối đa ${MAX_QUANTITY} gói cho mỗi sản phẩm.` });
        } catch {
            setFeedback({ added: 0, message: "Chưa thêm được. Vui lòng thử lại." });
        }
    };
    return (
        <>
            <section data-header-hero className="relative px-page pb-10 pt-8" style={{ backgroundColor: product.accent }}>
                <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.9fr)_minmax(0,1fr)]">
                    <div className="z-10 flex h-full min-w-0 flex-col justify-between py-4 md:py-10">
                        <EditorialReveal>
                            <div>
                                <span data-reveal="block" className="inline-block bg-background px-1.5 py-0.5 text-xs uppercase">
                                    {product.category}
                                </span>
                                <h1 data-reveal="words" className="mt-4 max-w-xl font-cormorant text-[clamp(3.5rem,7vw,7rem)] font-semibold leading-[0.95] tracking-[-0.055em]">
                                    {product.name}
                                </h1>
                            </div>
                        </EditorialReveal>
                        <div className="mt-8 max-w-sm">
                            <EditorialReveal>
                                <p data-reveal="lines" className="text-base leading-snug md:text-lg">
                                    {product.tagline}
                                </p>
                            </EditorialReveal>
                            <p className="mt-4 text-base font-medium">{formatPrice(product.priceVnd)} · {product.sizeLabel}</p>
                        </div>
                    </div>
                    <div data-reveal="block" data-product-media className="relative order-first mx-auto flex aspect-4/5 w-full max-w-lg items-center justify-center lg:order-none">
                        <Image
                            src={product.image}
                            alt={product.imageAlt || product.name}
                            width={1200}
                            height={1200}
                            loading="eager"
                            fetchPriority="high"
                            sizes="(min-width: 1024px) 32vw, (min-width: 768px) 32rem, calc(100vw - 2rem)"
                            className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_2rem_2rem_rgba(0,0,0,0.18)]"
                            style={{ objectFit: "contain" }}
                        />
                    </div>
                    {/* <div className="z-10 flex h-full items-end justify-end py-4 md:py-10">
                        <div className="w-full max-w-sm">
                            <div className="mb-5 flex items-center justify-between gap-4">
                                <span className="text-sm">Số lượng</span>
                                <Quantity
                                    value={quantity}
                                    onChange={(next) => {
                                        setQuantity(next);
                                        setFeedback(null);
                                    }}
                                />
                            </div>
                            <Button fullWidth onClick={add} disabled={!cart.ready || !product.available}>
                                <span>{product.available ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}</span>
                                <span>{formatPrice(product.priceVnd * quantity)}</span>
                            </Button>
                            <p className="mt-3 text-sm">Miễn phí giao hàng cho đơn từ 500.000đ</p>
                            <noscript>
                                <p className="mt-3 text-sm">
                                    Giỏ hàng cần JavaScript để thêm sản phẩm. Bạn có thể <Link href="/lien-he/" className="underline underline-offset-4">liên hệ cửa hàng để đặt hàng</Link>.
                                </p>
                            </noscript>
                            <p role="status" aria-atomic="true" className="mt-3 min-h-6 text-sm">
                                {feedback?.message}
                                {!!feedback?.added && (
                                    <>
                                        Đã thêm {feedback.added} gói.{" "}
                                        <Link href="/thanh-toan/" data-transition-ignore onNavigate={openCartDrawer} aria-haspopup="dialog" aria-controls="cart-drawer" className="underline underline-offset-4">
                                            Xem giỏ hàng <LinkMarker />
                                        </Link>
                                        <span className="sr-only"> Tổng số gói trong giỏ: {feedback.total}.</span>
                                    </>
                                )}
                            </p>
                        </div>
                    </div> */}
                    {details}
                </div>
            </section>
            {/* <div className="sticky top-[calc(100dvh-5rem)] z-10 flex min-h-20 items-center justify-between gap-4 border-t border-transparent bg-background px-page py-3 shadow-[0_-8px_25px_rgba(37,31,24,0.08)]">
                <RevealLine className="text-foreground/15" />
                <div className="flex items-center gap-3">
                    <Image src={product.image} alt="" width={44} height={44} className="h-11 w-11 object-contain" style={{ objectFit: "contain" }} />
                    <span className="hidden text-sm sm:inline">
                        {product.name} · {product.sizeLabel}
                    </span>
                </div>
                <Button onClick={add} disabled={!cart.ready || !product.available}>{product.available ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}</Button>
            </div> */}
            <div ref={barRef} data-product-purchase-bar data-reveal-skip role="region" aria-label="Mua hàng" className={styles.purchaseBar}>
                <div className={styles.purchaseControls}>
                    <div className={styles.purchaseProduct}>
                        <Image src={product.image} alt="" width={44} height={44} className="h-11 w-11 object-contain" style={{ objectFit: "contain" }} />
                        <span>{product.name}<br /><strong>{formatPrice(product.priceVnd)}</strong></span>
                    </div>
                    <div className={styles.purchaseActions}>
                        <Button data-product-add onClick={add} disabled={purchaseDisabled}>{product.available ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}</Button>
                        {CHECKOUT_ENABLED && <BuyNow product={product} disabled={purchaseDisabled} />}
                    </div>
                </div>
                <p role="status" aria-atomic="true" className={styles.purchaseFeedback}>
                    {feedback?.message}
                    {!!feedback?.added && (
                        <>
                            Đã thêm {feedback.added} gói.{" "}
                            <Link href="/thanh-toan/" data-transition-ignore onNavigate={openCartDrawer} aria-haspopup="dialog" aria-controls="cart-drawer" className="underline underline-offset-4">
                                Xem giỏ hàng <LinkMarker />
                            </Link>
                            <span className="sr-only"> Tổng số gói trong giỏ: {feedback.total}.</span>
                        </>
                    )}
                </p>
                <noscript>
                    <p className={styles.purchaseFeedback}>
                        Giỏ hàng cần JavaScript để thêm sản phẩm. Bạn có thể <Link href="/lien-he/" className="underline underline-offset-4">liên hệ cửa hàng để đặt hàng</Link>.
                    </p>
                </noscript>
            </div>
        </>
    );
}
