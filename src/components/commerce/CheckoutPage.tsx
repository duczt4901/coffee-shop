"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { getCheckoutItems } from "@/lib/commerce";
import { useCart } from "./useCart";
import { CartItems } from "./CartItems";
import { openCartDrawer } from "./cart-drawer";
import { OrderForm, OrderReceipt, useOrder } from "./OrderForm";
import { OrderProgress } from "./OrderProgress";
import styles from "./Commerce.module.css";

function CheckoutLayout({ title, children }: { title?: string; children: ReactNode }) {
    return (
        <article className={styles.page}>
            <div className={styles.container}>
                <h1 className={title ? styles.heading : "sr-only"}>{title ?? "Thanh toán"}</h1>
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

function Checkout({ requested }: { requested: string[] }) {
    const cart = useCart();
    const items = getCheckoutItems(cart.items, requested);
    const noItems = items.length === 0;
    const order = useOrder(items, {
        enabled: cart.ready && !noItems,
        onOrdered: cart.removeOrdered,
        isCartCurrent: cart.isCurrent,
        selection: JSON.stringify(requested),
    });

    return (
        <CheckoutLayout title={order.receipt ? "Cảm ơn bạn." : undefined}>
            <EditorialReveal root key={String(cart.ready)}>
                {order.receipt ? (
                    <OrderReceipt receipt={order.receipt}>
                        {order.warning && <p role="alert">{order.warning}</p>}
                        <OrderProgress timeline={order.timeline} />
                        <Button href="/san-pham/">Tiếp tục mua sắm</Button>
                    </OrderReceipt>
                ) : !cart.ready ? <p role="status">Đang tải giỏ hàng…</p> : (
                    <>
                        {requested.length === 0 && (
                            <section id="checkout-cart" data-reveal-wrap className={styles.checkoutCart} data-empty={noItems || undefined} aria-labelledby="checkout-cart-title">
                                <h2 id="checkout-cart-title" className={styles.sectionTitle}>Giỏ hàng <span className={styles.cartCount}>({cart.count})</span></h2>
                                <CartItems disabled={order.sending} />
                            </section>
                        )}
                        {/* Keep the field values and selected address mounted while this checkout is open. */}
                        <OrderForm order={order} informationId="checkout-information" hidden={noItems} />
                        {noItems && requested.length > 0 && (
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

function CheckoutSelection() {
    const requested = useSearchParams().getAll("item");
    return <Checkout requested={requested} />;
}

export function CheckoutPage() {
    return (
        <Suspense fallback={<CheckoutLayout><p role="status">Đang tải giỏ hàng…</p></CheckoutLayout>}>
            <CheckoutSelection />
        </Suspense>
    );
}
