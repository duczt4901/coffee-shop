import { checkoutConfigSchema, fetchWooCommerceCheckoutConfig, wooCommerceOrderConfig } from "./woocommerce-order";
import { z } from "zod";

export const CHECKOUT_POLICY_CRON = "*/3 * * * *";
const policyKey = "current";
const maxAgeSeconds = 24 * 60 * 60;
const snapshotSchema = z.object({ checkedAt: z.number().int().positive(), policy: checkoutConfigSchema });

export interface CheckoutPolicyStore {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options: { expirationTtl: number }): Promise<void>;
}

export async function readCheckoutPolicy(store: CheckoutPolicyStore | undefined) {
    if (!store) return;
    try {
        const raw = await store.get(policyKey);
        if (!raw) return;
        const snapshot = snapshotSchema.safeParse(JSON.parse(raw));
        if (!snapshot.success) return;
        const age = Date.now() - snapshot.data.checkedAt;
        if (age >= 0 && age < maxAgeSeconds * 1000) return snapshot.data.policy;
    } catch {
        console.warn({ event: "checkout_policy_cache_read_failed" });
    }
}

export async function refreshCheckoutPolicy(
    config: NonNullable<ReturnType<typeof wooCommerceOrderConfig>>,
    store: CheckoutPolicyStore | undefined,
    send: typeof fetch = fetch,
) {
    const policy = await fetchWooCommerceCheckoutConfig(config, send);
    if (store) {
        try {
            await store.put(policyKey, JSON.stringify({ checkedAt: Date.now(), policy }), { expirationTtl: maxAgeSeconds });
        } catch {
            console.error({ event: "checkout_policy_cache_write_failed" });
        }
    }
    return policy;
}
