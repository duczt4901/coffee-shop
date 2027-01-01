import { CHECKOUT_CHALLENGE_ACTION } from "./checkout-challenge";

type Turnstile = {
    render(container: HTMLElement, options: {
        sitekey: string;
        action: string;
        execution: "execute";
        appearance: "interaction-only";
        size: "compact" | "flexible";
        retry: "never";
        "response-field": false;
        "before-interactive-callback": () => void;
        "after-interactive-callback": () => void;
        callback: (token: string) => void;
        "error-callback": () => void;
        "expired-callback": () => void;
        "timeout-callback": () => void;
    }): string | undefined;
    execute(widget: string): void;
    remove(widget: string): void;
};

const failure = () => new Error("Chưa xác minh được lượt đặt hàng. Vui lòng bấm đặt hàng để thử lại.");
let scriptReady: Promise<Turnstile> | undefined;

function loadTurnstile() {
    const browser = window as Window & { turnstile?: Turnstile };
    if (browser.turnstile) return Promise.resolve(browser.turnstile);
    return scriptReady ??= new Promise<Turnstile>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        const failed = () => {
            window.clearTimeout(timer);
            script.remove();
            reject(failure());
        };
        const timer = window.setTimeout(failed, 12000);
        script.addEventListener("error", failed, { once: true });
        script.addEventListener("load", () => {
            window.clearTimeout(timer);
            if (browser.turnstile) resolve(browser.turnstile);
            else failed();
        }, { once: true });
        document.head.append(script);
    }).catch(error => {
        scriptReady = undefined;
        throw error;
    });
}

export async function runTurnstile(container: HTMLElement, siteKey: string, signal: AbortSignal, action: string) {
    const turnstile = await loadTurnstile();
    signal.throwIfAborted();
    let widget: string | undefined;
    let timer: number | undefined;
    let abort: (() => void) | undefined;
    try {
        return await new Promise<string>((resolve, reject) => {
            const rejectChallenge = () => reject(failure());
            abort = () => reject(signal.reason);
            signal.addEventListener("abort", abort, { once: true });
            timer = window.setTimeout(rejectChallenge, 110000);
            widget = turnstile.render(container, {
                sitekey: siteKey,
                action,
                execution: "execute",
                appearance: "interaction-only",
                size: container.clientWidth < 300 ? "compact" : "flexible",
                retry: "never",
                "response-field": false,
                "before-interactive-callback": () => container.setAttribute("data-interactive", ""),
                "after-interactive-callback": () => container.removeAttribute("data-interactive"),
                callback: resolve,
                "error-callback": rejectChallenge,
                "expired-callback": rejectChallenge,
                "timeout-callback": rejectChallenge,
            });
            if (!widget) return rejectChallenge();
            turnstile.execute(widget);
        });
    } finally {
        window.clearTimeout(timer);
        if (abort) signal.removeEventListener("abort", abort);
        if (widget) turnstile.remove(widget);
        container.removeAttribute?.("data-interactive");
    }
}

// Tokens are single-use and valid for five minutes. Leave time for submission and Siteverify.
const refreshAfterMs = 4 * 60 * 1000;

export function prepareCheckoutTurnstile(container: HTMLElement, siteKey: string) {
    const controller = new AbortController();
    const run = () => runTurnstile(container, siteKey, controller.signal, CHECKOUT_CHALLENGE_ACTION);
    let prepared: Promise<string> | undefined;
    let refreshAt = 0;
    let timer: number | undefined;

    function warm() {
        if (document.hidden || Date.now() < refreshAt) return;
        refreshAt = Infinity;
        const pending = run();
        prepared = pending;
        pending.then(() => {
            if (prepared !== pending) return;
            refreshAt = Date.now() + refreshAfterMs;
            timer = window.setTimeout(warm, refreshAfterMs);
        }, () => {
            // A failed background check must not block a fresh attempt on submit.
            if (prepared === pending) prepared = undefined;
        });
    }

    function clear() {
        prepared = undefined;
        window.clearTimeout(timer);
        document.removeEventListener("visibilitychange", warm);
    }

    document.addEventListener("visibilitychange", warm);
    warm();
    return {
        take() {
            // Claim the pending or ready token before awaiting it, even if the POST later fails.
            const token = Date.now() < refreshAt ? prepared : undefined;
            clear();
            return token ?? run();
        },
        dispose() {
            clear();
            controller.abort();
        },
    };
}
