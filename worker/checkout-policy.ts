import { checkoutConfigSchema, fetchWooCommerceCheckoutConfig, wooCommerceOrderConfig } from "./woocommerce-order";
import { z } from "zod";
import { syncFetch, SyncDeferred, type SyncStore } from "./sync";

export const CHECKOUT_POLICY_CRON = "*/3 * * * *";
const policyKey = "current";
const maxAgeSeconds = 24 * 60 * 60;
const snapshotSchema = z.object({ checkedAt: z.number().int().positive(), policy: checkoutConfigSchema });

export type CheckoutPolicyStore = SyncStore;

export async function readCheckoutPolicy(store: CheckoutPolicyStore | undefined) {
    if (!store) return;
    try {
        const raw = await store.get(policyKey);
        if (!raw) {
            console.info({ event: "checkout_policy_cache_miss" });
            return;
        }
        const snapshot = snapshotSchema.safeParse(JSON.parse(raw));
        if (!snapshot.success) {
            console.warn({ event: "checkout_policy_cache_invalid" });
            return;
        }
        const age = Date.now() - snapshot.data.checkedAt;
        const ageSeconds = Math.floor(age / 1000);
        if (age >= 0 && age < maxAgeSeconds * 1000) {
            console.info({ event: "checkout_policy_cache_hit", ageSeconds });
            return snapshot.data.policy;
        }
        console.warn({ event: "checkout_policy_cache_expired", ageSeconds });
    } catch {
        console.warn({ event: "checkout_policy_cache_read_failed" });
    }
}

export async function refreshCheckoutPolicy(
    config: NonNullable<ReturnType<typeof wooCommerceOrderConfig>>,
    store: CheckoutPolicyStore | undefined,
    send: typeof fetch = fetch,
) {
    let policy;
    try {
        policy = await fetchWooCommerceCheckoutConfig(config, await syncFetch("policy", store, send));
    } catch (error) {
        if (error instanceof SyncDeferred) {
            console.warn({ event: "checkout_policy_deferred", retryAfter: error.seconds });
            throw error;
        }
        console.error({ event: "checkout_policy_source_failed" });
        throw new Error("checkout_policy_source_failed");
    }
    if (!store) return { policy, stored: false };
    try {
        await store.put(policyKey, JSON.stringify({ checkedAt: Date.now(), policy }), { expirationTtl: maxAgeSeconds });
        return { policy, stored: true };
    } catch {
        console.error({ event: "checkout_policy_cache_write_failed" });
        return { policy, stored: false };
    }
}
