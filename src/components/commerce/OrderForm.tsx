"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { policy, policyVersion } from "@/data/sales-policy";
import { RevealLine } from "@/components/ui/EditorialReveal";
import { useToast } from "@/components/ui/Toast";
import { cartItemKey, formatPrice, getCartLines, normalizePhone, type CartItem } from "@/lib/commerce";
import { getShipping, loadCheckoutConfig, shippingPolicy, type StorefrontCheckoutConfig } from "@/lib/checkout-config";
import { prepareCheckoutTurnstile } from "@/lib/checkout-turnstile";
import { mark, type ReportStep, type Timeline } from "@/lib/order-progress";
import { OrderProgress } from "./OrderProgress";
import { openCartDrawer } from "./cart-drawer";
import { ShippingAddressFields } from "./ShippingAddressFields";
import styles from "./Commerce.module.css";

type ZaloReceipt = { url: string; code: string; expiresAt: number };
type Receipt = { orderNumber?: string; subtotal: number; shipping: number | null; items: string[]; zalo?: ZaloReceipt; lookupCode?: string };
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
    const notify = useToast();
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
    const [dataConsent, setDataConsent] = useState(false);
    const active = useRef<AbortController>(null);
    const lines = getCartLines(items).map(line => {
        const unitPrice = prices[cartItemKey(line)] ?? line.product.priceVnd;
        return { ...line, unitPrice, lineTotal: unitPrice * line.quantity };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const shipping = getShipping(subtotal, config ?? shippingPolicy);
    const version = JSON.stringify([selection, items, subtotal, shipping, config?.freeShippingThreshold]);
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
    const siteKey = dataConsent && enabled && config?.enabled && !blocked && outcome.state !== "success" ? config.turnstileSiteKey : null;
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
    const fail = (error: string) => {
        setOutcome(unresolved ? { state: "unknown", reference: unresolved } : { state: "idle" });
        notify({ tone: "error", message: error });
    };
    const stillCurrent = () => version === current.current && (isCartCurrent?.() ?? true);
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
                notify({ tone: "success", message: "Đã ghi nhận việc đối soát với cửa hàng." });
            });
        } catch { notify({ tone: "error", message: storageError }); }
    }

    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (active.current || sending || blocked || outcome.state === "success" || !lines.length || !config?.enabled) return;
        setTimeline(mark({}, "form", "running", Date.now()));
        const form = new FormData(event.currentTarget);
        if (!dataConsent || !form.has("privacy") || !form.has("terms")) return fail("Vui lòng xác nhận thông tin và điều kiện đặt hàng.");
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
                const body = JSON.stringify({ reference, ...payload, shippingThreshold: config.freeShippingThreshold ?? undefined,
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
                    const error = result.error || "Chưa thể gửi đơn. Vui lòng thử lại.";
                    const unavailable = result.code === "product_changed";
                    if (!review && !unavailable) return fail(error);
                    return setOutcome({ state: "failed", error, review, unavailable });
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
                const summary = lines.map(line => `${line.product.name} · ${line.product.sizeLabel} × ${line.quantity} — ${formatPrice(line.lineTotal)}`);
                const orderNumber = /^\d{10,}$/.test(result.orderNumber) ? result.orderNumber : undefined;
                setOutcome({ state: "success", receipt: { orderNumber, subtotal, shipping, items: summary, zalo: result.zalo, lookupCode: result.lookupCode }, warning });
            });
        } catch {
            if (dispatched) setOutcome({ state: "unknown", reference: dispatched });
            else fail(storageError);
        } finally {
            active.current = null;
        }
    }

    return { lines, subtotal, shipping, sending, challengeContainer, submit, config, blocked, unresolved, acknowledge,
        dataConsent, setDataConsent, version,
        timeline, mismatch: outcome.state === "unknown" && outcome.mismatch,
        error: failed?.error ?? "", needsReview: failed?.review, unavailable: failed?.unavailable,
        accept: () => { reset(); notify({ tone: "success", message: "Đã xác nhận giá mới." }); },
        receipt: outcome.state === "success" ? outcome.receipt : null,
        warning: outcome.state === "success" ? outcome.warning : "",
        reloadConfig: () => { setConfig(undefined); setConfigVersion(n => n + 1); } };
}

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
                    <button type="button" className={styles.textLink} onClick={copyCode}>Sao chép mã</button>
                </div>
                <a className={styles.textLink} href={zalo.url} target="_blank" rel="noopener noreferrer">Mở Bot Là Vườn Coffee trên Zalo</a>
            </>}
        </details>
    );
}

export function OrderReceipt({ receipt, children }: { receipt: Receipt; children?: ReactNode }) {
    const notify = useToast();
    const receiptRef = useRef<HTMLDivElement>(null);
    const summary = [
        "Là Vườn Coffee · Yêu cầu đặt hàng",
        ...(receipt.orderNumber ? ["Mã đơn hàng: " + receipt.orderNumber] : []),
        ...(receipt.lookupCode ? ["Mã tra cứu riêng tư: " + receipt.lookupCode, "https://lavuon.cafe/tra-cuu-don-hang/"] : []),
        ...receipt.items,
        "Tiền hàng tạm tính: " + formatPrice(receipt.subtotal),
        "Phí giao hàng: " + (receipt.shipping === null ? "Cửa hàng xác nhận" : formatPrice(receipt.shipping)),
        ...(receipt.shipping === null ? [] : ["Tổng dự kiến: " + formatPrice(receipt.subtotal + receipt.shipping)]),
        "Thanh toán khi nhận hàng (COD). Chờ cửa hàng gọi xác nhận.",
        "Phương thức giao: " + policy("carrier"), "Thời gian dự kiến: " + policy("delivery"),
        "Thuế và chi phí khác: " + policy("tax"),
    ];
    useEffect(() => {
        receiptRef.current?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: "instant" });
    }, []);
    return (
        <div ref={receiptRef} tabIndex={-1} className={styles.receipt} role="status">
            {receipt.orderNumber && <p className={styles.receiptId}>Mã đơn hàng <strong><bdi>{receipt.orderNumber}</bdi></strong>{" "}
                <button className={styles.textLink} type="button" onClick={async () => {
                    try {
                        await navigator.clipboard.writeText(receipt.orderNumber!);
                        notify({ tone: "success", message: "Đã sao chép mã đơn hàng." });
                    } catch { notify({ tone: "warning", message: "Hãy chọn mã và sao chép thủ công." }); }
                }}>Sao chép mã đơn</button>
            </p>}
            {receipt.lookupCode && <p>
                Mã tra cứu riêng tư<br />
                <code className={styles.lookupCode}>{receipt.lookupCode}</code>{" "}
                <button className={styles.textLink} type="button" onClick={async () => {
                    try {
                        await navigator.clipboard.writeText(receipt.lookupCode!);
                        notify({ tone: "success", message: "Đã sao chép mã tra cứu." });
                    } catch { notify({ tone: "warning", message: "Hãy chọn mã và sao chép thủ công." }); }
                }}>Sao chép</button><br />
                Lưu mã này hoặc tải bản tóm tắt để <Link className={styles.textLink} href="/tra-cuu-don-hang/">tra cứu đơn hàng</Link> bằng số điện thoại đặt hàng.
            </p>}
            <p>Đã nhận yêu cầu đặt hàng. Cửa hàng sẽ kiểm tra tồn kho và gọi xác nhận giá, phí giao hàng cùng số tiền cần thanh toán.</p>
            <ul>{receipt.items.map((item, index) => <li key={index}>{item}</li>)}</ul>
            <p>Tiền hàng tạm tính {formatPrice(receipt.subtotal)}<br />
                {receipt.shipping === null ? "Phí giao hàng chờ xác nhận" : <>
                    Phí giao hàng {formatPrice(receipt.shipping)}<br />
                    <strong>Tổng dự kiến khi nhận hàng {formatPrice(receipt.subtotal + receipt.shipping)}</strong>
                </>}
            </p>
            <p>Giao hàng · {policy("carrier")}<br />Thời gian dự kiến · {policy("delivery")}<br />Thuế và phí khác · {policy("tax")}</p>
            <p><a className={styles.textLink} download={receipt.orderNumber ? `don-hang-${receipt.orderNumber}.txt` : "don-hang.txt"} data-transition-ignore
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(summary.join("\n"))}`}>Tải bản tóm tắt yêu cầu</a></p>
            {receipt.zalo && <BuyerZaloReceipt zalo={receipt.zalo} />}
            {children}
        </div>
    );
}

export function OrderForm({ order, informationId, hidden }: { order: ReturnType<typeof useOrder>; informationId: string; hidden?: boolean }) {
    const { shipping, lines, subtotal, sending, challengeContainer, error, submit, config, reloadConfig } = order;
    const { freeShippingThreshold, shippingFee } = config ?? shippingPolicy;
    const titleId = `${informationId}-title`;
    return (
        <form action="/api/orders" method="post" aria-labelledby={titleId} onSubmit={submit} className={styles.layout} hidden={hidden}>
            <fieldset id={informationId} data-reveal-wrap disabled={sending} className={styles.form}>
                <legend id={titleId} data-reveal="block" className={`${styles.sectionTitle} ${styles.shippingTitle}`}>Thông tin giao hàng</legend>
                <p className={styles.privacyNotice} data-reveal-skip>
                    Là Vườn dùng thông tin để xử lý đơn, giao hàng và hỗ trợ sau mua. Xem{" "}
                    <a href="/bao-mat/" target="_blank" rel="noopener noreferrer">cách sử dụng, chia sẻ và thời hạn lưu dữ liệu</a>.
                </p>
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
                    <ShippingAddressFields id={informationId} active={!hidden} />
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
                        Cửa hàng sẽ kiểm tra tồn kho và gọi xác nhận giá, phí giao hàng và tổng tiền trước khi giao. Bạn thanh toán khi nhận hàng.
                    </p>
                    <p className={styles.muted}>Khu vực · {policy("area")}<br />Giao hàng · {policy("carrier")}<br />Thời gian dự kiến · {policy("delivery")}<br />Thuế và phí khác · {policy("tax")}</p>
                    <RevealLine side="bottom" className="text-[color:var(--line)]" />
                </div>
            </fieldset>
            <aside data-reveal-wrap className={styles.summary}>
                <h2>Đơn hàng của bạn</h2>
                <dl>
                    {lines.map(line => (
                        <div key={cartItemKey(line)} data-reveal-wrap className={styles.summaryRow}>
                            <RevealLine side="bottom" className="text-foreground/15" />
                            <dt>
                                {line.product.name}
                                <br />
                                <span className={styles.muted}>{line.product.sizeLabel} × {line.quantity}</span>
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
                        <dt>Tổng tiền{shipping === null && <small className={styles.feeNote}>Chưa gồm phí giao hàng</small>}</dt>
                        <dd className="whitespace-nowrap">{formatPrice(subtotal + (shipping ?? 0))}</dd>
                    </div>
                </dl>
                {config === null && <p className={styles.summaryNote} role="status">
                    Chưa tải được cấu hình đặt hàng.{" "}
                    <button type="button" className={styles.textLink} onClick={reloadConfig}>Thử lại</button>
                </p>}
                {error && <p role="alert" className={styles.error}>{error}</p>}
                {order.needsReview && <button type="button" className={styles.textLink} onClick={order.accept}>Tôi đồng ý với giá mới</button>}
                {order.unavailable && <p className={styles.summaryNote}>
                    <button type="button" className={styles.textLink} onClick={() => window.location.reload()}>Tải lại giá và tồn kho</button>
                    {" · "}<Link href="/lien-he/" className={styles.textLink}>Liên hệ cửa hàng</Link>
                </p>}
                {order.unresolved && <div role="alert" className={styles.error}>
                    <p>{order.unresolved === previousCheckout
                        ? "Thiết bị còn một giao dịch từ phiên bản cũ. Hãy kiểm tra với cửa hàng trước khi đặt thêm."
                        : <>Chưa rõ kết quả lần gửi đơn trước. {order.mismatch
                            ? "Thông tin đã thay đổi. Hãy liên hệ cửa hàng trước khi đặt thêm."
                            : "Bạn có thể gửi lại với thông tin như lần trước hoặc liên hệ cửa hàng để kiểm tra."}</>}</p>
                    <Link href="/lien-he/" className={styles.textLink}>Liên hệ kiểm tra đơn</Link>{" · "}
                    <button type="button" className={styles.textLink} onClick={order.acknowledge}>Tôi đã đối soát với cửa hàng</button>
                </div>}
                <div className={styles.confirmations} data-reveal-skip>
                    <label>
                        <input type="checkbox" name="privacy" required disabled={sending} checked={order.dataConsent} onChange={event => order.setDataConsent(event.target.checked)} />
                        <span>Tôi đồng ý cho xử lý dữ liệu để thực hiện đơn hàng theo <a href="/bao-mat/" target="_blank" rel="noopener noreferrer">chính sách bảo mật</a>.</span>
                    </label>
                    <label>
                        <input key={order.version} type="checkbox" name="terms" required disabled={sending} />
                        <span>Tôi đã kiểm tra đơn, tổng tiền và đồng ý với <a href="/chinh-sach/" target="_blank" rel="noopener noreferrer">điều kiện mua hàng</a>.</span>
                    </label>
                </div>
                <Button type="submit" dark fullWidth disabled={sending || !config?.enabled || order.blocked}>
                    {sending ? "Đang gửi đơn…" : order.unresolved ? "Gửi lại yêu cầu" : "Đặt hàng"}
                </Button>
                <div ref={challengeContainer} data-reveal-skip className={styles.checkoutChallenge} />
                <OrderProgress timeline={order.timeline} sending={sending} uncertain={!!order.unresolved} />
                {config?.enabled === false && <p role="status" className={styles.summaryNote}>
                    Cửa hàng đang tạm dừng nhận đơn COD. <Link href="/lien-he/" className={styles.textLink}>Liên hệ cửa hàng</Link>
                </p>}
                {config?.enabled && <p className={styles.summaryNote}>Không cần thanh toán trước.</p>}
                {!sending && <Link href="/thanh-toan/" data-transition-ignore onNavigate={openCartDrawer} aria-haspopup="dialog" aria-controls="cart-drawer" className={`${styles.textLink} ${styles.continue}`}>Chỉnh sửa giỏ hàng</Link>}
            </aside>
        </form>
    );
}
