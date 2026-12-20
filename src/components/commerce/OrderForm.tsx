"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { RevealLine } from "@/components/ui/EditorialReveal";
import { LinkMarker } from "@/components/ui/LinkMarker";
import { cartItemKey, formatPrice, getCartLines, normalizePhone, type CartItem } from "@/lib/commerce";
import { getShipping, loadCheckoutConfig, type StorefrontCheckoutConfig } from "@/lib/checkout-config";
import { prepareCheckoutTurnstile } from "@/lib/checkout-turnstile";
import { mark, type ReportStep, type Timeline } from "@/lib/order-progress";
import { getSmoothScroll } from "@/lib/smooth-scroll";
import { OrderProgress } from "./OrderProgress";
import { openCartDrawer } from "./cart-drawer";
import { ShippingAddressFields } from "./ShippingAddressFields";
import styles from "./Commerce.module.css";

type Receipt = { reference: string; subtotal: number };
type Outcome =
    | { state: "idle" | "sending" }
    | { state: "failed"; error: string; review?: boolean; unavailable?: boolean }
    | { state: "unknown"; reference: string; mismatch?: boolean }
    | { state: "success"; receipt: Receipt; warning: string };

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
const changed = "Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại sản phẩm và tổng tiền trước khi đặt.";
const storageError = "Không thể lưu mã giao dịch. Hãy cho phép lưu dữ liệu trên thiết bị hoặc liên hệ cửa hàng.";
const rejected = new Map([
    ["shipping_changed", 409], ["price_changed", 409], ["product_changed", 409], ["checkout_paused", 503],
    ["invalid_order", 400], ["challenge_failed", 403], ["challenge_unavailable", 503],
    ["rate_limited", 429], ["checkout_unavailable", 503],
]);

export function useOrder(items: CartItem[], { enabled = true, onOrdered, selection, isCartCurrent }: {
    enabled?: boolean; onOrdered?: (items: CartItem[]) => boolean; selection?: string; isCartCurrent?: () => boolean;
} = {}) {
    const [config, setConfig] = useState<StorefrontCheckoutConfig | null>();
    const [configVersion, setConfigVersion] = useState(0);
    const [outcome, setOutcome] = useState<Outcome>({ state: "idle" });
    const [timeline, setTimeline] = useState<Timeline>({});
    const report: ReportStep = (step, state, duration) => {
        const now = Date.now();
        setTimeline(prev => mark(prev, step, state, now, duration));
    };
    const [prices, setPrices] = useState<Record<string, number>>({});
    const challengeContainer = useRef<HTMLDivElement>(null);
    const active = useRef<AbortController>(null);
    const lines = getCartLines(items).map(line => {
        const unitPrice = prices[cartItemKey(line)] ?? line.product.priceVnd;
        return { ...line, unitPrice, lineTotal: unitPrice * line.quantity };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const shipping = config?.enabled ? getShipping(subtotal, config) : null;
    const version = JSON.stringify([selection, items, subtotal, shipping]);
    const current = useRef(version);
    useLayoutEffect(() => { current.current = version; }, [version]);
    useEffect(() => () => active.current?.abort(), []);
    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        loadCheckoutConfig(controller.signal).then(value => {
            if (controller.signal.aborted) return;
            setConfig(value);
        }).catch(() => { if (!controller.signal.aborted) setConfig(null); });
        priorOrder().then(reference => {
            if (!controller.signal.aborted && reference && !active.current) setOutcome({ state: "unknown", reference });
        }).catch(() => { if (!controller.signal.aborted) setOutcome({ state: "failed", error: storageError }); });
        return () => controller.abort();
    }, [enabled, configVersion]);

    const sending = outcome.state === "sending";
    const failed = outcome.state === "failed" ? outcome : null;
    const unresolved = outcome.state === "unknown" ? outcome.reference : "";
    const blocked = !!(failed?.review || failed?.unavailable || unresolved === previousCheckout);
    const challenge = useRef<ReturnType<typeof prepareCheckoutTurnstile> | null>(null);
    const siteKey = enabled && config?.enabled && !blocked && outcome.state !== "success" ? config.turnstileSiteKey : null;
    useLayoutEffect(() => {
        if (!siteKey || !challengeContainer.current) return;
        const session = prepareCheckoutTurnstile(challengeContainer.current, siteKey);
        challenge.current = session;
        return () => {
            challenge.current = null;
            session.dispose();
        };
    }, [siteKey]);
    const reset = () => {
        setTimeline({});
        setOutcome({ state: "idle" });
    };
    const fail = (error: string) => setOutcome({ state: "failed", error });
    const stillCurrent = () => version === current.current && (isCartCurrent?.() ?? true);
    async function acknowledge() {
        if (!unresolved) return;
        try {
            await navigator.locks.request("lavuon-cod", { ifAvailable: true }, lock => {
                if (!lock) return;
                const reference = localStorage.getItem(pendingKey);
                if (reference && reference !== unresolved) return setOutcome({ state: "unknown", reference });
                if (unresolved === previousCheckout) localStorage.setItem("lavuon-cod-reviewed", "1");
                else clearPending();
                reset();
            });
        } catch { /* Keep the warning and block submission if storage is unavailable. */ }
    }

    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (active.current || sending || blocked || outcome.state === "success" || !lines.length || !config?.enabled) return;
        setTimeline(mark({}, "form", "running", Date.now()));
        const form = new FormData(event.currentTarget);
        const customer = Object.fromEntries(["name", "phone", "email", "city", "ward", "address"].map(key => [key, String(form.get(key) ?? "").trim()]));
        if (!customer.city || !customer.ward) {
            const missing = customer.city ? "ward" : "city";
            event.currentTarget.querySelector<HTMLButtonElement>(`[data-address-control="${missing}"]`)?.focus();
            return fail("Vui lòng chọn tỉnh / thành phố và phường / xã / đặc khu.");
        }
        customer.phone = normalizePhone(customer.phone);
        if (!/^0[35789]\d{8}$/.test(customer.phone)) {
            event.currentTarget.querySelector<HTMLInputElement>('[name="phone"]')?.focus();
            return fail("Vui lòng nhập số di động Việt Nam hợp lệ.");
        }
        const controller = new AbortController();
        active.current = controller;
        setOutcome({ state: "sending" });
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
                const signature = await fingerprint(reference, JSON.stringify(payload));
                if (pending && localStorage.getItem(fingerprintKey) !== signature) {
                    return setOutcome({ state: "unknown", reference, mismatch: true });
                }
                if (!stillCurrent()) return fail(changed);
                report("form", "done");
                report("browser", "running");
                const turnstileToken = await challenge.current?.take().catch(() => undefined);
                if (!turnstileToken) return fail("Chưa xác minh được lượt đặt hàng. Vui lòng thử lại.");
                controller.signal.throwIfAborted();
                if (!stillCurrent()) return fail(changed);
                report("browser", "done");
                report("request", "running");
                const body = JSON.stringify({ reference, ...payload, turnstileToken });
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
                    if (["product_changed", "shipping_changed", "price_changed"].includes(result.code)) report("request", "failed");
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
                    return setOutcome({ state: "failed", error: result.error || "Chưa thể gửi đơn. Vui lòng thử lại.",
                        review, unavailable: result.code === "product_changed" });
                }
                report("request", "done");
                report("receipt", "running");
                if (status !== 202 || result?.accepted !== true || result.reference !== reference) {
                    return setOutcome({ state: "unknown", reference });
                }
                let warning = "Đơn đã được ghi nhận. Vui lòng kiểm tra lại giỏ hàng trước khi mua tiếp.";
                try {
                    if (stillCurrent() && onOrdered?.(itemsSent) !== false) {
                        clearPending();
                        warning = "";
                    }
                } catch { /* Preserve the receipt even if cart storage fails. */ }
                report("receipt", "done");
                setOutcome({ state: "success", receipt: { reference, subtotal }, warning });
            });
        } catch {
            if (dispatched) setOutcome({ state: "unknown", reference: dispatched });
            else fail(storageError);
        } finally {
            active.current = null;
        }
    }

    return { lines, subtotal, shipping, sending, challengeContainer, submit, config, blocked, unresolved, acknowledge,
        timeline, mismatch: outcome.state === "unknown" && outcome.mismatch,
        error: failed?.error ?? "", needsReview: failed?.review, accept: reset, unavailable: failed?.unavailable,
        receipt: outcome.state === "success" ? outcome.receipt : null,
        warning: outcome.state === "success" ? outcome.warning : "",
        reloadConfig: () => { setConfig(undefined); setConfigVersion(n => n + 1); } };
}

export function OrderReceipt({ receipt, children }: { receipt: Receipt; children?: ReactNode }) {
    const receiptRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        receiptRef.current?.focus({ preventScroll: true });
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const lenis = getSmoothScroll();
        if (lenis) lenis.scrollTo(0, { immediate: reduced, force: true });
        else window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    }, []);
    return (
        <div ref={receiptRef} tabIndex={-1} className={styles.receipt} role="status">
            <p className={styles.receiptId}>Mã yêu cầu <bdi>{receipt.reference}</bdi></p>
            <p>Đã nhận yêu cầu đặt hàng. Cửa hàng sẽ kiểm tra tồn kho và gọi xác nhận giá, phí giao hàng cùng số tiền cần thanh toán.</p>
            <p><strong>Tiền hàng tạm tính: {formatPrice(receipt.subtotal)}</strong></p>
            {children}
        </div>
    );
}

export function OrderForm({ order, informationId, hidden }: { order: ReturnType<typeof useOrder>; informationId: string; hidden?: boolean }) {
    const { shipping, lines, subtotal, sending, challengeContainer, error, submit, config, reloadConfig } = order;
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
                        Cửa hàng sẽ kiểm tra tồn kho và gọi xác nhận giá, phí giao hàng và tổng tiền trước khi giao. Bạn thanh toán khi nhận hàng.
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
                        <dt>Giao hàng dự kiến</dt>
                        <dd>{!config?.enabled ? "Chưa có phí" : shipping === null ? "Cửa hàng xác nhận" : shipping === 0 ? "Miễn phí" : formatPrice(shipping)}</dd>
                    </div>
                    <div data-reveal-step={lines.length + 3} className={`${styles.summaryRow} ${styles.total}`}>
                        <RevealLine side="bottom" className="text-foreground/15" />
                        <dt>{shipping === null ? "Tiền hàng dự kiến" : "Tổng tiền dự kiến"}</dt>
                        <dd className="whitespace-nowrap">{formatPrice(subtotal + (shipping ?? 0))}</dd>
                    </div>
                </dl>
                {error && <p role="alert" className={styles.error}>{error}</p>}
                {order.needsReview && <button type="button" className={styles.textLink} onClick={order.accept}>Tôi đồng ý với giá mới</button>}
                {order.unavailable && <p className={styles.summaryNote}>
                    <button type="button" className={styles.textLink} onClick={() => window.location.reload()}>Tải lại giá và tồn kho</button>
                    {" · "}<Link href="/lien-he/" className={styles.textLink}>Liên hệ cửa hàng</Link>
                </p>}
                {order.unresolved && <div role="alert" className={styles.error}>
                    <p>{order.unresolved === previousCheckout
                        ? "Thiết bị còn một giao dịch từ phiên bản cũ. Hãy kiểm tra với cửa hàng trước khi đặt thêm."
                        : <>Chưa rõ kết quả cho mã <bdi>{order.unresolved}</bdi>. {order.mismatch
                            ? "Thông tin khác lần gửi trước hoặc mã thuộc phiên bản cũ. Hãy liên hệ cửa hàng trước khi đặt thêm."
                            : "Bạn có thể gửi lại với thông tin như lần trước hoặc liên hệ cửa hàng để kiểm tra."}</>}</p>
                    <Link href="/lien-he/" className={styles.textLink}>Liên hệ kiểm tra đơn</Link>{" · "}
                    <button type="button" className={styles.textLink} onClick={order.acknowledge}>Tôi đã đối soát với cửa hàng</button>
                </div>}
                <Button type="submit" fullWidth disabled={sending || !config?.enabled || order.blocked}>
                    {sending ? "Đang gửi đơn…" : order.unresolved ? "Gửi lại cùng mã" : <>Đặt hàng COD <LinkMarker /></>}
                </Button>
                <div ref={challengeContainer} data-reveal-skip className={styles.checkoutChallenge} />
                <OrderProgress timeline={order.timeline} sending={sending} uncertain={!!order.unresolved} />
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
