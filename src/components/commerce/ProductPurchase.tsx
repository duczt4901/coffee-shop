"use client";

import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import Link from "next/link";
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Product } from "@/data/products";
import { siteContent } from "@/data/page-content";
import type { Breadcrumb } from "@/lib/seo-data";
import { formatPrice, getInitialProductOption, getProductOptions } from "@/lib/commerce";
import { observeScroll } from "@/lib/native-motion";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { Button } from "@/components/ui/Button";
import { ProductGallery } from "./ProductGallery";
import { PURCHASE_DIALOG_ID, PurchaseDialog, type PurchaseMode } from "./PurchaseDialog";
import { useCart } from "./useCart";
import styles from "./Commerce.module.css";

export function ProductPurchase({ product, details, policies, galleryTitle, breadcrumb = [{ name: siteContent.site_nav_products, path: "/san-pham/" }, { name: product.name }], separator }: {
    product: Product; details: ReactNode; policies: ReactNode; galleryTitle: string; breadcrumb?: Breadcrumb[]; separator?: string;
}) {
    const [variationId, setVariationId] = useState(() => getInitialProductOption(product).id);
    const actionsRef = useRef<HTMLDivElement>(null);
    const barRef = useRef<HTMLDivElement>(null);
    const cart = useCart();
    const options = getProductOptions(product);
    const selected = options.find(option => option.id === variationId) ?? options[0];
    const available = product.available && selected.available;
    const purchaseDisabled = !cart.ready || !available;

    useLayoutEffect(() => {
        const actions = actionsRef.current;
        const bar = barRef.current;
        if (!actions || !bar) return;
        const root = document.documentElement;
        const header = document.querySelector("[data-site-header]");
        const heightProperty = "--product-purchase-bar-height";
        const updateVisibility = () => {
            const headerBottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
            const primaryVisible = actions.getBoundingClientRect().bottom > headerBottom;
            bar.toggleAttribute("inert", primaryVisible && !bar.contains(document.activeElement));
        };
        const measure = () => root.style.setProperty(heightProperty, `${bar.offsetHeight}px`);
        const resizeObserver = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => {
            measure();
            updateVisibility();
        });
        resizeObserver?.observe(actions);
        resizeObserver?.observe(bar);
        const stop = observeScroll(updateVisibility);
        const updateAfterFocus = () => queueMicrotask(updateVisibility);
        bar.addEventListener("focusout", updateAfterFocus);
        measure();
        return () => {
            stop();
            bar.removeEventListener("focusout", updateAfterFocus);
            resizeObserver?.disconnect();
            root.style.removeProperty(heightProperty);
        };
    }, []);

    const renderActions = (open: (mode: PurchaseMode) => void, sticky = false) => (
        <div ref={sticky ? undefined : actionsRef} className={styles.purchaseActions}>
            {available ? (
                <>
                    <Button data-product-add onClick={() => open("cart")} disabled={purchaseDisabled} aria-haspopup="dialog" aria-controls={PURCHASE_DIALOG_ID}>
                        Thêm vào giỏ hàng
                    </Button>
                    <Button className={styles.buyNowButton} onClick={() => open("checkout")} disabled={purchaseDisabled} aria-haspopup="dialog" aria-controls={PURCHASE_DIALOG_ID}>
                        <span>Mua ngay{sticky && <> · <span className="whitespace-nowrap">{formatPrice(selected.priceVnd)}</span></>}</span>
                    </Button>
                </>
            ) : <p className={styles.purchaseAvailability}>Tạm hết hàng</p>}
        </div>
    );

    const renderPurchase = (open: (mode: PurchaseMode) => void) => (
        <>
            <section data-header-hero className="px-page pb-section pt-6 md:pt-8">
                <div className={styles.purchaseLayout}>
                    <ProductGallery product={product} title={galleryTitle} />
                    <div className="min-w-0">
                        {breadcrumb.length > 1 && (
                            <nav aria-label="Đường dẫn" className={styles.purchaseBreadcrumb}>
                                {breadcrumb.map(({ name, path }, index) => (
                                    <Fragment key={path ?? name}>
                                        {index > 0 && <span aria-hidden="true">{separator || "/"}</span>}
                                        {index < breadcrumb.length - 1 && path ? <Link href={path}>{name}</Link> : <span aria-current="page">{name}</span>}
                                    </Fragment>
                                ))}
                            </nav>
                        )}
                        <EditorialReveal>
                            <h1 data-reveal="words" className={styles.purchaseTitle}>
                                {product.name}
                            </h1>
                        </EditorialReveal>
                        <div data-product-purchase-hero data-reveal-skip className={styles.purchaseForm}>
                            <div className={styles.purchaseOptions}>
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
                                {available && <p data-product-price aria-live="polite" className={styles.purchasePrice}>
                                    <span className={styles.purchaseLabel}>Giá</span>
                                    <strong>{formatPrice(selected.priceVnd)}</strong>
                                </p>}
                            </div>
                            {renderActions(open)}
                            <noscript>
                                <p className={styles.purchaseFeedback}>
                                    Giỏ hàng cần JavaScript để thêm sản phẩm. Bạn có thể <Link href="/lien-he/" className="underline underline-offset-4">liên hệ cửa hàng để đặt hàng</Link>.
                                </p>
                            </noscript>
                        </div>
                        {policies}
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
                    {renderActions(open, true)}
                </div>
            </div>
        </>
    );

    return <PurchaseDialog product={product} disabled={purchaseDisabled} initialVariationId={selected.id}>{renderPurchase}</PurchaseDialog>;
}
