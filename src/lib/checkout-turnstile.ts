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

export async function runCheckoutTurnstile(container: HTMLElement | null, siteKey: string, signal: AbortSignal) {
    if (!container) throw failure();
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
                action: CHECKOUT_CHALLENGE_ACTION,
                execution: "execute",
                appearance: "interaction-only",
                size: container.clientWidth < 300 ? "compact" : "flexible",
                retry: "never",
                "response-field": false,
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
    }
}
