"use client";

import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Product } from "@/data/products";
import { siteContent } from "@/data/page-content";
import { CHECKOUT_ENABLED, formatPrice, getInitialProductOption, getProductOptions } from "@/lib/commerce";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { Button } from "@/components/ui/Button";
import { PURCHASE_DIALOG_ID, PurchaseDialog, type PurchaseMode } from "./PurchaseDialog";
import { useCart } from "./useCart";
import styles from "./Commerce.module.css";

export function ProductPurchase({ product, details, policies, galleryTitle }: { product: Product; details: ReactNode; policies: ReactNode; galleryTitle: string }) {
    const [variationId, setVariationId] = useState(() => getInitialProductOption(product).id);
    const barRef = useRef<HTMLDivElement>(null);
    const cart = useCart();
    const options = getProductOptions(product);
    const selected = options.find(option => option.id === variationId) ?? options[0];
    const available = product.available && selected.available;
    const purchaseDisabled = !cart.ready || !available;

    useLayoutEffect(() => {
        const bar = barRef.current;
        if (!bar) return;
        const root = document.documentElement;
        const heightProperty = "--product-purchase-bar-height";
        const updateVisibility = () => bar.toggleAttribute("inert", window.scrollY < window.innerHeight);
        const measure = () => root.style.setProperty(heightProperty, `${bar.offsetHeight}px`);
        const resize = () => {
            measure();
            updateVisibility();
        };
        const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
        observer?.observe(bar);
        window.addEventListener("scroll", updateVisibility, { passive: true });
        window.addEventListener("resize", resize);
        resize();
        return () => {
            window.removeEventListener("scroll", updateVisibility);
            window.removeEventListener("resize", resize);
            observer?.disconnect();
            root.style.removeProperty(heightProperty);
        };
    }, []);

    const renderActions = (open: (mode: PurchaseMode) => void) => (
        <div className={styles.purchaseActions}>
            <Button data-product-add onClick={() => open("cart")} disabled={purchaseDisabled} aria-haspopup="dialog" aria-controls={PURCHASE_DIALOG_ID}>
                {available ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}
            </Button>
            {CHECKOUT_ENABLED && (
                <Button className={styles.buyNowButton} onClick={() => open("checkout")} disabled={purchaseDisabled} aria-haspopup="dialog" aria-controls={PURCHASE_DIALOG_ID}>
                    <span>Mua ngay · <span className="whitespace-nowrap">{formatPrice(selected.priceVnd)}</span></span>
                </Button>
            )}
        </div>
    );

    const renderPurchase = (open: (mode: PurchaseMode) => void) => (
        <>
            <section data-header-hero className="px-page pb-section pt-6 md:pt-8">
                <div className={styles.purchaseLayout}>
                    <div className={styles.purchaseGallery}>
                        <div data-product-media className={styles.purchaseMedia} style={{ backgroundColor: `color-mix(in srgb, ${product.accent} 5%, var(--background))` }}>
                            <Image
                                src={product.image}
                                alt={product.imageAlt || product.name}
                                width={1200}
                                height={1200}
                                loading="eager"
                                fetchPriority="high"
                                sizes="(min-width: 768px) 50vw, calc(100vw - 2rem)"
                                className={styles.purchasePackshot}
                            />
                        </div>
                        {!!product.gallery?.length && (
                            <section className="mt-8" aria-labelledby="product-gallery-title">
                                <h2 id="product-gallery-title" className="mb-5 text-2xl">{galleryTitle}</h2>
                                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="list">
                                    {product.gallery.map(({ src, alt }) => (
                                        <li key={src} className="relative aspect-square bg-foreground/5">
                                            <Image src={src} alt={alt} fill sizes="(min-width: 768px) 16vw, 45vw" className="object-contain" />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </div>
                    <div className="min-w-0">
                        <nav aria-label="Đường dẫn" className={styles.purchaseBreadcrumb}>
                            <Link href="/san-pham/">{siteContent.site_nav_products}</Link>
                            <span aria-hidden="true">/</span>
                            <span aria-current="page">{product.name}</span>
                        </nav>
                        <EditorialReveal>
                            <h1 data-reveal="words" className={styles.purchaseTitle}>
                                {product.name}
                            </h1>
                        </EditorialReveal>
                        <div data-product-purchase-hero data-reveal-skip className={styles.purchaseForm}>
                            <fieldset>
                                <legend className={styles.purchaseLabel}>Khối lượng</legend>
                                <div className={styles.purchaseSizes}>
                                    {product.variations ? product.variations.map(option => (
                                        <label key={option.id}>
                                            <input
                                                type="radio"
                                                className="sr-only"
                                                name="product-weight"
                                                value={option.id}
                                                checked={option.id === selected.id}
                                                disabled={!product.available || !option.available}
                                                onChange={() => setVariationId(option.id)}
                                            />
                                            <span>{option.sizeLabel}{(!product.available || !option.available) && <small>Tạm hết hàng</small>}</span>
                                        </label>
                                    )) : (
                                        <span aria-current="true">{selected.sizeLabel}</span>
                                    )}
                                </div>
                            </fieldset>
                            {renderActions(open)}
                            {policies}
                            <noscript>
                                <p className={styles.purchaseFeedback}>
                                    Giỏ hàng cần JavaScript để thêm sản phẩm. Bạn có thể <Link href="/lien-he/" className="underline underline-offset-4">liên hệ cửa hàng để đặt hàng</Link>.
                                </p>
                            </noscript>
                        </div>
                        {details}
                    </div>
                </div>
            </section>
            <div ref={barRef} inert data-product-purchase-bar data-reveal-skip role="region" aria-label="Mua hàng" className={styles.purchaseBar}>
                <div className={styles.purchaseControls}>
                    <div className={styles.purchaseProduct}>
                        <Image src={product.image} alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" style={{ objectFit: "contain" }} />
                        <div>
                            <span>{product.name}</span>
                            <strong>{selected.sizeLabel}</strong>
                        </div>
                    </div>
                    {renderActions(open)}
                </div>
            </div>
        </>
    );

    return <PurchaseDialog product={product} disabled={purchaseDisabled} initialVariationId={selected.id}>{renderPurchase}</PurchaseDialog>;
}
