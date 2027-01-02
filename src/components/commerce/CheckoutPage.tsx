"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { commerceEvent } from "@/lib/analytics";
import { Button } from "@/components/ui/Button";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { cartItemKey, checkoutSource, getCheckoutItems, type CartItem } from "@/lib/commerce";
import { productHref } from "@/lib/product-url";
import { useCart } from "./useCart";
import { CartItems } from "./CartItems";
import { openCartDrawer } from "./cart-drawer";
import { OrderForm, useOrder } from "./OrderForm";
import { OrderReceipt } from "./OrderReceipt";
import styles from "./Commerce.module.css";

function CheckoutLayout({ children }: { children: ReactNode }) {
    return (
        <article className={`${styles.page} ${styles.checkoutPage}`}>
            <div className={styles.container}>
                <h1 className="sr-only">Thanh toán</h1>
                <noscript>
                    <p className={styles.summaryNote}>
                        Thanh toán cần JavaScript để đọc giỏ hàng trên thiết bị và gửi đơn. Bạn có thể <Link href="/san-pham/" className={styles.textLink}>xem sản phẩm</Link> hoặc <Link href="/lien-he/" className={styles.textLink}>liên hệ cửa hàng để đặt hàng</Link>.
                    </p>
                </noscript>
                {children}
            </div>
        </article>
    );
}

type CheckoutProps =
    | { type: "cart"; cart: ReturnType<typeof useCart>; legacy: string[] }
    | { type: "buy_now"; item: CartItem };

function Checkout(props: CheckoutProps) {
    const ready = props.type === "buy_now" || props.cart.ready;
    const items = props.type === "buy_now" ? [props.item] : getCheckoutItems(props.cart.items, props.legacy);
    const noItems = items.length === 0;
    const order = useOrder(items, props.type === "buy_now" ? { checkoutType: "buy_now" } : {
        checkoutType: "cart",
        enabled: ready && !noItems,
        onOrdered: props.cart.removeOrdered,
        isCartCurrent: props.cart.isCurrent,
    });

    const started = useRef(false);
    useEffect(() => {
        if (!ready || noItems || order.receipt || started.current) return;
        const begin = () => {
            if (!started.current && commerceEvent("begin_checkout", order.lines, { checkout_type: props.type })) started.current = true;
        };
        begin();
        window.addEventListener("lavuon:analytics-ready", begin);
        return () => window.removeEventListener("lavuon:analytics-ready", begin);
    }, [ready, noItems, order.receipt, order.lines, props.type]);

    if (order.receipt) {
        return <OrderReceipt receipt={order.receipt} warning={order.warning} />;
    }

    return (
        <CheckoutLayout>
            <EditorialReveal root key={String(ready)}>
                {!ready ? <p role="status">Đang tải giỏ hàng…</p> : (
                    <>
                        {noItems && props.type === "cart" && props.legacy.length === 0 && (
                            <section id="checkout-cart" data-reveal-wrap className={styles.checkoutCart} aria-labelledby="checkout-cart-title">
                                <h2 id="checkout-cart-title" className={styles.sectionTitle}>Giỏ hàng <span className={styles.cartCount}>({props.cart.count})</span></h2>
                                <CartItems />
                            </section>
                        )}
                        {/* Keep the field values and selected address mounted while this checkout is open. */}
                        <OrderForm order={order} informationId="checkout-information" hidden={noItems} />
                        {noItems && props.type === "cart" && props.legacy.length > 0 && (
                            <div data-reveal-wrap className={styles.empty}>
                                <p>Sản phẩm đã chọn không còn trong giỏ hàng.</p>
                                <Button href="/thanh-toan/" data-transition-ignore onNavigate={openCartDrawer} aria-haspopup="dialog" aria-controls="cart-drawer">Mở giỏ hàng</Button>
                            </div>
                        )}
                    </>
                )}
            </EditorialReveal>
        </CheckoutLayout>
    );
}

function CartCheckout({ legacy }: { legacy: string[] }) {
    const cart = useCart();
    return <Checkout type="cart" cart={cart} legacy={legacy} />;
}

function CheckoutSelection() {
    const source = checkoutSource(useSearchParams());
    if (source.type === "cart") return <CartCheckout key={JSON.stringify(source.legacy)} legacy={source.legacy} />;
    if (source.type === "invalid") {
        return <CheckoutLayout>
            <div className={styles.empty} role="alert">
                <p>Liên kết mua hàng không hợp lệ hoặc sản phẩm đã hết hàng. Vui lòng chọn lại sản phẩm.</p>
                {source.product
                    ? <Button href={productHref(source.product)}>Quay lại sản phẩm</Button>
                    : <Button href="/san-pham/">Xem sản phẩm</Button>}
            </div>
        </CheckoutLayout>;
    }
    return <Checkout key={cartItemKey(source.item)} type="buy_now" item={source.item} />;
}

export function CheckoutPage() {
    return (
        <Suspense fallback={<CheckoutLayout><p role="status">Đang tải đơn hàng…</p></CheckoutLayout>}>
            <CheckoutSelection />
        </Suspense>
    );
}
