"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { RevealLine } from "@/components/ui/EditorialReveal";
import { LinkMarker } from "@/components/ui/LinkMarker";
import { formatPrice, FREE_SHIPPING_THRESHOLD, getCartLines, type CartItem } from "@/lib/commerce";
import { openCartDrawer } from "./cart-drawer";
import styles from "./Commerce.module.css";

type Receipt = { orderNumber: string; subtotal: number; shippingFee: number | null; total: number | null };

export function useOrder(items: CartItem[], { enabled = true, onOrdered }: { enabled?: boolean; onOrdered?: (items: CartItem[]) => void } = {}) {
    const [fee, setFee] = useState<number | null>(null);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [receipt, setReceipt] = useState<Receipt | null>(null);
    const attempt = useRef({ signature: "", id: "" });
    const pending = useRef(false);
    const lines = getCartLines(items);
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : fee;

    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        fetch("/api/checkout-config", { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : null))
            .then((config) => {
                if (config && (config.shippingFee === null || (Number.isSafeInteger(config.shippingFee) && config.shippingFee >= 0)))
                    setFee(config.shippingFee);
            })
            .catch(() => {});
        return () => controller.abort();
    }, [enabled]);

    const submit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pending.current || receipt || !items.length) return;
        const form = new FormData(event.currentTarget);
        const customer = Object.fromEntries(["name", "phone", "email", "city", "ward", "address"].map((key) => [key, String(form.get(key) ?? "").trim()]));
        const payload = { customer, notes: String(form.get("notes") ?? "").trim(), items, website: String(form.get("website") ?? "") };
        const signature = JSON.stringify(payload);
        pending.current = true;
        setSending(true);
        setError("");
        try {
            if (attempt.current.signature !== signature) attempt.current = { signature, id: crypto.randomUUID() };
            const response = await fetch("/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...payload, checkoutId: attempt.current.id }),
                signal: AbortSignal.timeout(15000),
            });
            if (!response.headers.get("Content-Type")?.includes("application/json")) throw new Error("Chưa kết nối được với cửa hàng. Vui lòng thử lại sau.");
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Chưa thể gửi đơn. Vui lòng thử lại.");
            setReceipt(result);
            onOrdered?.(payload.items);
        } catch (cause) {
            setError(
                cause instanceof Error && !(cause instanceof TypeError) && !(cause instanceof DOMException)
                    ? cause.message
                    : "Kết nối bị gián đoạn. Vui lòng thử lại với cùng thông tin để tránh gửi trùng đơn.",
            );
        } finally {
            pending.current = false;
            setSending(false);
        }
    };

    return { lines, subtotal, shipping, sending, error, receipt, submit };
}

export function OrderReceipt({ receipt, children }: { receipt: Receipt; children?: ReactNode }) {
    const receiptRef = useRef<HTMLDivElement>(null);
    useEffect(() => { receiptRef.current?.focus(); }, []);
    return (
        <div ref={receiptRef} tabIndex={-1} className={styles.receipt} role="status">
            <p className={styles.receiptId}>Đơn hàng {receipt.orderNumber}</p>
            <p>Đơn hàng đã được ghi nhận. Cửa hàng sẽ liên hệ qua số điện thoại của bạn để xác nhận trước khi giao.</p>
            <p>
                <strong>{receipt.total === null ? "Tiền hàng" : "Thanh toán khi nhận hàng"}: {formatPrice(receipt.total ?? receipt.subtotal)}</strong>
                {receipt.shippingFee === null && <><br />Phí giao hàng sẽ được xác nhận qua điện thoại.</>}
            </p>
            {children}
        </div>
    );
}

export function OrderForm({ order, informationId }: { order: ReturnType<typeof useOrder>; informationId: string }) {
    const { shipping, lines, subtotal, sending, error, submit } = order;
    const titleId = `${informationId}-title`;
    return (
        <form action="/api/orders" method="post" aria-labelledby={titleId} onSubmit={submit} className={styles.layout}>
            <fieldset id={informationId} disabled={sending} className={styles.form}>
                <legend id={titleId} className={styles.sectionTitle}>Thông tin giao hàng</legend>
                <div className={styles.fields}>
                    <label htmlFor={`${informationId}-name`} className={`${styles.field} ${styles.wide}`}>
                        Họ và tên *<input id={`${informationId}-name`} name="name" required autoComplete="name" minLength={2} maxLength={100} />
                    </label>
                    <div className={styles.field}>
                        <label htmlFor={`${informationId}-phone`}>Số điện thoại *</label>
                        <input
                            id={`${informationId}-phone`}
                            name="phone"
                            type="tel"
                            inputMode="tel"
                            required
                            autoComplete="tel"
                            pattern="(0|\+84)[0-9\s.\-]{9,14}"
                            maxLength={20}
                            aria-describedby={`${informationId}-phone-format`}
                        />
                        <span id={`${informationId}-phone-format`} className={styles.muted}>Bắt đầu bằng 0 hoặc +84.</span>
                    </div>
                    <label htmlFor={`${informationId}-email`} className={styles.field}>
                        Email (không bắt buộc)
                        <input id={`${informationId}-email`} name="email" type="email" autoComplete="email" maxLength={254} />
                    </label>
                    <label htmlFor={`${informationId}-city`} className={styles.field}>
                        Tỉnh / Thành phố *
                        <input id={`${informationId}-city`} name="city" required autoComplete="shipping address-level1" minLength={2} maxLength={100} />
                    </label>
                    <label htmlFor={`${informationId}-ward`} className={styles.field}>
                        Phường / Xã *
                        <input id={`${informationId}-ward`} name="ward" required autoComplete="shipping address-level2" minLength={2} maxLength={100} />
                    </label>
                    <label htmlFor={`${informationId}-address`} className={`${styles.field} ${styles.wide}`}>
                        Số nhà, tên đường *
                        <input id={`${informationId}-address`} name="address" required autoComplete="shipping street-address" minLength={5} maxLength={300} />
                    </label>
                    <label htmlFor={`${informationId}-notes`} className={`${styles.field} ${styles.wide}`}>
                        Ghi chú giao hàng (không bắt buộc)
                        <textarea id={`${informationId}-notes`} name="notes" maxLength={1000} />
                    </label>
                    <label hidden aria-hidden="true">
                        Website
                        <input name="website" tabIndex={-1} autoComplete="off" />
                    </label>
                </div>
                <div className={styles.payment}>
                    <RevealLine className="text-[color:var(--line)]" />
                    <RevealLine side="bottom" className="text-[color:var(--line)]" />
                    <h3>Thanh toán khi nhận hàng (COD)</h3>
                    <p className={styles.muted}>
                        Bạn thanh toán trực tiếp cho đơn vị giao hàng. Cửa hàng sẽ gọi xác nhận thông tin và phí giao hàng trước khi gửi đơn.
                    </p>
                </div>
            </fieldset>
            <aside className={styles.summary}>
                <h2 data-reveal-step={0}>Đơn hàng của bạn</h2>
                <dl>
                    {lines.map((line, index) => (
                        <div key={line.slug} data-reveal-step={index + 1} className={styles.summaryRow}>
                            <RevealLine side="bottom" className="text-foreground/15" />
                            <dt>
                                {line.product.name}
                                <br />
                                <span className={styles.muted}>{line.product.sizeLabel} × {line.quantity}</span>
                            </dt>
                            <dd className="whitespace-nowrap">{formatPrice(line.lineTotal)}</dd>
                        </div>
                    ))}
                    <div data-reveal-step={lines.length + 1} className={styles.summaryRow}>
                        <RevealLine side="bottom" className="text-foreground/15" />
                        <dt>Tạm tính</dt>
                        <dd className="whitespace-nowrap">{formatPrice(subtotal)}</dd>
                    </div>
                    <div data-reveal-step={lines.length + 2} className={styles.summaryRow}>
                        <RevealLine side="bottom" className="text-foreground/15" />
                        <dt>Giao hàng</dt>
                        <dd>{shipping === null ? "Cửa hàng xác nhận" : shipping === 0 ? "Miễn phí" : formatPrice(shipping)}</dd>
                    </div>
                    <div data-reveal-step={lines.length + 3} className={`${styles.summaryRow} ${styles.total}`}>
                        <RevealLine side="bottom" className="text-foreground/15" />
                        <dt>{shipping === null ? "Tổng tiền hàng" : "Tổng thanh toán"}</dt>
                        <dd className="whitespace-nowrap">{formatPrice(subtotal + (shipping ?? 0))}</dd>
                    </div>
                </dl>
                {error && <p role="alert" className={styles.error}>{error}</p>}
                <Button type="submit" fullWidth disabled={sending}>
                    {sending ? "Đang gửi đơn…" : <>Đặt hàng COD <LinkMarker /></>}
                </Button>
                <p className={styles.summaryNote}>
                    {shipping === null
                        ? "Chưa bao gồm phí giao hàng. Cửa hàng sẽ xác nhận khoản phí này với bạn trước khi gửi hàng."
                        : "Không cần thanh toán trước."}
                </p>
                <Link href="/thanh-toan/" data-transition-ignore onNavigate={openCartDrawer} aria-haspopup="dialog" aria-controls="cart-drawer" className={`${styles.textLink} ${styles.continue}`}>Chỉnh sửa giỏ hàng</Link>
            </aside>
        </form>
    );
}
