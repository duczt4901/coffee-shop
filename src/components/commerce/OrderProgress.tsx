import { useEffect, useRef, useState } from "react";
import { getSmoothScroll } from "@/lib/smooth-scroll";
import { steps, type Step, type Timeline } from "@/lib/order-progress";
import styles from "./Commerce.module.css";

const sequence = Object.keys(steps) as Step[];
const labels = {
    running: "Đang xử lý", done: "Xong", failed: "Chưa đạt", pending: "Chờ",
    unknown: "Chưa rõ", stopped: "Đã dừng", skipped: "Chưa chạy",
};

function seconds(ms: number) {
    return ms < 100 ? "< 0,1 s" : (ms / 1000).toFixed(1).replace(".", ",") + " s";
}

export function OrderProgress({ timeline, sending = false, uncertain = false }: {
    timeline: Timeline; sending?: boolean; uncertain?: boolean;
}) {
    const list = useRef<HTMLOListElement>(null);
    const [now, setNow] = useState(Date.now);
    const start = timeline.form?.start;
    const receipt = timeline.receipt;
    const complete = receipt?.state === "done";
    const failed = sequence.some(key => timeline[key]?.state === "failed");

    useEffect(() => {
        if (!sending) return;
        const timer = window.setInterval(() => setNow(Date.now()), 250);
        const frame = requestAnimationFrame(() => {
            const bottom = list.current?.getBoundingClientRect().bottom ?? 0;
            if (bottom <= innerHeight) return;
            const top = scrollY + bottom - innerHeight + 16;
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const lenis = getSmoothScroll();
            if (lenis) lenis.scrollTo(top, { immediate: reduced });
            else window.scrollTo({ top, behavior: reduced ? "instant" : "smooth" });
        });
        return () => { clearInterval(timer); cancelAnimationFrame(frame); };
    }, [sending]);

    function status(key: Step) {
        const entry = timeline[key];
        if (complete) return "done";
        if (!entry) return sending || !start ? "pending" : "skipped";
        if (entry.state !== "running") return entry.state;
        if (sending) return "running";
        if (uncertain) return "unknown";
        return failed ? "stopped" : "failed";
    }

    const elapsed = complete ? receipt.start + (receipt.duration ?? 0) : now;
    const active = sequence.filter(key => status(key) === "running");
    return (
        <details key={start} open={!!start && !complete} className={styles.progress} data-reveal-skip>
            <summary>
                {complete ? "Thời gian đặt hàng" : "Tiến độ đặt hàng"}
                <span>{start ? seconds(elapsed - start) : `${sequence.length} bước`}</span>
            </summary>
            <span className="sr-only" role="status">{active.map(key => steps[key]).join(", ")}</span>
            <ol ref={list} aria-label="Các bước đặt hàng">
                {sequence.map((key, index) => {
                    const entry = timeline[key];
                    const state = status(key);
                    const duration = entry?.duration ?? (entry && !complete ? now - entry.start : undefined);
                    return (
                        <li key={key} data-state={state}>
                            <span aria-hidden="true">{state === "done" ? "✓" : index + 1}</span>
                            <span>{steps[key]}</span>
                            <span>
                                {labels[state]}
                                {duration !== undefined && (
                                    <time dateTime={`PT${Math.max(0, duration) / 1000}S`}>{seconds(duration)}</time>
                                )}
                            </span>
                        </li>
                    );
                })}
            </ol>
        </details>
    );
}
