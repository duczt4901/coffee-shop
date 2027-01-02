"use client";

import Link from "next/link";
import { productHeading } from "@/lib/product-url";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { FaqItem } from "@/app/faq/FaqContent";
import { homeContent, siteContent, wholesaleContent } from "@/data/page-content";
import { wholesaleHref } from "@/lib/wholesale";
import type { Product } from "@/data/products";
import { cartItemKey, formatPrice, getBuyNowHref, MAX_QUANTITY, getInitialProductOption, getProductOptions } from "@/lib/commerce";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { Button } from "@/components/ui/Button";
import { useButtonFeedback } from "@/components/ui/useButtonFeedback";
import { commerceEvent, measure } from "@/lib/analytics";
import { useToast } from "@/components/ui/Toast";
import { BenefitsSection } from "@/components/sections/home-page/BenefitsSection";
import { ProductMainImage } from "./ProductGallery";
import { useTransitionRouter } from "next-transition-router";
import { openCartDrawer } from "./cart-drawer";
import { Quantity } from "./Quantity";
import { useCart } from "./useCart";
import styles from "./Commerce.module.css";

const wholesaleLinks = [
    { title: wholesaleContent.wholesale_contact_cta, description: wholesaleContent.wholesale_benefit_4_description, sample: false },
    { title: wholesaleContent.wholesale_benefit_3_title, description: wholesaleContent.wholesale_benefit_3_description, sample: true },
];

// Keep the purchase form in the static HTML. Only the URL listener needs a client boundary.
function VariationFromUrl({ select }: { select: (requested: string | null) => void }) {
    const requested = useSearchParams().get("variation");
    useLayoutEffect(() => { select(requested); }, [requested, select]);
    return null;
}

export function ProductPurchase({ product, children, promotion, orderDetails }: {
    product: Product;
    children: ReactNode;
    promotion?: string;
    orderDetails: ReactNode;
}) {
    const [variationId, setVariationId] = useState(() => getInitialProductOption(product).id);
    const cart = useCart();
    const options = getProductOptions(product);
    const selected = options.find(option => option.id === variationId) ?? options[0];
    const available = product.available && selected.available;
    const router = useTransitionRouter();
    const [quantity, setQuantity] = useState(1);
    const [checkingOut, setCheckingOut] = useState(false);
    const navigating = useRef(false);
    const { complete: added, confirm, reset } = useButtonFeedback();
    const [error, setError] = useState("");
    const notify = useToast();
    const selection = { slug: product.slug, variationId: selected.id };
    const viewed = useRef(false);
    useEffect(() => {
        const view = () => {
            const option = getProductOptions(product).find(item => String(item.id) === new URLSearchParams(location.search).get("variation"));
            if (!viewed.current && commerceEvent("view_item", [{ product: { ...product, ...(option ?? getInitialProductOption(product)) }, quantity: 1 }])) {
                viewed.current = true;
            }
        };
        view();
        window.addEventListener("lavuon:analytics-ready", view);
        return () => window.removeEventListener("lavuon:analytics-ready", view);
    }, [product]);
    const key = cartItemKey(selection);
    const inCart = cart.items.find(item => cartItemKey(item) === key)?.quantity ?? 0;
    const [addedCount, setAddedCount] = useState(0);
    useEffect(() => {
        if (added && addedCount !== inCart) reset();
    }, [added, addedCount, inCart, reset]);
    const remaining = MAX_QUANTITY - inCart;
    const limitMessage = remaining === 0
        ? `Giỏ đã đủ ${MAX_QUANTITY} gói loại này. Bạn vẫn có thể mua ngay để đặt riêng.`
        : quantity > remaining ? `Bạn có thể thêm tối đa ${remaining} gói vào giỏ hoặc mua ngay để đặt riêng.` : "";
    const addDisabled = !cart.ready || !available || checkingOut || Boolean(limitMessage);

    const selectFromUrl = useCallback((requested: string | null) => {
        const option = product.variations?.find(item => String(item.id) === requested);
        setVariationId(option?.id ?? getInitialProductOption(product).id);
        reset();
        setQuantity(1);
        setError("");
    }, [product, reset]);

    function changeQuantity(value: number) {
        reset();
        setQuantity(value);
        setError("");
    }

    function buyNow() {
        if (!available || navigating.current) return;
        navigating.current = true;
        setCheckingOut(true);
        commerceEvent("buy_now", [{ product: { ...product, ...selected }, quantity }], { checkout_type: "buy_now" });
        router.push(getBuyNowHref({ ...selection, quantity }));
    }

    function addToCart() {
        if (navigating.current || addDisabled || added || !cart.isCurrent()) return;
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

        setError("");
        commerceEvent("add_to_cart", [{ product: { ...product, ...selected }, quantity }], { placement: "add_button", checkout_type: "cart" });

        setQuantity(1);
        setAddedCount(inCart + result.added);
        confirm();
        notify({
            tone: result.persisted ? "success" : "warning",
            message: result.persisted ? `Đã thêm ${result.added} gói vào giỏ.` : `Đã thêm ${result.added} gói. Giỏ chỉ được lưu trong phiên này.`,
            action: { label: "Xem giỏ hàng", run: () => {
                measure("view_cart_click", { placement: "toast" });
                openCartDrawer();
            } },
        });
    }

    return (
        <EditorialReveal as="section" root data-header-hero data-section="product-purchase" aria-labelledby="product-title" className={styles.purchaseLayout}>
            {product.variations && (
                <Suspense fallback={null}><VariationFromUrl select={selectFromUrl} /></Suspense>
            )}
            <ProductMainImage product={product} />
            <div className={styles.purchasePanel}>
                <h1 id="product-title" data-reveal-wrap data-reveal="words" className={styles.purchaseTitle}>{productHeading(product)}</h1>
                <div data-product-purchase-hero data-reveal-wrap className={styles.purchaseForm}>
                    <p data-reveal="lines" className={styles.tagline}>{product.tagline}</p>
                    {available && (
                        <div data-product-price data-reveal="block" className={styles.purchasePrice}>
                            <span aria-live="polite" aria-atomic="true">
                                <span className="sr-only">Tạm tính </span>{formatPrice(selected.priceVnd * quantity)}
                            </span>
                        </div>
                    )}
                    <fieldset className={styles.purchaseOptions} data-reveal="block">
                        <legend className={styles.purchaseLabel}>Khối lượng</legend>
                        <div className={styles.purchaseSizes}>
                            {product.variations ? options.map(option => (
                                <label key={option.id}>
                                    <input
                                        type="radio"
                                        className="sr-only"
                                        name="product-weight"
                                        value={option.id}
                                        checked={option.id === selected.id}
                                        disabled={checkingOut || !product.available || !option.available}
                                        onChange={() => {
                                            const url = new URL(window.location.href);
                                            url.searchParams.set("variation", String(option.id));
                                            window.history.replaceState(null, "", url);
                                            setVariationId(option.id);
                                            commerceEvent("select_variant", [{ product: { ...product, ...option }, quantity: 1 }]);
                                            changeQuantity(1);
                                        }}
                                    />
                                    <span>{option.sizeLabel}{(!product.available || !option.available) && <small>Tạm hết hàng</small>}</span>
                                </label>
                            )) : <span>{selected.sizeLabel}</span>}
                        </div>
                    </fieldset>
                    <noscript>
                        Giỏ hàng cần JavaScript để thêm sản phẩm. Bạn có thể <Link href="/lien-he/" className="underline">liên hệ cửa hàng để đặt hàng</Link>.
                    </noscript>
                    <div data-product-purchase-bar className={styles.purchaseActions}>
                        {available ? (
                            <>
                                {(error || limitMessage) && <p role="alert" className={styles.error}>{error || limitMessage}</p>}
                                <BenefitsSection variant="purchase" promotion={promotion} />
                                <div data-reveal="block" className={styles.purchaseRow}>
                                    <Quantity value={quantity} max={MAX_QUANTITY} disabled={checkingOut} onChange={changeQuantity} />
                                    <Button
                                        data-product-add
                                        onClick={addToCart}
                                        disabled={addDisabled}
                                        aria-disabled={added || undefined}
                                        feedback={{ icon: "bag", successLabel: "Đã thêm vào giỏ", complete: added }}
                                    >
                                        Thêm vào giỏ hàng
                                    </Button>
                                </div>
                                <Button dark data-product-buy data-reveal="block" onClick={buyNow} disabled={checkingOut}>
                                    Mua ngay
                                </Button>
                            </>
                        ) : (
                            <p className={styles.purchaseAvailability}>
                                Tạm hết hàng
                                <Link href="/san-pham/">{homeContent.featured_reveallink_1} {homeContent.featured_em_3}</Link>
                            </p>
                        )}
                    </div>
                    <div data-product-accordion data-reveal="block" className={styles.purchaseAccordion}>
                        {orderDetails}
                        <FaqItem id="product-wholesale" name="product-purchase" question={siteContent.site_nav_wholesale} answer={
                            <div data-product-wholesale className={styles.wholesale}>
                                {wholesaleLinks.map(({ title, description, sample }) => (
                                    <Button
                                        key={sample ? "sample" : "quote"}
                                        href={wholesaleHref(product, available ? selected.id : undefined, sample)}
                                        fullWidth
                                        className={styles.wholesaleLink}
                                        description={<span className={styles.wholesaleDescription}>{description}</span>}
                                    >
                                        {title}
                                    </Button>
                                ))}
                            </div>
                        } />
                    </div>
                </div>
            </div>
            <div className={styles.purchaseDetails}>{children}</div>
        </EditorialReveal>
    );
}
