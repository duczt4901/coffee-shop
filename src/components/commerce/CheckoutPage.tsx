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
    const order = useOrder(items, { enabled: cart.ready && items.length > 0, onOrdered: cart.removeOrdered });

    return (
        <CheckoutLayout title={order.receipt ? "Cảm ơn bạn." : undefined}>
            <EditorialReveal key={String(cart.ready)}>
                {order.receipt ? (
                    <OrderReceipt receipt={order.receipt}>
                        <Button href="/san-pham/">Tiếp tục mua sắm</Button>
                    </OrderReceipt>
                ) : !cart.ready ? <p role="status">Đang tải giỏ hàng…</p> : (
                    <>
                        {requested.length === 0 && (
                            <section id="checkout-cart" className={styles.checkoutCart} aria-labelledby="checkout-cart-title">
                                <h2 id="checkout-cart-title" className={styles.sectionTitle}>Giỏ hàng <span className="font-sans text-sm">({cart.count})</span></h2>
                                <CartItems disabled={order.sending} />
                            </section>
                        )}
                        {items.length > 0 ? (
                            <OrderForm order={order} informationId="checkout-information" />
                        ) : requested.length > 0 && (
                            <div className={styles.empty}>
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
    return <Checkout key={JSON.stringify(requested)} requested={requested} />;
}

export function CheckoutPage() {
    return (
        <Suspense fallback={<CheckoutLayout><p role="status">Đang tải giỏ hàng…</p></CheckoutLayout>}>
            <CheckoutSelection />
        </Suspense>
    );
}
