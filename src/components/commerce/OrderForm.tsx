"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { RevealLine } from "@/components/ui/EditorialReveal";
import { LinkMarker } from "@/components/ui/LinkMarker";
import { cartItemKey, formatPrice, getCartLines, type CartItem } from "@/lib/commerce";
import { getShipping, loadCheckoutConfig, type StorefrontCheckoutConfig } from "@/lib/checkout-config";
import { runCheckoutTurnstile } from "@/lib/checkout-turnstile";
import { openCartDrawer } from "./cart-drawer";
import { ShippingAddressFields } from "./ShippingAddressFields";
import styles from "./Commerce.module.css";

type Receipt = { orderNumber: string; subtotal: number; shippingFee: number | null; total: number | null };

export function useOrder(items: CartItem[], { enabled = true, onOrdered }: { enabled?: boolean; onOrdered?: (items: CartItem[]) => void } = {}) {
    const [config, setConfig] = useState<StorefrontCheckoutConfig | null>();
    const [configVersion, setConfigVersion] = useState(0);
    const [sending, setSending] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [error, setError] = useState("");
    const [receipt, setReceipt] = useState<Receipt | null>(null);
    const attempt = useRef({ signature: "", id: "" });
    const pending = useRef(false);
    const challengeContainer = useRef<HTMLDivElement>(null);
    const activeSubmission = useRef<AbortController>(null);
    const lines = getCartLines(items);
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const shipping = config?.enabled ? getShipping(subtotal, config) : null;
    const reloadConfig = () => {
        setConfig(undefined);
        setConfigVersion(current => current + 1);
    };

    useEffect(() => () => activeSubmission.current?.abort(), []);

    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        loadCheckoutConfig(controller.signal)
            .then(value => { if (!controller.signal.aborted) setConfig(value); })
            .catch(() => { if (!controller.signal.aborted) setConfig(null); });
        return () => controller.abort();
    }, [enabled, configVersion]);

    const submit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pending.current || receipt || !items.length || !config?.enabled) return;
        const form = new FormData(event.currentTarget);
        const customer = Object.fromEntries(["name", "phone", "email", "city", "ward", "address"].map((key) => [key, String(form.get(key) ?? "").trim()]));
        if (!customer.city || !customer.ward) {
            const missing = customer.city ? "ward" : "city";
            event.currentTarget.querySelector<HTMLButtonElement>(`[data-address-control="${missing}"]`)?.focus();
            setError("Vui lòng chọn tỉnh / thành phố và phường / xã / đặc khu.");
            return;
        }
        const payload = { customer, notes: String(form.get("notes") ?? "").trim(), items, website: String(form.get("website") ?? "") };
        const signature = JSON.stringify(payload);
        const controller = new AbortController();
        activeSubmission.current = controller;
        pending.current = true;
        setSending(true);
        setVerifying(true);
        setError("");
        try {
            const turnstileToken = await runCheckoutTurnstile(challengeContainer.current, config.turnstileSiteKey, controller.signal);
            controller.signal.throwIfAborted();
            setVerifying(false);
            if (attempt.current.signature !== signature) attempt.current = { signature, id: crypto.randomUUID() };
            const response = await fetch("/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...payload, checkoutId: attempt.current.id, quotedShippingFee: shipping, turnstileToken }),
                signal: AbortSignal.any([controller.signal, AbortSignal.timeout(18000)]),
            });
            if (!response.headers.get("Content-Type")?.includes("application/json")) throw new Error("Chưa kết nối được với cửa hàng. Vui lòng thử lại sau.");
            const result = await response.json();
            if (response.status === 409 && result.code === "shipping_changed") {
                if (result.checkoutConfig) setConfig(result.checkoutConfig);
                else reloadConfig();
            }
            if (!response.ok) throw new Error(result.error || "Chưa thể gửi đơn. Vui lòng thử lại.");
            setReceipt(result);
            onOrdered?.(payload.items);
        } catch (cause) {
            if (controller.signal.aborted) return;
            setError(
                cause instanceof Error && !(cause instanceof TypeError) && !(cause instanceof DOMException)
                    ? cause.message
                    : "Kết nối bị gián đoạn. Vui lòng thử lại với cùng thông tin để tránh gửi trùng đơn.",
            );
        } finally {
            activeSubmission.current = null;
            pending.current = false;
            if (!controller.signal.aborted) {
                setSending(false);
                setVerifying(false);
            }
        }
    };

    return { lines, subtotal, shipping, sending, verifying, challengeContainer, error, receipt, submit, config, reloadConfig };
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
    const { shipping, lines, subtotal, sending, verifying, challengeContainer, error, submit, config, reloadConfig } = order;
    const titleId = `${informationId}-title`;
    return (
        <form action="/api/orders" method="post" aria-labelledby={titleId} onSubmit={submit} className={styles.layout}>
            <fieldset id={informationId} disabled={sending} className={styles.form}>
                <legend id={titleId} className={`${styles.sectionTitle} ${styles.shippingTitle}`}>Thông tin giao hàng</legend>
                <div className={styles.fields}>
                    <label htmlFor={`${informationId}-name`} className={`${styles.field} ${styles.wide}`}>
                        <span>Họ và tên <span className={styles.requiredMark} aria-hidden="true">*</span></span>
                        <input id={`${informationId}-name`} name="name" required autoComplete="name" minLength={2} maxLength={100} />
                    </label>
                    <div className={styles.field}>
                        <label htmlFor={`${informationId}-phone`}>Số điện thoại <span className={styles.requiredMark} aria-hidden="true">*</span></label>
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
                    <ShippingAddressFields id={informationId} />
                    <label htmlFor={`${informationId}-address`} className={`${styles.field} ${styles.wide}`}>
                        <span>Số nhà, tên đường <span className={styles.requiredMark} aria-hidden="true">*</span></span>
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
                        <div key={cartItemKey(line)} data-reveal-step={index + 1} className={styles.summaryRow}>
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
                        <dd>{!config?.enabled ? "Chưa có phí" : shipping === null ? "Cửa hàng xác nhận" : shipping === 0 ? "Miễn phí" : formatPrice(shipping)}</dd>
                    </div>
                    <div data-reveal-step={lines.length + 3} className={`${styles.summaryRow} ${styles.total}`}>
                        <RevealLine side="bottom" className="text-foreground/15" />
                        <dt>{shipping === null ? "Tổng tiền hàng" : "Tổng thanh toán"}</dt>
                        <dd className="whitespace-nowrap">{formatPrice(subtotal + (shipping ?? 0))}</dd>
                    </div>
                </dl>
                {error && <p role="alert" className={styles.error}>{error}</p>}
                <Button type="submit" fullWidth disabled={sending || !config?.enabled}>
                    {verifying ? "Đang xác minh…" : sending ? "Đang gửi đơn…" : <>Đặt hàng COD <LinkMarker /></>}
                </Button>
                <div ref={challengeContainer} data-reveal-skip className={styles.checkoutChallenge} />
                {config === undefined && <p role="status" className={styles.summaryNote}>Đang tải thông tin giao hàng…</p>}
                {config === null && <p role="status" className={styles.summaryNote}>
                    Chưa tải được thông tin giao hàng. <button type="button" className={styles.textLink} onClick={reloadConfig}>Thử lại</button>
                </p>}
                {config?.enabled === false && <p role="status" className={styles.summaryNote}>
                    Cửa hàng đang tạm dừng nhận đơn COD. <Link href="/lien-he/" className={styles.textLink}>Liên hệ cửa hàng</Link>
                </p>}
                {config?.enabled && <p className={styles.summaryNote}>
                    {shipping === null ? "Chưa bao gồm phí giao hàng. Cửa hàng sẽ xác nhận khoản phí này với bạn trước khi gửi hàng." : "Không cần thanh toán trước."}
                </p>}
                <Link href="/thanh-toan/" data-transition-ignore onNavigate={openCartDrawer} aria-haspopup="dialog" aria-controls="cart-drawer" className={`${styles.textLink} ${styles.continue}`}>Chỉnh sửa giỏ hàng</Link>
            </aside>
        </form>
    );
}
