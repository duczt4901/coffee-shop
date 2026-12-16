"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { RevealLine } from "@/components/ui/EditorialReveal";
import { LinkMarker } from "@/components/ui/LinkMarker";
import { cartItemKey, formatPrice, getCartLines, normalizePhone, type CartItem } from "@/lib/commerce";
import { acknowledgeAttempt, changedMessage, startAttempt, storageMessage, uncertainMessage, withCheckoutLock, type CartRepair } from "@/lib/checkout-attempt";
import { getShipping, loadCheckoutConfig, type StorefrontCheckoutConfig } from "@/lib/checkout-config";
import { runCheckoutTurnstile } from "@/lib/checkout-turnstile";
import { openCartDrawer } from "./cart-drawer";
import { ShippingAddressFields } from "./ShippingAddressFields";
import styles from "./Commerce.module.css";

type Receipt = { orderNumber: string; subtotal: number; shippingFee: number | null; total: number | null };

// All other responses, including unrecognized gateway errors, require reconciliation.
const rejectedStatus = new Map([
    ["shipping_changed", 409], ["price_changed", 409], ["product_changed", 409], ["checkout_paused", 503],
    ["invalid_order", 400], ["challenge_failed", 403], ["challenge_unavailable", 503],
    ["rate_limited", 429], ["checkout_unavailable", 503],
]);

function validReceipt(value: Receipt | null): value is Receipt {
    const money = (n: unknown) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
    return !!value && typeof value.orderNumber === "string" && !!value.orderNumber.trim() && money(value.subtotal)
        && (value.shippingFee === null ? value.total === null :
            money(value.shippingFee) && money(value.total) && value.total === value.subtotal + value.shippingFee);
}

export function useOrder(items: CartItem[], {
    enabled = true,
    onOrdered,
    selection,
    isCartCurrent,
}: { enabled?: boolean; onOrdered?: (items: CartItem[]) => CartRepair | undefined; selection?: string; isCartCurrent?: () => boolean } = {}) {
    const [config, setConfig] = useState<StorefrontCheckoutConfig | null>();
    const [configVersion, setConfigVersion] = useState(0);
    const [sending, setSending] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [error, setError] = useState("");
    const [receipt, setReceipt] = useState<Receipt | null>(null);
    const [previousSelection, setPreviousSelection] = useState(selection);
    const [unresolved, setUnresolved] = useState("");
    const [warning, setWarning] = useState("");
    const [prices, setPrices] = useState<Record<string, number>>({});
    const [review, setReview] = useState("");
    const [unavailable, setUnavailable] = useState("");
    const pending = useRef(false);
    const challengeContainer = useRef<HTMLDivElement>(null);
    const activeSubmission = useRef<AbortController>(null);
    const lines = getCartLines(items).map(line => {
        const price = prices[cartItemKey(line)] ?? line.product.priceVnd;
        return { ...line, unitPrice: price, lineTotal: line.quantity * price };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const shipping = config?.enabled ? getShipping(subtotal, config) : null;
    const version = JSON.stringify([selection, items, subtotal, shipping]);
    const currentVersion = useRef(version);
    useLayoutEffect(() => { currentVersion.current = version; }, [version]);
    const blocked = review === version || unavailable === version;
    if (selection !== previousSelection) {
        setPreviousSelection(selection);
        setError("");
        setReceipt(null);
    }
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
        if (pending.current || receipt || blocked || !items.length || !config?.enabled) return;
        const form = new FormData(event.currentTarget);
        const customer = Object.fromEntries(["name", "phone", "email", "city", "ward", "address"].map((key) => [key, String(form.get(key) ?? "").trim()]));
        if (!customer.city || !customer.ward) {
            const missing = customer.city ? "ward" : "city";
            event.currentTarget.querySelector<HTMLButtonElement>(`[data-address-control="${missing}"]`)?.focus();
            setError("Vui lòng chọn tỉnh / thành phố và phường / xã / đặc khu.");
            return;
        }
        customer.phone = normalizePhone(customer.phone);
        if (!/^0[35789]\d{8}$/.test(customer.phone)) {
            event.currentTarget.querySelector<HTMLInputElement>('[name="phone"]')?.focus();
            setError("Vui lòng nhập số di động Việt Nam hợp lệ.");
            return;
        }
        const sorted = [...lines].sort((a, b) => cartItemKey(a) < cartItemKey(b) ? -1 : 1);
        const ordered = sorted.map(({slug, variationId, quantity}) => ({ slug, variationId, quantity }));
        const payload = { customer, notes: String(form.get("notes") ?? "").trim(), items: ordered, website: String(form.get("website") ?? "") };
        const quotedUnitPrices = sorted.map(line => line.unitPrice);
        const quotedSizeLabels = sorted.map(line => line.product.sizeLabel);
        const stillCurrent = () => version === currentVersion.current && (isCartCurrent?.() ?? true);
        const controller = new AbortController();
        activeSubmission.current = controller;
        pending.current = true;
        setSending(true);
        setVerifying(true);
        setError("");
        setUnresolved("");
        let dispatched = "";
        try {
            await withCheckoutLock(async () => {
                if (!stillCurrent()) throw new Error(changedMessage);
                const turnstileToken = await runCheckoutTurnstile(challengeContainer.current, config.turnstileSiteKey, controller.signal);
                controller.signal.throwIfAborted();
                setVerifying(false);
                if (!stillCurrent()) throw new Error(changedMessage);
                const quote = { subtotal, shippingFee: shipping };
                const attempt = await startAttempt(JSON.stringify(payload), quote);
                if (attempt.unresolved !== undefined) {
                    setUnresolved(attempt.unresolved);
                    setError(attempt.confirmed ? "Đơn trước đã được ghi nhận khi giỏ hàng thay đổi. Vui lòng kiểm tra trước khi mua thêm." : uncertainMessage);
                    return;
                }
                if (!stillCurrent() || controller.signal.aborted) {
                    await attempt.rejected();
                    throw new Error(changedMessage);
                }
                dispatched = attempt.id;
                const response = await fetch("/api/orders", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ...payload, checkoutId: attempt.id, quotedUnitPrices, quotedSizeLabels, quotedShippingFee: shipping, turnstileToken }),
                    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(18000)]),
                });
                if (response.status === 200) await attempt.replayed();
                const result = await response.json();
                if (!response.ok) {
                    const code = result?.code;
                    if (rejectedStatus.get(code) !== response.status) {
                        setUnresolved(attempt.id);
                        setError(uncertainMessage);
                        return;
                    }
                    const resolved = await attempt.rejected();
                    if (!stillCurrent()) throw new Error(changedMessage);
                    if (code === "shipping_changed") {
                        if (result.checkoutConfig) setConfig(result.checkoutConfig);
                        else reloadConfig();
                    }
                    if (code === "checkout_paused") setConfig({ ...config, enabled: false });
                    if (!resolved) {
                        setUnresolved(attempt.id);
                        setError(uncertainMessage);
                        return;
                    }
                    const updated = result.quotedUnitPrices;
                    if (code === "price_changed" && Array.isArray(updated) && updated.length === ordered.length &&
                        updated.every(n => Number.isSafeInteger(n) && n >= 0) && updated.some((n,i) => n !== quotedUnitPrices[i])) {
                        setPrices(Object.fromEntries(ordered.map((item, i) => [cartItemKey(item), updated[i]])));
                        const nextSubtotal = ordered.reduce((sum, item, i) => sum + item.quantity * updated[i], 0);
                        setReview(JSON.stringify([selection, items, nextSubtotal, getShipping(nextSubtotal, config)]));
                        setError("Giá sản phẩm vừa thay đổi. Vui lòng kiểm tra lại tổng tiền mới.");
                    } else {
                        if (code === "product_changed" || code === "price_changed") setUnavailable(version);
                        setError(typeof result.error === "string" ? result.error : "Chưa thể gửi đơn. Vui lòng thử lại.");
                    }
                    return;
                }
                const expected = response.status === 200 ? attempt.quotes : [quote];
                if (![200, 201].includes(response.status) || !validReceipt(result)
                    || !expected.some(q => result.subtotal === q.subtotal && result.shippingFee === q.shippingFee)) {
                    throw new Error(uncertainMessage);
                }
                // A confirmed transaction stays confirmed even when local cleanup fails.
                setReceipt(result);
                try {
                    const unchanged = stillCurrent();
                    const repair = unchanged ? onOrdered?.(ordered) : undefined;
                    if (!unchanged) setWarning("Đơn trên đã được ghi nhận theo lựa chọn lúc gửi. Giỏ hàng đã thay đổi, vui lòng kiểm tra trước khi mua tiếp.");
                    if (repair) setWarning("Đơn đã được ghi nhận. Hãy tải lại trang để đồng bộ giỏ hàng trước khi mua tiếp.");
                    await attempt.completed(repair, !unchanged);
                } catch {
                    setWarning("Đơn đã được ghi nhận. Chưa đồng bộ được giỏ hàng, vui lòng kiểm tra trước khi mua tiếp.");
                }
            });
        } catch (cause) {
            if (controller.signal.aborted) return;
            if (cause instanceof Error && cause.message === changedMessage) setError(changedMessage);
            else if (dispatched) {
                setUnresolved(dispatched);
                setError(uncertainMessage);
            } else {
                setError(cause instanceof Error && !(cause instanceof TypeError) && !(cause instanceof DOMException) ? cause.message : storageMessage);
            }
        } finally {
            activeSubmission.current = null;
            pending.current = false;
            if (!controller.signal.aborted) {
                setSending(false);
                setVerifying(false);
            }
        }
    };

    async function acknowledge() {
        try {
            await acknowledgeAttempt(unresolved);
            setUnresolved("");
            setError("");
        } catch { setError(storageMessage); }
    }
    return { lines, subtotal, shipping, sending, verifying, challengeContainer, error, receipt, submit, config, reloadConfig,
        warning, unresolved, acknowledge, blocked, needsReview: review === version, accept: () => { setReview(""); setError(""); }, unavailable: unavailable === version };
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

export function OrderForm({ order, informationId, hidden }: { order: ReturnType<typeof useOrder>; informationId: string; hidden?: boolean }) {
    const { shipping, lines, subtotal, sending, verifying, challengeContainer, error, submit, config, reloadConfig } = order;
    const titleId = `${informationId}-title`;
    return (
        <form action="/api/orders" method="post" aria-labelledby={titleId} onSubmit={submit} className={styles.layout} hidden={hidden}>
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
                            maxLength={20}
                            aria-describedby={`${informationId}-phone-format`}
                        />
                        <span id={`${informationId}-phone-format`} className={styles.muted}>Số di động Việt Nam, bắt đầu bằng 0 hoặc +84.</span>
                    </div>
                    <label htmlFor={`${informationId}-email`} className={styles.field}>
                        Email (không bắt buộc)
                        <input id={`${informationId}-email`} name="email" type="email" autoComplete="email" maxLength={254} />
                    </label>
                    <ShippingAddressFields id={informationId} active={!hidden} />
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
                {order.needsReview && <button type="button" className={styles.textLink} onClick={order.accept}>Tôi đồng ý với giá mới</button>}
                {order.unavailable && <p className={styles.summaryNote}>
                    <button type="button" className={styles.textLink} onClick={() => window.location.reload()}>Tải lại giá và tồn kho</button>
                    {" · "}<Link href="/lien-he/" className={styles.textLink}>Liên hệ cửa hàng</Link>
                </p>}
                {order.unresolved && <p className={styles.summaryNote}>
                    <Link href="/lien-he/" className={styles.textLink}>Liên hệ kiểm tra đơn</Link>{" · "}
                    <button type="button" className={styles.textLink} disabled={sending} onClick={order.acknowledge}>Tôi đã đối soát với cửa hàng và muốn đặt đơn mới</button>
                </p>}
                <Button type="submit" fullWidth disabled={sending || !config?.enabled || order.blocked}>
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
                {!sending && <Link href="/thanh-toan/" data-transition-ignore onNavigate={openCartDrawer} aria-haspopup="dialog" aria-controls="cart-drawer" className={`${styles.textLink} ${styles.continue}`}>Chỉnh sửa giỏ hàng</Link>}
            </aside>
        </form>
    );
}
