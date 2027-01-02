import type { Product } from "@/schemas/product";
import type { CheckoutType } from "./commerce";

const productionId = "G-JXNZSSB3G4";
const id = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID?.trim()
    ?? (process.env.NODE_ENV === "production" ? productionId : "");
export const configured = /^G-[A-Z0-9]{6,20}$/.test(id) && process.env.NEXT_PUBLIC_LAVUON_PREVIEW !== "true";
export const choiceKey = "lavuon-analytics-v1";
type Choice = "yes" | "no";
let active = false;
let loaded = false;
let lastPage = "";
let previousPage = "";
let clientId = "";
let grant = "";

export function readChoice(): Choice | null {
    try {
        const value = localStorage.getItem(choiceKey);
        return value === "yes" || value === "no" ? value : null;
    } catch { return null; }
}

const gtag: (...args: unknown[]) => void = function () {
    const browser = window as Window & { dataLayer?: unknown[] };
    // eslint-disable-next-line prefer-rest-params -- Google tag commands use the Arguments object, not a dataLayer array event.
    (browser.dataLayer ??= []).push(arguments);
};

export function measure(name: string, params: Record<string, unknown> = {}) {
    if (!active || readChoice() !== "yes") return;
    gtag("event", name, {
        ...params, send_to: id, page_location: location.origin + location.pathname, page_referrer: previousPage,
    });
    return true;
}

export function startAnalytics() {
    if (!configured || active || readChoice() !== "yes") return;
    if (id === productionId && location.hostname !== "lavuon.cafe") return;
    active = true;
    Reflect.set(window, "ga-disable-" + id, false);
    if (!loaded) {
        loaded = true;
        gtag("consent", "default", {
            analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
        });
        // The linked Google tag can start its own destination on "js", before "config".
        // Set defaults first so only pageView() emits a view, even on a cold load.
        gtag("set", {
            send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
            cookie_domain: location.hostname, cookie_path: "/", cookie_flags: "SameSite=Lax;Secure",
            page_location: location.origin + location.pathname, page_referrer: referrer(),
        });
        gtag("js", new Date());
        gtag("config", id, { send_page_view: false });
        const script = document.createElement("script");
        script.async = true;
        script.referrerPolicy = "origin";
        script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
        document.head.append(script);
    } else {
        gtag("consent", "update", { analytics_storage: "granted" });
    }
    gtag("get", id, "client_id", (value: string) => {
        if (active && /^\d{1,20}\.\d{1,20}$/.test(value)) clientId = value;
    });
}

function referrer() {
    try { return new URL(document.referrer).origin + "/"; } catch { return ""; }
}

export function pageView(path: string) {
    if (!active || readChoice() !== "yes" || lastPage === path) return;
    const campaign: Record<string, string> = {};
    const params = new URLSearchParams(location.search);
    for (const [key, field] of [["source", "source"], ["medium", "medium"], ["campaign", "name"], ["content", "content"]]) {
        const value = params.get("utm_" + key);
        if (value && /^[a-z][a-z0-9_-]{0,63}$/i.test(value)) campaign["campaign_" + field] = value;
    }
    previousPage = lastPage ? location.origin + lastPage : referrer();
    // Keep automatically collected events on the current path without exposing query parameters.
    gtag("set", { page_location: location.origin + path, page_referrer: previousPage });
    measure("page_view", campaign);
    lastPage = path;
}

// Keep checkout attribution within the revocable, opt-in analytics record.
export function orderMeasurement(measurementId: string | undefined, checkoutType: CheckoutType) {
    if (!active || !clientId || measurementId !== id || readChoice() !== "yes") return;
    try {
        grant = localStorage.getItem("lavuon-ga-grant") || crypto.randomUUID();
        localStorage.setItem("lavuon-ga-grant", grant);
        return { clientId, grant, measurementId: id, checkoutType };
    } catch { return; }
}

export function revokePending() {
    try {
        const token = localStorage.getItem("lavuon-ga-revoke");
        if (!token) return;
        void fetch("/api/analytics/revoke", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ grant: token }), keepalive: true,
        }).then(response => {
            if (response.ok && localStorage.getItem("lavuon-ga-revoke") === token) localStorage.removeItem("lavuon-ga-revoke");
        }).catch(() => {});
    } catch { /* Storage may be blocked. */ }
}

export function stopAnalytics() {
    active = false;
    lastPage = "";
    previousPage = "";
    clientId = "";
    Reflect.set(window, "ga-disable-" + id, true);
    if (loaded) gtag("consent", "update", { analytics_storage: "denied" });
    try {
        const token = localStorage.getItem("lavuon-ga-grant") || grant;
        if (token) {
            localStorage.setItem("lavuon-ga-revoke", token);
            localStorage.removeItem("lavuon-ga-grant");
            revokePending();
        }
        grant = "";
        for (const name of ["_ga", "_ga_" + id.slice(2)]) {
            document.cookie = name + "=; Max-Age=0; Path=/";
            document.cookie = name + "=; Max-Age=0; Path=/; Domain=" + location.hostname;
        }
    } catch { /* Browsers can disable storage. */ }
}

type Line = { product: Pick<Product, "wooId" | "name" | "category" | "sizeLabel" | "priceVnd">; quantity: number; unitPrice?: number };
export function commerceEvent(name: string, lines: Line[], extra: Record<string, string> = {}) {
    if (!active || !lines.length) return;
    const items = lines.map(({ product, quantity, unitPrice }) => ({
        item_id: String(product.wooId), item_name: product.name, item_category: product.category,
        item_variant: product.sizeLabel, quantity, price: unitPrice ?? product.priceVnd,
    }));
    return measure(name, { currency: "VND", items, value: items.reduce((sum, item) => sum + item.price * item.quantity, 0), ...extra });
}
