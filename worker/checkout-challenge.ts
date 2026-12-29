import { CHECKOUT_CHALLENGE_ACTION } from "../src/lib/checkout-challenge";
export { LOOKUP_CHALLENGE_ACTION } from "../src/lib/checkout-challenge";

export interface CheckoutChallengeEnv {
    TURNSTILE_SITE_KEY?: string;
    TURNSTILE_SECRET_KEY?: string;
}

const testSecret = "1x0000000000000000000000000000000AA";
const isTestKey = (value: string) => /^[123]x0{20,}[A-Z]{2}$/.test(value);

export function checkoutChallengeConfig(env: CheckoutChallengeEnv, hostname: string) {
    const siteKey = env.TURNSTILE_SITE_KEY?.trim();
    const secret = env.TURNSTILE_SECRET_KEY?.trim();
    if (!siteKey || !secret) return;
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
    if (!local && (isTestKey(siteKey) || isTestKey(secret))) return;
    return { siteKey, secret, test: local && isTestKey(siteKey) && secret === testSecret };
}

export async function verifyCheckoutChallenge(token: string, hostname: string, config: NonNullable<ReturnType<typeof checkoutChallengeConfig>>, send: typeof fetch, action = CHECKOUT_CHALLENGE_ACTION) {
    const response = await send("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({ secret: config.secret, response: token }),
        redirect: "manual",
        signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) throw new Error("turnstile_unavailable");
    const result: { success?: unknown; hostname?: unknown; action?: unknown; "error-codes"?: unknown } | null = await response.json();
    if (typeof result?.success !== "boolean") throw new Error("turnstile_invalid_response");
    const errors = result["error-codes"];
    if (Array.isArray(errors) && errors.some(code => ["invalid-input-secret", "missing-input-secret", "internal-error"].includes(code))) {
        throw new Error("turnstile_unavailable");
    }
    return result.success === true && (config.test
        ? result.hostname === "example.com"
        : result.hostname === hostname && result.action === action);
}
