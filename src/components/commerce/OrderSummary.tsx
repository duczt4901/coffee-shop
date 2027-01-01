import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { useToast } from "@/components/ui/Toast";
import { FeedbackIcon } from "@/components/ui/Button";
import { useButtonFeedback } from "@/components/ui/useButtonFeedback";
import { formatPrice } from "@/lib/commerce";
import styles from "./OrderReceipt.module.css";

export type OrderItem = { name: string; size?: string; image?: string; quantity: number; amount: number };

export function shippingText(fee: number | null) {
    return fee === null ? "Chờ xác nhận" : fee === 0 ? "Miễn phí" : formatPrice(fee);
}

export function OrderSummary({ orderNumber, items, shipping, total, estimate, refunded = 0, meta }: {
    orderNumber?: string | null;
    items: OrderItem[];
    shipping: number | null;
    total: number | null;
    estimate: boolean;
    refunded?: number;
    meta: { label: string; value: string };
}) {
    const notify = useToast();
    const copied = useButtonFeedback();
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
    const adjustment = total !== null && shipping !== null ? total - subtotal - shipping : 0;
    async function copyNumber() {
        if (!orderNumber) return;
        try {
            await navigator.clipboard.writeText(orderNumber);
            copied.confirm();
        } catch {
            copied.reset();
            notify({ tone: "warning", message: "Hãy chọn mã và sao chép thủ công." });
        }
    }

    return (
        <>
            <dl className={styles.meta}>
                {orderNumber && <div>
                    <dt>Mã đơn hàng</dt>
                    <dd>
                        <bdi>{orderNumber}</bdi>
                        <button type="button" className={styles.copy} onClick={copyNumber} aria-label="Sao chép mã đơn hàng" title="Sao chép mã đơn hàng">
                            <FeedbackIcon icon="copy" complete={copied.complete} />
                        </button>
                        <span role="status" className="sr-only">{copied.complete && "Đã sao chép mã đơn hàng."}</span>
                    </dd>
                </div>}
                <div>
                    <dt>{meta.label}</dt>
                    <dd>{meta.value}</dd>
                </div>
            </dl>
            <ul className={styles.items} aria-label="Sản phẩm đã đặt">
                {items.map((line, index) => (
                    <li key={index} data-no-image={!line.image || undefined}>
                        {line.image && <SkeletonImage src={line.image} width={88} height={88} sizes="88px" alt="" loading="eager" revealOnLoad={false} />}
                        <div>
                            <strong>{line.name}</strong>
                            <p>{line.size && <>{line.size} <span>×</span> </>}{line.quantity} gói</p>
                        </div>
                        <span>{formatPrice(line.amount)}</span>
                    </li>
                ))}
            </ul>
            <dl className={styles.totals}>
                <div><dt>Tiền hàng</dt><dd>{formatPrice(subtotal)}</dd></div>
                <div><dt>Phí giao hàng</dt><dd>{shippingText(shipping)}</dd></div>
                {adjustment !== 0 && <div><dt>Điều chỉnh</dt><dd>{formatPrice(adjustment)}</dd></div>}
                <div className={styles.total}>
                    <dt>{estimate ? "Tổng dự kiến" : "Tổng tiền"}</dt>
                    <dd className={total === null ? styles.pendingTotal : undefined}>{total === null ? "Chờ xác nhận" : formatPrice(total)}</dd>
                </div>
                {refunded > 0 && <div><dt>Đã hoàn</dt><dd>{formatPrice(refunded)}</dd></div>}
            </dl>
        </>
    );
}
