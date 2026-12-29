"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { OrderSummary, shippingText } from "./OrderSummary";
import { useToast } from "@/components/ui/Toast";
import { policy, unsetPolicy } from "@/data/sales-policy";
import { formatPrice, type getCartLines } from "@/lib/commerce";
import type { Timeline } from "@/lib/order-progress";
import { OrderProgress } from "./OrderProgress";
import commerce from "./Commerce.module.css";
import styles from "./OrderReceipt.module.css";

type ZaloReceipt = { url: string; code: string; expiresAt: number };
export type Receipt = {
    orderNumber?: string;
    subtotal: number;
    shipping: number | null;
    items: ReturnType<typeof getCartLines>;
    zalo?: ZaloReceipt;
};

function BuyerZaloReceipt({ zalo }: { zalo: ZaloReceipt }) {
    const [expired, setExpired] = useState(false);
    const notify = useToast();
    useEffect(() => {
        const timer = window.setTimeout(() => setExpired(true), Math.max(0, zalo.expiresAt - Date.now()));
        return () => window.clearTimeout(timer);
    }, [zalo.expiresAt]);
    async function copyCode() {
        try {
            await navigator.clipboard.writeText(zalo.code);
            notify({ tone: "success", message: "Đã sao chép mã Zalo." });
        } catch {
            notify({ tone: "warning", message: "Hãy chọn mã và sao chép thủ công." });
        }
    }
    return (
        <details className={styles.zaloReceipt}>
            <summary>Nhận xác nhận qua Zalo</summary>
            {expired ? <p>Mã Zalo đã hết hạn. Yêu cầu đặt hàng của bạn đã được ghi nhận.</p> : <>
                <p>Sao chép mã rồi gửi trong tin nhắn riêng cho Bot Là Vườn Coffee. Mã dùng một lần trong 15 phút kể từ khi đặt hàng. Không chia sẻ mã với người khác.</p>
                <div className={styles.zaloCode}>
                    <code>{zalo.code}</code>
                    <button type="button" className={commerce.textLink} onClick={copyCode}>Sao chép mã</button>
                </div>
                <a className={commerce.textLink} href={zalo.url} target="_blank" rel="noopener noreferrer">Mở Bot Là Vườn Coffee trên Zalo</a>
            </>}
        </details>
    );
}

const deliveryInfo = [
    ["Đơn vị giao hàng", policy("carrier")],
    ["Thời gian dự kiến", policy("delivery")],
    ["Thuế và phí khác", policy("tax")],
].filter(([, value]) => value.trim() && value.trim() !== unsetPolicy);

export function OrderReceipt({ receipt, timeline, warning }: { receipt: Receipt; timeline: Timeline; warning: string }) {
    const { orderNumber, items, subtotal, shipping, zalo } = receipt;
    const heading = useRef<HTMLHeadingElement>(null);
    const total = shipping === null ? null : subtotal + shipping;
    const summary = [
        "Là Vườn Coffee · Yêu cầu đặt hàng",
        ...(orderNumber ? ["Mã đơn hàng: " + orderNumber, "https://lavuon.cafe/tra-cuu-don-hang/"] : []),
        "",
        ...items.map(({ product, quantity, lineTotal }) =>
            `${product.name} · ${product.sizeLabel} × ${quantity} — ${formatPrice(lineTotal)}`),
        "",
        "Tiền hàng tạm tính: " + formatPrice(subtotal),
        "Phí giao hàng: " + shippingText(shipping),
        "Tổng dự kiến: " + (total === null ? "Chờ xác nhận" : formatPrice(total)),
        "Thanh toán khi nhận hàng (COD). Chờ cửa hàng gọi xác nhận.",
        ...deliveryInfo.map(([label, value]) => label + ": " + value),
    ];
    useEffect(() => {
        heading.current?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: "instant" });
    }, []);

    return (
        <article className={styles.receipt} data-page="order-receipt" data-reveal-skip aria-labelledby="receipt-title">
            <header className={styles.intro}>
                <p className={styles.status} role="status">
                    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <circle cx="10" cy="10" r="9" /><path d="m5.8 10 2.8 2.8 5.8-6" />
                    </svg>
                    Đã nhận yêu cầu đặt hàng
                </p>
                <h1 ref={heading} id="receipt-title" tabIndex={-1}>Cảm ơn bạn.</h1>
                <p className={styles.note}>Là Vườn sẽ kiểm tra tồn kho và gọi xác nhận tổng tiền, bao gồm phí giao hàng.</p>
            </header>
            <div className={styles.sheet}>
                <OrderSummary orderNumber={orderNumber} shipping={shipping} total={total} estimate
                    meta={{ label: "Thanh toán", value: "Khi nhận hàng (COD)" }}
                    items={items.map(({ product, quantity, lineTotal }) => ({
                        name: product.name, image: product.image, size: product.sizeLabel, quantity, amount: lineTotal,
                    }))} />
                {deliveryInfo.length > 0 && <dl className={styles.delivery}>
                    {deliveryInfo.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>}
                {warning && <p role="alert" className={commerce.error}>{warning}</p>}
                {zalo && <BuyerZaloReceipt zalo={zalo} />}
                <div className={styles.actions}>
                    {orderNumber && <Button dark href="/tra-cuu-don-hang/">Tra cứu đơn hàng</Button>}
                    <a className={styles.download} download={orderNumber ? `don-hang-${orderNumber}.txt` : "don-hang.txt"}
                        data-transition-ignore href={`data:text/plain;charset=utf-8,${encodeURIComponent(summary.join("\n"))}`}>
                        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                            <path d="M10 2v11m-4-4 4 4 4-4M3 13v4h14v-4" />
                        </svg>
                        Tải bản tóm tắt
                    </a>
                </div>
                <OrderProgress timeline={timeline} />
            </div>
            <Button href="/san-pham/" className={styles.continueShopping}>Tiếp tục mua sắm</Button>
        </article>
    );
}

