"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/commerce";
import { loadCheckoutConfig } from "@/lib/checkout-config";
import { LOOKUP_CHALLENGE_ACTION } from "@/lib/checkout-challenge";
import { runTurnstile } from "@/lib/checkout-turnstile";
import commerce from "@/components/commerce/Commerce.module.css";
import styles from "./OrderLookup.module.css";

const statuses: Record<string, string> = {
    received: "Đã nhận yêu cầu đặt hàng", review: "Cửa hàng cần kiểm tra thêm",
    "lavuon-review": "Chờ cửa hàng xác nhận", pending: "Chờ thanh toán",
    processing: "Đang xử lý", "on-hold": "Tạm giữ", completed: "Đã hoàn thành",
    cancelled: "Đã hủy", refunded: "Đã hoàn tiền", failed: "Không thành công",
};
type Result = {
    number: string | null; status: string; updated: number; checkedAt: number | null;
    items: { name: string; quantity: number; amount: number }[];
    shipping: number | null; total: number | null; refunded: number;
};
const date = (seconds: number) => new Date(seconds * 1000).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short",
});

function Details({ order }: { order: Result }) {
    const awaitingSync = order.status === "received" || order.status === "review";
    const estimate = awaitingSync || order.status === "lavuon-review";
    return <section className={styles.details} aria-labelledby="order-status">
        {order.number && <p>Đơn hàng #{order.number}</p>}
        <h2 id="order-status">{Object.hasOwn(statuses, order.status) ? statuses[order.status] : "Liên hệ cửa hàng để kiểm tra"}</h2>
        <p>{awaitingSync ? "Ghi nhận" : "Cập nhật"} lúc {date(order.updated)}</p>
        <dl>
            {order.items.map((item, index) => <div key={index}>
                <dt>{item.name} × {item.quantity}</dt><dd>{formatPrice(item.amount)}</dd>
            </div>)}
            <div><dt>Phí giao hàng</dt><dd>{order.shipping === null ? "Chờ xác nhận" : formatPrice(order.shipping)}</dd></div>
            <div className={styles.total}><dt>{estimate ? "Tổng dự kiến" : "Tổng tiền"}</dt>
                <dd>{order.total === null ? "Chờ xác nhận" : formatPrice(order.total)}</dd></div>
            {order.refunded > 0 && <div><dt>Đã hoàn</dt><dd>{formatPrice(order.refunded)}</dd></div>}
        </dl>
        {estimate && <p>Cửa hàng sẽ liên hệ để xác nhận hàng và chi phí.</p>}
        {order.checkedAt && <p>Dữ liệu đồng bộ lần cuối lúc {date(order.checkedAt)}. Các thay đổi sau đó có thể chưa hiển thị.</p>}
    </section>;
}

function OrderNumberInput({ busy }: { busy: boolean }) {
    const [code, setCode] = useState("");
    const display = useRef<HTMLSpanElement>(null);
    // Keep the native input, selection and clipboard free of formatting characters.
    function alignCaret(input: HTMLInputElement) {
        const position = input.selectionDirection === "backward" ? input.selectionStart : input.selectionEnd;
        input.style.textIndent = (position ?? 0) >= 6 ? "var(--code-gap)" : "";
    }
    return (
        <span className={styles.codeField}>
            <input name="code" required readOnly={busy} maxLength={48} inputMode="numeric" pattern="[0-9]{1,25}" spellCheck={false}
                placeholder="XXXXXX XXXX" value={code}
                onChange={({ currentTarget: input }) => {
                    const raw = input.value;
                    const clean = raw.replace(/[\s#-]/g, "");
                    if (clean !== raw) {
                        const caret = raw.slice(0, input.selectionStart ?? raw.length).replace(/[\s#-]/g, "").length;
                        input.value = clean;
                        input.setSelectionRange(caret, caret);
                    }
                    setCode(clean);
                    alignCaret(input);
                }}
                onSelect={event => alignCaret(event.currentTarget)}
                onScroll={event => {
                    if (display.current) display.current.scrollLeft = event.currentTarget.scrollLeft;
                }} />
            <span ref={display} aria-hidden="true" className={styles.codeDisplay}>
                <span>{code.slice(0, 6)}</span><span>{code.slice(6)}</span>
            </span>
        </span>
    );
}

export function OrderLookup() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [order, setOrder] = useState<Result | null>(null);
    const challenge = useRef<HTMLDivElement>(null);
    const active = useRef<AbortController | null>(null);
    useEffect(() => () => active.current?.abort(), []);
    function clear() { setError(""); setOrder(null); }
    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (active.current || !challenge.current) return;
        const controller = new AbortController();
        active.current = controller;
        const form = new FormData(event.currentTarget);
        clear();
        setBusy(true);
        try {
            const { turnstileSiteKey } = await loadCheckoutConfig(controller.signal);
            if (!turnstileSiteKey || !challenge.current) throw new Error();
            const turnstileToken = await runTurnstile(challenge.current, turnstileSiteKey, controller.signal, LOOKUP_CHALLENGE_ACTION)
                .catch(() => null);
            if (!turnstileToken) return setError("Chưa xác minh được lượt tra cứu. Vui lòng thử lại.");
            const response = await fetch("/api/order-lookup", {
                method: "POST", cache: "no-store", redirect: "error", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: form.get("code"), phone: form.get("phone"), turnstileToken }),
                signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
            });
            if (response.status === 404) setError("Không tìm thấy đơn hàng. Vui lòng kiểm tra mã đơn hàng và số điện thoại đặt hàng.");
            else if (response.status === 403) setError("Chưa xác minh được lượt tra cứu. Vui lòng thử lại.");
            else if (response.status === 429) setError("Bạn đã tra cứu nhiều lần. Vui lòng thử lại sau một phút.");
            else if (!response.ok) throw new Error();
            else setOrder(await response.json());
        } catch { setError("Tạm thời chưa thể tra cứu đơn hàng. Vui lòng thử lại sau."); }
        finally { active.current = null; setBusy(false); }
    }
    return <>
        <form method="post" className={styles.form} onSubmit={submit} onChange={clear} autoComplete="off">
            <label className={commerce.field}>Mã đơn hàng
                <OrderNumberInput busy={busy} />
            </label>
            <label className={commerce.field}>Số điện thoại đặt hàng
                <input type="tel" name="phone" autoComplete="tel" required readOnly={busy} maxLength={25} />
            </label>
            <div ref={challenge} data-reveal-skip className={styles.challenge} />
            <Button dark fullWidth type="submit" disabled={busy}>{busy ? "Đang tra cứu…" : "Tra cứu đơn hàng"}</Button>
        </form>
        <div aria-live="polite" aria-busy={busy} className={styles.feedback}>
            {error && <p className={styles.error}>{error}</p>}
            {order && <Details order={order} />}
        </div>
    </>;
}
