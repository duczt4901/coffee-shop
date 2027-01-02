"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { choiceKey, configured, measure, pageView, readChoice, revokePending, startAnalytics, stopAnalytics } from "@/lib/analytics";
import styles from "./AnalyticsConsent.module.css";
import { Button } from "./Button";

export function PrivacyOptions() {
    if (!configured) return null;
    return <button type="button" className={styles.options} onClick={() => window.dispatchEvent(new Event("lavuon:privacy"))}>
        Tùy chọn quyền riêng tư
    </button>;
}

function observePage() {
    function click(event: MouseEvent) {
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest("a");
        if (!link) return;
        const url = new URL(link.href, location.href);
        const placement = link.closest("[data-site-footer]") ? "footer" : link.closest("#site-navigation") ? "menu"
            : "page";
        if (url.origin === location.origin) {
            if (url.pathname === "/lien-he/" && ["ban-si", "mau-thu"].includes(url.searchParams.get("chu-de") ?? "")) {
                measure("quote_click", { placement: link.closest("[data-product-wholesale]") ? "product" : "wholesale", topic: url.searchParams.get("chu-de") });
            } else if (placement !== "page" || link.hasAttribute("data-product-card")) {
                measure("navigation_click", { placement, destination: url.pathname });
            }
        } else {
            const channel = url.hostname === "zalo.me" ? "zalo" : url.hostname.endsWith("facebook.com") ? "facebook"
                : url.protocol === "tel:" ? "phone" : url.protocol === "mailto:" ? "email" : "";
            if (channel) measure("contact_click", { channel, placement });
        }
    }
    document.addEventListener("click", click, true);
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting || entry.intersectionRatio < 0.5) continue;
            observer.unobserve(entry.target);
            const action = entry.target.hasAttribute("data-product-buy") ? "buy_now"
                : entry.target.hasAttribute("data-product-add") ? "add_to_cart" : "quote";
            measure("cta_view", { action });
        }
    }, { threshold: 0.5 });
    document.querySelectorAll('[data-product-add], [data-product-buy], a[href*="chu-de=ban-si"], a[href*="chu-de=mau-thu"]').forEach(el => observer.observe(el));
    return () => {
        observer.disconnect();
        document.removeEventListener("click", click, true);
    };
}

export function AnalyticsConsent() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [ready, setReady] = useState(false);
    const [enabled, setEnabled] = useState(false);
    const [error, setError] = useState(false);
    const panel = useRef<HTMLElement>(null);
    const origin = useRef<HTMLElement | null>(null);

    useLayoutEffect(() => {
        if (!configured) return;
        let timer: number | undefined;
        const afterLoad = () => {
            timer = window.setTimeout(() => setReady(true), 2000);
        };
        if (document.readyState === "complete") afterLoad();
        else window.addEventListener("load", afterLoad, { once: true });
        const show = () => {
            origin.current = document.activeElement as HTMLElement;
            setReady(true);
            setOpen(true);
            requestAnimationFrame(() => panel.current?.focus());
        };
        window.addEventListener("lavuon:privacy", show);
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener("load", afterLoad);
            window.removeEventListener("lavuon:privacy", show);
        };
    }, []);

    useLayoutEffect(() => {
        if (!configured) return;
        const sync = () => {
            const choice = readChoice();
            if (choice === "yes") startAnalytics();
            else stopAnalytics();
            setEnabled(choice === "yes");
            setOpen(!choice);
        };
        const changed = (event: StorageEvent) => {
            if (!event.key || event.key === choiceKey) sync();
        };
        const restore = (event: PageTransitionEvent) => {
            if (event.persisted) sync();
        };
        sync();
        revokePending();
        window.addEventListener("storage", changed);
        window.addEventListener("pageshow", restore);
        window.addEventListener("online", revokePending);
        return () => {
            window.removeEventListener("storage", changed);
            window.removeEventListener("pageshow", restore);
            window.removeEventListener("online", revokePending);
        };
    }, []);

    useLayoutEffect(() => {
        if (configured) pageView(pathname);
    }, [pathname, enabled]);

    useEffect(() => {
        if (enabled) return observePage();
    }, [enabled, pathname]);

    function close() {
        setOpen(false);
        origin.current?.focus({ preventScroll: true });
        origin.current = null;
    }

    function choose(allow: boolean) {
        try {
            localStorage.setItem(choiceKey, allow ? "yes" : "no");
        } catch {
            stopAnalytics();
            setEnabled(false);
            setError(true);
            if (!allow) close();
            return;
        }
        if (allow) {
            startAnalytics();
            pageView(pathname);
            if (!enabled) window.dispatchEvent(new Event("lavuon:analytics-ready"));
        } else stopAnalytics();
        setEnabled(allow);
        setError(false);
        close();
    }

    if (!configured) return null;
    return <aside ref={panel} tabIndex={-1} className={styles.panel} inert={!ready || !open} aria-label="Tùy chọn quyền riêng tư" data-reveal-skip>
        <svg className={styles.cookie} viewBox="0 0 64 64" fill="#efb642" aria-hidden="true">
            <path d="M35 6C17 3 5 17 5 32c0 15 12 26 27 26 13 0 24-9 26-23-7 2-12-2-13-8-8 1-14-5-10-12-3-2-3-6 0-9Z" />
            <path fill="#f7cb65" d="M35 6C17 3 5 17 5 32c0 6 2 11 5 15 14 5 32-3 35-20-8 1-14-5-10-12-3-2-3-6 0-9Z" />
            <g fill="#995924">
                <circle cx="21" cy="20" r="3.5" />
                <circle cx="16" cy="37" r="3" />
                <circle cx="32" cy="32" r="4" />
                <circle cx="39" cy="47" r="3.5" />
            </g>
            <circle cx="46" cy="12" r="3" />
            <circle cx="55" cy="22" r="2" />
        </svg>
        <div className={styles.copy}>
            <p>Bạn có đồng ý cho Là Vườn dùng cookie Google Analytics để cải thiện trải nghiệm mua sắm trên website?{" "}
                <a href="/bao-mat/#cookie">Xem chính sách bảo mật</a></p>
            {error && <p role="alert">Trình duyệt chặn lưu lựa chọn. Đo lường đang tắt.</p>}
        </div>
        <Button dark className={styles.accept} type="button" onClick={() => choose(true)}>Cho phép</Button>
        <button className={styles.decline} type="button" title="Chỉ dùng chức năng cần thiết" aria-label="Chỉ dùng chức năng cần thiết" onClick={() => choose(false)}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.4">
                <path d="m4 4 12 12M16 4 4 16" />
            </svg>
        </button>
    </aside>;
}
