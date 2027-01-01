"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import styles from "./Toast.module.css";

type ToastMessage = {
    tone: "success" | "warning" | "error";
    message: string;
    action?: { label: string; run: () => void };
};

const ToastContext = createContext<(toast: ToastMessage) => void>(() => {});

const iconPaths = {
    success: "m4 10 4 4 8-8",
    warning: "M9 3.5a1.1 1.1 0 0 1 2 0l6.5 12a1 1 0 0 1-.9 1.5H3.4a1 1 0 0 1-.9-1.5L9 3.5ZM10 8v3.5m0 2.5h.01",
    error: "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-10.5-2.5 5 5m0-5-5 5",
};

export function useToast() {
    return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toast, setToast] = useState<(ToastMessage & { origin: HTMLElement | null; sequence: number }) | null>(null);
    const [paused, setPaused] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const notify = useCallback((next: ToastMessage) => {
        const active = document.activeElement;
        const origin = active instanceof HTMLElement ? active : null;
        setPaused(false);
        setLeaving(false);
        setToast(current => ({ ...next, origin, sequence: (current?.sequence ?? 0) + 1 }));
    }, []);

    useEffect(() => {
        if (!toast || (paused && !leaving)) return;
        const timer = leaving
            ? window.setTimeout(() => setToast(null), 180)
            : window.setTimeout(() => setLeaving(true), 3000);
        return () => window.clearTimeout(timer);
    }, [toast, paused, leaving]);

    const dismiss = (action?: () => void) => {
        if (leaving) return;
        setLeaving(true);
        if (toast?.origin?.isConnected) toast.origin.focus({ preventScroll: true });
        action?.();
    };

    return (
        <ToastContext.Provider value={notify}>
            {children}
            <div className={styles.viewport} role="region" aria-label="Thông báo" data-reveal-skip>
                <p className="sr-only" role="status" aria-atomic="true">
                    {toast?.tone !== "error" && toast && <span key={toast.sequence}>{toast.message}{toast.action && ` ${toast.action.label} có sẵn.`}</span>}
                </p>
                <p className="sr-only" role="alert" aria-atomic="true">{toast?.tone === "error" && <span key={toast.sequence}>{toast.message}</span>}</p>
                {toast && (
                    <div key={toast.sequence} className={styles.toast} data-tone={toast.tone} data-leaving={leaving || undefined} inert={leaving}
                        onPointerEnter={event => { if (event.pointerType === "mouse") setPaused(true); }}
                        onPointerLeave={event => setPaused(event.currentTarget.matches(":focus-within"))}
                        onFocus={() => setPaused(true)}
                        onBlur={event => setPaused(window.matchMedia("(hover: hover)").matches && event.currentTarget.matches(":hover"))}>
                        <svg className={styles.icon} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d={iconPaths[toast.tone]} />
                        </svg>
                        <p className={styles.message} aria-hidden="true">{toast.message}</p>
                        {toast.action && <button type="button" className={styles.action} onClick={() => dismiss(toast.action?.run)}>{toast.action.label}</button>}
                        <button type="button" className={styles.close} aria-label="Đóng thông báo" onClick={() => dismiss()}>
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 4 12 12m0-12L4 16" stroke="currentColor" strokeWidth="1.2" /></svg>
                        </button>
                    </div>
                )}
            </div>
        </ToastContext.Provider>
    );
}
