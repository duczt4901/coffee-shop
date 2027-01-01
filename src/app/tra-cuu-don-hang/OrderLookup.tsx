"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useButtonFeedback } from "@/components/ui/useButtonFeedback";
import { products } from "@/data/products";
import { OrderSummary } from "@/components/commerce/OrderSummary";
import receipt from "@/components/commerce/OrderReceipt.module.css";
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
    const items = order.items.map(item => {
        const product = products.find(({ name }) => item.name === name || item.name.startsWith(name + " · ") || item.name.startsWith(name + " - "));
        if (!product) return item;
        return { ...item, name: product.name, image: product.image, size: item.name.slice(product.name.length).replace(/^ [·-] /, "") };
    });
    return <section className={receipt.lookupReceipt} aria-labelledby="order-status" data-reveal-skip>
        <header className={receipt.intro}>
            <h2 id="order-status">{Object.hasOwn(statuses, order.status) ? statuses[order.status] : "Liên hệ cửa hàng để kiểm tra"}</h2>
            {estimate && <p className={receipt.note}>Cửa hàng sẽ liên hệ để xác nhận hàng và chi phí.</p>}
        </header>
        <div className={receipt.sheet}>
            <OrderSummary orderNumber={order.number} items={items} shipping={order.shipping} total={order.total}
                estimate={estimate} refunded={order.refunded} meta={{ label: awaitingSync ? "Ghi nhận lúc" : "Cập nhật lúc", value: date(order.updated) }} />
            {order.checkedAt && <p className={receipt.note}>Dữ liệu đồng bộ lần cuối lúc {date(order.checkedAt)}. Các thay đổi sau đó có thể chưa hiển thị.</p>}
        </div>
    </section>;
}

export function OrderLookup({ children }: { children: ReactNode }) {
    const found = useButtonFeedback();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [order, setOrder] = useState<Result | null>(null);
    const challenge = useRef<HTMLDivElement>(null);
    const active = useRef<AbortController | null>(null);
    useEffect(() => () => active.current?.abort(), []);
    function clear() { setError(""); setOrder(null); found.reset(); }
    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (active.current || !challenge.current || found.complete) return;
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
            else {
                const result = await response.json();
                setOrder(result);
                found.confirm();
            }
        } catch { setError("Tạm thời chưa thể tra cứu đơn hàng. Vui lòng thử lại sau."); }
        finally { active.current = null; setBusy(false); }
    }
    return <>
        <div className={styles.search}>
            <header>
                <h1 id="lookup-title">Tra cứu đơn hàng</h1>
                <p>Nhập mã đơn hàng trên biên nhận và số điện thoại đã dùng khi đặt hàng.</p>
            </header>
            <form method="post" className={styles.form} onSubmit={submit} onChange={clear} autoComplete="off">
                <label className={commerce.field}>Mã đơn hàng
                    <input name="code" type="text" inputMode="numeric" pattern="[0-9]{1,25}" required readOnly={busy}
                        maxLength={25} placeholder="XXXXXXXXXX"
                        onInput={({ currentTarget }) => { currentTarget.value = currentTarget.value.replace(/\D/g, ""); }} />
                </label>
                <label className={commerce.field}>Số điện thoại đặt hàng
                    <input type="tel" name="phone" autoComplete="tel" required readOnly={busy} maxLength={25} />
                </label>
                <div className={styles.submitArea}>
                    <Button dark fullWidth type="submit" disabled={busy} aria-disabled={found.complete || undefined}
                        feedback={{ icon: "search", pending: busy, complete: found.complete, successLabel: "Đã tìm thấy đơn" }}>
                        {busy ? "Đang tra cứu…" : "Tra cứu đơn hàng"}
                    </Button>
                    <div ref={challenge} data-reveal-skip data-turnstile-slot />
                </div>
            </form>
            <p>Chưa có mã hoặc đã mất mã? <Link href="/lien-he/?chu-de=don-hang#footer-consultation-title">Liên hệ Là Vườn</Link></p>
        </div>
        <div aria-live="polite" aria-busy={busy} className={styles.feedback}>
            {error && <p className={styles.error}>{error}</p>}
            {!order && !error && children}
            {order && <Details order={order} />}
        </div>
    </>;
}
