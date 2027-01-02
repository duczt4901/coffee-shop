"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type SubmitEvent } from "react";
import { ChevronDownIcon } from "@/components/ui/Chevron";
import { Button } from "@/components/ui/Button";
import { useButtonFeedback } from "@/components/ui/useButtonFeedback";
import { commerceEvent, measure, orderMeasurement } from "@/lib/analytics";
import { PHONE_HREF, ZALO_PHONE } from "@/data/contact";
import { deliveryLabels, policyEntries, policyVersion } from "@/data/sales-policy";
import { RevealLine } from "@/components/ui/EditorialReveal";
import { useToast } from "@/components/ui/Toast";
import { cartItemKey, formatPrice, getCartLines, normalizePhone, type CartItem, type CheckoutType } from "@/lib/commerce";
import { getShipping, loadCheckoutConfig, shippingPolicy, type StorefrontCheckoutConfig } from "@/lib/checkout-config";
import { CHECKOUT_CHALLENGE_ACTION } from "@/lib/checkout-challenge";
import { runTurnstile } from "@/lib/checkout-turnstile";
import type { Receipt } from "./OrderReceipt";
import { openCartDrawer } from "./cart-drawer";
import { Quantity } from "./Quantity";
import { ShippingAddressFields } from "./ShippingAddressFields";
import styles from "./Commerce.module.css";

type Outcome =
    | { state: "idle" }
    | { state: "sending"; retry: boolean }
    | { state: "failed"; error: string; review?: boolean; unavailable?: boolean }
    | { state: "unknown"; reference: string; mismatch?: boolean }
    | { state: "success"; receipt: Receipt; warning: string };

const deliveryInfo = policyEntries({ area: "Khu vực giao hàng", ...deliveryLabels });
const pendingKey = "lavuon-cod-pending";
const fingerprintKey = "lavuon-cod-fingerprint";
async function fingerprint(reference: string, payload: string) {
    const bytes = new TextEncoder().encode(reference + payload);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}
function clearPending() {
    localStorage.removeItem(pendingKey);
    localStorage.removeItem(fingerprintKey);
}
const previousCheckout = "giao dịch trước khi nâng cấp";

// Cutover only. Read old unresolved attempts without creating, replaying or deleting them.
async function priorOrder() {
    const pending = localStorage.getItem(pendingKey);
    if (pending || localStorage.getItem("lavuon-cod-reviewed") || !globalThis.indexedDB?.databases) return pending;
    if (!(await indexedDB.databases()).some(db => db.name === "lavuon-checkout")) return null;
    return new Promise<string | null>((resolve, reject) => {
        const request = indexedDB.open("lavuon-checkout");
        request.onupgradeneeded = () => request.transaction?.abort();
        request.onerror = request.onblocked = () => reject();
        request.onsuccess = () => {
            const db = request.result;
            try {
                const read = db.transaction("attempt").objectStore("attempt").get("current");
                read.onerror = () => reject();
                read.onsuccess = () => {
                    const value = read.result;
                    resolve(value?.uncertain || value?.confirmed || value?.before ? previousCheckout : null);
                };
            } catch { reject(); } finally { db.close(); }
        };
    });
}
const changed = "Đơn hàng đã thay đổi. Vui lòng kiểm tra lại sản phẩm và tổng tiền trước khi đặt.";
const storageError = "Không thể lưu mã giao dịch. Hãy cho phép lưu dữ liệu trên thiết bị hoặc liên hệ cửa hàng.";
const rejected = new Map([
    ["shipping_changed", 409], ["price_changed", 409], ["product_changed", 409], ["checkout_paused", 503],
    ["invalid_order", 400], ["challenge_failed", 403], ["challenge_unavailable", 503],
    ["rate_limited", 429], ["checkout_unavailable", 503],
]);

export function useOrder(items: CartItem[], { enabled = true, onOrdered, checkoutType = "cart", isCartCurrent }: {
    enabled?: boolean; onOrdered?: (items: CartItem[]) => boolean; checkoutType?: CheckoutType; isCartCurrent?: () => boolean;
} = {}) {
    const notify = useToast();
    const [config, setConfig] = useState<StorefrontCheckoutConfig | null>();
    const [configVersion, setConfigVersion] = useState(0);
    const { confirm: configLoaded, complete: configComplete, visible: configVisible } = useButtonFeedback();
    const priceFeedback = useButtonFeedback();
    const reviewFeedback = useButtonFeedback();
    const [outcome, setOutcome] = useState<Outcome>({ state: "idle" });
    const [prices, setPrices] = useState<Record<string, number>>({});
    const challengeContainer = useRef<HTMLDivElement>(null);
    const active = useRef<AbortController>(null);
    const lines = getCartLines(items).map(line => {
        const unitPrice = prices[cartItemKey(line)] ?? line.product.priceVnd;
        return { ...line, unitPrice, lineTotal: unitPrice * line.quantity };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const shipping = getShipping(subtotal, config ?? shippingPolicy);
    const version = JSON.stringify([checkoutType, items, subtotal, shipping, config?.freeShippingThreshold]);
    const current = useRef(version);
    useLayoutEffect(() => { current.current = version; }, [version]);
    useEffect(() => () => active.current?.abort(), []);
    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        loadCheckoutConfig(controller.signal).then(value => {
            if (controller.signal.aborted) return;
            setConfig(value);
            if (configVersion > 0 && value.enabled) configLoaded();
        }).catch(() => {
            if (controller.signal.aborted) return;
            setConfig(null);
            measure("checkout_error", { reason: "config", checkout_type: checkoutType });
        });
        priorOrder().then(reference => {
            if (!controller.signal.aborted && reference && !active.current) setOutcome({ state: "unknown", reference });
        }).catch(() => { if (!controller.signal.aborted) setOutcome({ state: "failed", error: storageError }); });
        return () => controller.abort();
    }, [enabled, configVersion, configLoaded, checkoutType]);

    const sending = outcome.state === "sending";
    const failed = outcome.state === "failed" ? outcome : null;
    const unresolved = outcome.state === "unknown" ? outcome.reference : "";
    const blocked = !!(failed?.review || failed?.unavailable || unresolved === previousCheckout);
    const reset = () => {
        setOutcome({ state: "idle" });
    };
    const fail = (error: string) => {
        setOutcome(unresolved ? { state: "unknown", reference: unresolved } : { state: "idle" });
        notify({ tone: "error", message: error });
    };
    const stillCurrent = () => version === current.current && (checkoutType === "buy_now" || (isCartCurrent?.() ?? true));
    async function acknowledge() {
        if (!unresolved) return;
        try {
            await navigator.locks.request("lavuon-cod", { ifAvailable: true }, lock => {
                if (!lock) return notify({ tone: "warning", message: "Một tab khác đang xử lý đơn hàng. Vui lòng kiểm tra tab đó." });
                const reference = localStorage.getItem(pendingKey);
                if (reference && reference !== unresolved) return setOutcome({ state: "unknown", reference });
                if (unresolved === previousCheckout) localStorage.setItem("lavuon-cod-reviewed", "1");
                else clearPending();
                reset();
                reviewFeedback.confirm();
            });
        } catch { notify({ tone: "error", message: storageError }); }
    }

    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!enabled || active.current || sending || blocked || outcome.state === "success" || !lines.length || !config?.enabled) return;
        measure("checkout_submit", { attempt: unresolved ? "retry" : "initial", checkout_type: checkoutType });
        const form = new FormData(event.currentTarget);
        const customer = Object.fromEntries(["name", "phone", "email", "city", "ward", "address"].map(key => [key, String(form.get(key) ?? "").trim()]));
        if (!customer.city || !customer.ward) {
            measure("checkout_error", { reason: "missing_address", checkout_type: checkoutType });
            const missing = customer.city ? "ward" : "city";
            event.currentTarget.querySelector<HTMLButtonElement>(`[data-address-control="${missing}"]`)?.focus();
            return fail("Vui lòng chọn tỉnh / thành phố và phường / xã / đặc khu.");
        }
        customer.phone = normalizePhone(customer.phone);
        if (!/^0[35789]\d{8}$/.test(customer.phone)) {
            measure("checkout_error", { reason: "invalid_phone", checkout_type: checkoutType });
            event.currentTarget.querySelector<HTMLInputElement>('[name="phone"]')?.focus();
            return fail("Vui lòng nhập số di động Việt Nam hợp lệ.");
        }
        const controller = new AbortController();
        active.current = controller;
        priceFeedback.reset();
        reviewFeedback.reset();
        setOutcome({ state: "sending", retry: !!unresolved });
        const itemsSent = lines.map(({slug, variationId, quantity}) => ({ slug, variationId, quantity }));
        const displayed = lines.map(line => ({ price: line.unitPrice, size: line.product.sizeLabel }));
        let dispatched = "";
        try {
            await navigator.locks.request("lavuon-cod", { ifAvailable: true }, async lock => {
                if (!lock) return fail("Một tab khác đang xử lý đơn hàng. Vui lòng kiểm tra tab đó.");
                const pending = await priorOrder();
                if (pending !== (unresolved || null) && (pending || unresolved)) {
                    return pending ? setOutcome({ state: "unknown", reference: pending }) : fail(changed);
                }
                const reference = pending || crypto.randomUUID();
                const payload = { customer, items: itemsSent, displayed, shippingFee: shipping,
                    notes: String(form.get("notes") ?? "").trim(), website: String(form.get("website") ?? "") };
                // Preserve pending cart signatures and never retry a direct order as a cart purchase.
                const signature = await fingerprint(reference, JSON.stringify(checkoutType === "buy_now" ? [checkoutType, payload] : payload));
                if (pending && localStorage.getItem(fingerprintKey) !== signature) {
                    return setOutcome({ state: "unknown", reference, mismatch: true });
                }
                if (!stillCurrent()) return fail(changed);
                const turnstileToken = challengeContainer.current && await runTurnstile(
                    challengeContainer.current, config.turnstileSiteKey, controller.signal, CHECKOUT_CHALLENGE_ACTION,
                ).catch(() => undefined);
                if (!turnstileToken) {
                    measure("checkout_error", { reason: "verification", checkout_type: checkoutType });
                    return fail("Chưa xác minh được lượt đặt hàng. Vui lòng thử lại.");
                }
                controller.signal.throwIfAborted();
                if (!stillCurrent()) return fail(changed);
                const body = JSON.stringify({ reference, ...payload, analytics: orderMeasurement(config.purchaseMeasurementId, checkoutType), shippingThreshold: config.freeShippingThreshold ?? undefined,
                    policyAcceptance: { terms: true, privacy: true, version: policyVersion }, turnstileToken });
                if (!pending) {
                    localStorage.setItem(fingerprintKey, signature);
                    localStorage.setItem(pendingKey, reference);
                }
                dispatched = reference;
                const response = await fetch("/api/orders", {
                    method: "POST", headers: { "Content-Type": "application/json" }, body,
                    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
                });
                const status = response.status;
                const result = await response.json();
                if (pending && status !== 202) return setOutcome({ state: "unknown", reference });
                if (status === 409 && result?.code === "reference_conflict") {
                    return setOutcome({ state: "unknown", reference, mismatch: true });
                }
                if (rejected.get(result?.code) === status) {
                    measure("checkout_error", { reason: result.code, checkout_type: checkoutType });
                    clearPending();
                    dispatched = "";
                    if (!stillCurrent()) return fail(changed);
                    const review = result.code === "price_changed";
                    if (review && Array.isArray(result.prices) && result.prices.length === lines.length &&
                        result.prices.every((n: number) => Number.isSafeInteger(n) && n > 0)) {
                        setPrices(Object.fromEntries(lines.map((line, i) => [cartItemKey(line), result.prices[i]])));
                    } else if (review) return fail("Vui lòng tải lại trang để kiểm tra giá.");
                    if (result.code === "shipping_changed" && result.policy) setConfig({ ...config, ...result.policy });
                    if (result.code === "checkout_paused") setConfig({ ...config, enabled: false });
                    const error = result.error || "Chưa thể gửi đơn. Vui lòng thử lại.";
                    const unavailable = result.code === "product_changed";
                    if (!review && !unavailable) return fail(error);
                    return setOutcome({ state: "failed", error, review, unavailable });
                }
                if (status !== 202 || result?.accepted !== true || result.reference !== reference) {
                    measure("checkout_error", { reason: "unconfirmed", checkout_type: checkoutType });
                    return setOutcome({ state: "unknown", reference });
                }
                let warning = checkoutType === "buy_now"
                    ? "Đơn đã được ghi nhận. Vui lòng tra cứu mã đơn trước khi đặt lại."
                    : "Đơn đã được ghi nhận. Vui lòng kiểm tra lại giỏ hàng trước khi mua tiếp.";
                try {
                    if (checkoutType === "buy_now" || (stillCurrent() && onOrdered?.(itemsSent) !== false)) {
                        clearPending();
                        warning = "";
                    }
                } catch { /* Preserve the receipt even if cart storage fails. */ }
                const orderNumber = /^\d{10,}$/.test(result.orderNumber) ? result.orderNumber : undefined;
                setOutcome({ state: "success", receipt: { orderNumber, subtotal, shipping, items: lines, zalo: result.zalo }, warning });
                commerceEvent("order_accepted", lines, { payment_type: "COD", checkout_type: checkoutType });
            });
        } catch {
            measure("checkout_error", { reason: dispatched ? "unknown" : "storage", checkout_type: checkoutType });
            if (dispatched) setOutcome({ state: "unknown", reference: dispatched });
            else fail(storageError);
        } finally {
            active.current = null;
        }
    }

    return { checkoutType, lines, subtotal, shipping, sending, challengeContainer, submit, config, blocked, unresolved, acknowledge,
        mismatch: outcome.state === "unknown" && outcome.mismatch,
        error: failed?.error ?? "", needsReview: failed?.review, unavailable: failed?.unavailable,
        priceFeedback, reviewFeedback, configComplete, configVisible,
        retryingOrder: outcome.state === "sending" && outcome.retry,
        retrying: configVersion > 0 && config === undefined,
        accept: () => { reset(); priceFeedback.confirm(); },
        receipt: outcome.state === "success" ? outcome.receipt : null,
        warning: outcome.state === "success" ? outcome.warning : "",
        reloadConfig: () => { setConfig(undefined); setConfigVersion(n => n + 1); } };
}

// Let phone users see the fields and totals immediately, including after a failed config request.
function prepareFormReveal(form: HTMLFormElement | null) {
    if (form && window.matchMedia("(width < 48rem)").matches) form.setAttribute("data-reveal-skip", "");
}

export function OrderForm({ order, informationId, hidden }: { order: ReturnType<typeof useOrder>; informationId: string; hidden?: boolean }) {
    const { shipping, lines, subtotal, sending, challengeContainer, error, submit, config, reloadConfig } = order;
    const [editing, setEditing] = useState(false);
    const direct = order.checkoutType === "buy_now";
    const { freeShippingThreshold, shippingFee } = config ?? shippingPolicy;
    const titleId = `${informationId}-title`;
    const isRetry = !!order.unresolved || order.retryingOrder;
    const submitLabel = isRetry ? "Gửi lại yêu cầu" : "Đặt hàng";
    const consentId = `${informationId}-consent`;
    const retryConfig = (config === null || order.retrying || order.configVisible) && (
        <Button inline className={styles.textLink} onClick={reloadConfig} disabled={config !== null}
            feedback={{ icon: "retry", pending: order.retrying, complete: order.configComplete, successLabel: "Đã tải" }}>
            {order.retrying ? "Đang tải…" : "Thử lại"}
        </Button>
    );
    return (
        <form ref={prepareFormReveal} action="/api/orders" method="post" aria-labelledby={titleId} onSubmit={submit} className={styles.layout} hidden={hidden}>
            <fieldset id={informationId} data-reveal-wrap disabled={sending} className={styles.form}>
                <legend id={titleId} data-reveal="block" className={`${styles.sectionTitle} ${styles.shippingTitle}`}>Thông tin giao hàng</legend>
                {retryConfig && <p data-reveal-skip className={styles.configNotice}>
                    {config === null && "Chưa thể nhận đơn. Vui lòng thử lại trước khi điền thông tin giao hàng. "}
                    {retryConfig}
                </p>}
                {config?.enabled === false && <p data-reveal-skip className={styles.configNotice}>
                    Cửa hàng đang tạm dừng nhận đơn COD. <Link href="/lien-he/?chu-de=don-hang#footer-consultation-title" className={styles.textLink}>Liên hệ cửa hàng</Link>
                </p>}
                <div className={styles.fields}>
                    <label data-reveal="block" htmlFor={`${informationId}-name`} className={`${styles.field} ${styles.wide}`}>
                        <span>Họ và tên <span className={styles.requiredMark} aria-hidden="true">*</span></span>
                        <input id={`${informationId}-name`} name="name" required autoComplete="name" minLength={2} maxLength={100} />
                    </label>
                    <div data-reveal="block" className={styles.field}>
                        <label htmlFor={`${informationId}-phone`}>Số điện thoại <span className={styles.requiredMark} aria-hidden="true">*</span></label>
                        <input
                            id={`${informationId}-phone`}
                            name="phone"
                            type="tel"
                            inputMode="tel"
                            required
                            autoComplete="tel"
                            maxLength={20}
                        />
                    </div>
                    <label data-reveal="block" htmlFor={`${informationId}-email`} className={styles.field}>
                        Email (không bắt buộc)
                        <input id={`${informationId}-email`} name="email" type="email" autoComplete="email" maxLength={254} />
                    </label>
                    <ShippingAddressFields id={informationId} active={!hidden} checkoutType={order.checkoutType} />
                    <label data-reveal="block" htmlFor={`${informationId}-address`} className={`${styles.field} ${styles.wide}`}>
                        <span>Số nhà, tên đường <span className={styles.requiredMark} aria-hidden="true">*</span></span>
                        <input id={`${informationId}-address`} name="address" required autoComplete="shipping street-address" minLength={5} maxLength={300} />
                    </label>
                    <label data-reveal="block" htmlFor={`${informationId}-notes`} className={`${styles.field} ${styles.wide}`}>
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
                    <h3><span>Thanh toán khi nhận hàng (COD)</span></h3>
                    <p className={styles.muted}>
                        Cửa hàng sẽ kiểm tra tồn kho và gọi xác nhận giá, phí giao hàng, thời gian giao và tổng tiền. Bạn thanh toán khi nhận hàng.
                    </p>
                    {deliveryInfo.entries.map(([label, value]) => (
                        <p key={label} className={styles.muted}>{label} · {value}</p>
                    ))}
                    {deliveryInfo.missing.length > 0 && <p className={styles.muted}>
                        Gọi <a href={PHONE_HREF} className={styles.textLink}>{ZALO_PHONE}</a> để hỏi thêm về giao hàng, thuế và phí.
                    </p>}
                    <RevealLine side="bottom" className="text-[color:var(--line)]" />
                </div>
                <p className={styles.privacyNotice} data-reveal-skip>
                    Là Vườn dùng thông tin để xử lý đơn, giao hàng và hỗ trợ sau mua. Xem{" "}
                    <a href="/bao-mat/" target="_blank" rel="noopener noreferrer">cách sử dụng, chia sẻ và thời hạn lưu dữ liệu</a>.
                </p>
            </fieldset>
            <aside data-reveal-wrap className={styles.summary}>
                <h2>Đơn hàng của bạn</h2>
                {direct ? (
                    <button type="button" disabled={sending || order.unavailable} className={styles.editCart}
                        aria-expanded={editing} onClick={() => setEditing(value => !value)}>
                        <ChevronDownIcon />{editing ? "Xong" : "Chỉnh sửa sản phẩm"}
                    </button>
                ) : (
                    <button type="button" disabled={sending} onClick={event => openCartDrawer(event, event.currentTarget)}
                        aria-haspopup="dialog" aria-controls="cart-drawer" className={styles.editCart}>
                        <ChevronDownIcon />Chỉnh sửa giỏ hàng
                    </button>
                )}
                <dl>
                    {lines.map((line, index) => (
                        <div key={cartItemKey(line)} data-reveal-wrap className={styles.summaryRow}>
                            {index === 0 && <RevealLine side="top" className="text-foreground/15" />}
                            {index === lines.length - 1 && <RevealLine side="bottom" className="text-foreground/15" />}
                            <dt>
                                {line.product.name}
                                <br />
                                <span className={styles.muted}>{line.product.sizeLabel} × {line.quantity}</span>
                                {direct && editing && (
                                    <div data-reveal-skip className={styles.directQuantity}>
                                        <Quantity value={line.quantity} disabled={sending || order.unavailable} onChange={quantity => {
                                            const url = new URL(window.location.href);
                                            url.searchParams.set("qty", String(quantity));
                                            window.history.replaceState(null, "", url);
                                        }} />
                                    </div>
                                )}
                            </dt>
                            <dd className="whitespace-nowrap">{formatPrice(line.lineTotal)}</dd>
                        </div>
                    ))}
                    <div data-reveal-wrap className={styles.summaryRow}>
                        <RevealLine side="bottom" className="text-foreground/15" />
                        <dt>Tạm tính</dt>
                        <dd className="whitespace-nowrap">{formatPrice(subtotal)}</dd>
                    </div>
                    <div data-reveal-wrap className={styles.summaryRow}>
                        <RevealLine side="bottom" className="text-foreground/15" />
                        <dt>
                            Phí giao hàng
                            {freeShippingThreshold !== null && freeShippingThreshold > 0 && (
                                <small className={styles.feeNote}>
                                    Miễn phí giao hàng cho đơn từ{" "}
                                    <span className="whitespace-nowrap">{formatPrice(freeShippingThreshold)}</span>
                                </small>
                            )}
                        </dt>
                        <dd>
                            <span role="status">
                                {shipping === 0 && shippingFee !== null && shippingFee > 0 && (
                                    <s className={`${styles.feeNote} whitespace-nowrap`} aria-hidden="true">{formatPrice(shippingFee)}</s>
                                )}
                                {shipping === null ? "Cửa hàng xác nhận"
                                    : <span className="whitespace-nowrap">{shipping === 0 ? "Miễn phí" : formatPrice(shipping)}</span>}
                            </span>
                        </dd>
                    </div>
                    <div data-reveal-wrap className={`${styles.summaryRow} ${styles.total}`}>
                        <RevealLine side="bottom" className="text-foreground/15" />
                        <dt>{config ? "Tổng tiền" : "Tổng dự kiến"}{shipping === null && <small className={styles.feeNote}>Chưa gồm phí giao hàng</small>}</dt>
                        <dd className="whitespace-nowrap">{formatPrice(subtotal + (shipping ?? 0))}</dd>
                    </div>
                </dl>
                {config === undefined && !order.retrying && <p className={styles.summaryNote} role="status" data-reveal-skip>Đang tải thông tin đặt hàng…</p>}
                {retryConfig && <p className={styles.summaryNote} role="status" data-reveal-skip>
                    {config === null && "Chưa xác nhận được phí giao hàng. "}
                    {retryConfig}
                </p>}
                {error && <p role="alert" className={styles.error}>{error}</p>}
                {(order.needsReview || order.priceFeedback?.visible) && (
                    <Button inline className={styles.textLink} onClick={order.accept} disabled={!order.needsReview} aria-live="polite"
                        feedback={{ icon: "price", complete: order.priceFeedback.complete, successLabel: "Đã xác nhận giá mới" }}>
                        Tôi đồng ý với giá mới
                    </Button>
                )}
                {order.unavailable && <p className={styles.summaryNote}>
                    <button type="button" className={styles.textLink} onClick={() => window.location.reload()}>Tải lại giá và tồn kho</button>
                    {" · "}<Link href="/lien-he/?chu-de=don-hang#footer-consultation-title" className={styles.textLink}>Liên hệ cửa hàng</Link>
                </p>}
                {(order.unresolved || order.reviewFeedback?.visible) && <div className={order.unresolved ? styles.error : styles.summaryNote}>
                    {order.unresolved && <div role="alert">
                        <p>{order.unresolved === previousCheckout
                            ? "Thiết bị còn một giao dịch từ phiên bản cũ. Hãy kiểm tra với cửa hàng trước khi đặt thêm."
                            : <>Chưa rõ kết quả lần gửi đơn trước. {order.mismatch
                                ? "Thông tin đã thay đổi. Hãy liên hệ cửa hàng trước khi đặt thêm."
                                : "Bạn có thể gửi lại với thông tin như lần trước hoặc liên hệ cửa hàng để kiểm tra."}</>}</p>
                        <Link href="/lien-he/?chu-de=don-hang#footer-consultation-title" className={styles.textLink}>Liên hệ kiểm tra đơn</Link>
                    </div>}
                    <Button inline className={styles.textLink} onClick={order.acknowledge} disabled={!order.unresolved} aria-live="polite"
                        feedback={{ icon: "review", complete: order.reviewFeedback.complete, successLabel: "Đã ghi nhận đối soát" }}>
                        Tôi đã đối soát với cửa hàng
                    </Button>
                </div>}
                <Button type="submit" dark fullWidth aria-describedby={consentId} disabled={sending || !config?.enabled || order.blocked}
                    feedback={{ icon: isRetry ? "retry" : "package", pending: sending, successLabel: "Đã nhận yêu cầu" }}>
                    {sending ? "Đang gửi đơn…" : submitLabel}
                </Button>
                <p id={consentId} className={styles.consentNotice} data-reveal-skip>
                    Khi bấm “{submitLabel}”, bạn đồng ý với <a href="/chinh-sach/" target="_blank" rel="noopener noreferrer">điều kiện mua hàng</a> và
                    cho phép Là Vườn xử lý dữ liệu đơn hàng theo <a href="/bao-mat/" target="_blank" rel="noopener noreferrer">chính sách bảo mật</a>.
                </p>
                <div ref={challengeContainer} data-reveal-skip data-turnstile-slot />
                {config?.enabled === false && <p role="status" className={styles.summaryNote} data-reveal-skip>
                    Cửa hàng đang tạm dừng nhận đơn COD. <Link href="/lien-he/?chu-de=don-hang#footer-consultation-title" className={styles.textLink}>Liên hệ cửa hàng</Link>
                </p>}
            </aside>
        </form>
    );
}
