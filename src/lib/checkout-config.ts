import { homeContent } from "../data/page-content";

// Older storefront snapshots predate the numeric Benefits field.
export const freeShippingThreshold = "home_free_shipping_threshold" in homeContent
    && typeof homeContent.home_free_shipping_threshold === "number"
    ? homeContent.home_free_shipping_threshold : 500_000;

type ShippingPolicy = {
    freeShippingThreshold: number | null;
    shippingFee: number | null;
};

export const shippingFee = "home_shipping_fee" in homeContent && typeof homeContent.home_shipping_fee === "number"
    ? homeContent.home_shipping_fee : 30_000;
export const shippingPolicy: ShippingPolicy = { freeShippingThreshold, shippingFee };
export type CheckoutConfig = ShippingPolicy & { enabled: boolean };
export type StorefrontCheckoutConfig = CheckoutConfig & { turnstileSiteKey: string; purchaseMeasurementId?: string };

export function getShipping(subtotal: number, config: ShippingPolicy): number | null {
    return config.freeShippingThreshold !== null && subtotal >= config.freeShippingThreshold ? 0 : config.shippingFee;
}

function validAmount(value: unknown) {
    return value === null || (typeof value === "number" && Number.isSafeInteger(value) && value >= 0);
}

export async function loadCheckoutConfig(signal: AbortSignal): Promise<StorefrontCheckoutConfig> {
    if (process.env.NEXT_PUBLIC_LAVUON_PREVIEW === "true") {
        return { ...shippingPolicy, enabled: false, turnstileSiteKey: "" };
    }
    const response = await fetch("/api/checkout-config", {
        cache: "no-store",
        signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    });
    if (!response.ok) throw new Error("checkout_config_unavailable");
    const config = await response.json() as StorefrontCheckoutConfig;
    if (typeof config?.enabled !== "boolean" || !validAmount(config.shippingFee) || !validAmount(config.freeShippingThreshold)) {
        throw new Error("checkout_config_unavailable");
    }
    if (typeof config.turnstileSiteKey !== "string" || !config.turnstileSiteKey.trim()) {
        throw new Error("checkout_challenge_unavailable");
    }
    return config;
}
