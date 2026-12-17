// Same public threshold as the approved Vietnam shipping rule. Revalidate at checkout.
export const freeShippingThreshold = 500000;

export type CheckoutConfig = {
    enabled: boolean;
    freeShippingThreshold: number | null;
    shippingFee: number | null;
};

export type StorefrontCheckoutConfig = CheckoutConfig & { turnstileSiteKey: string };

export function getShipping(subtotal: number, config: CheckoutConfig): number | null {
    return config.freeShippingThreshold !== null && subtotal >= config.freeShippingThreshold ? 0 : config.shippingFee;
}

export async function loadCheckoutConfig(signal: AbortSignal): Promise<StorefrontCheckoutConfig> {
    const response = await fetch("/api/checkout-config", {
        signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    });
    if (!response.ok) throw new Error("checkout_config_unavailable");
    const config = await response.json() as StorefrontCheckoutConfig;
    if (!config?.turnstileSiteKey) throw new Error("checkout_challenge_unavailable");
    return config;
}
