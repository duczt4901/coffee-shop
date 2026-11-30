import { getProduct } from "../data/products";

export type CartItem = { slug: string; quantity: number };
export const CHECKOUT_ENABLED = true;
export const FREE_SHIPPING_THRESHOLD = 500000;
export const MAX_QUANTITY = 99;
const priceFormatter = new Intl.NumberFormat("vi-VN");
export const formatPrice = (amount: number) => `${priceFormatter.format(amount)} ₫`;
export const withFreeShippingAmount = (text: string) => text.replaceAll("{free_shipping}", formatPrice(FREE_SHIPPING_THRESHOLD));
export const formatListingPrice = (amount: number) => `${priceFormatter.format(amount)} vnđ`;

export function getCheckoutHref(items: CartItem[]) {
    const params = new URLSearchParams(items.map(({ slug, quantity }) => ["item", `${slug}:${quantity}`]));
    return `/thanh-toan/?${params}`;
}

export function getCheckoutItems(cart: CartItem[], requested: string[]) {
    if (!requested.length) return cart;

    const quantities = new Map<string, number>();
    for (const value of requested) {
        const match = /^([^:]+):([1-9]\d*)$/.exec(value);
        if (!match) continue;
        const quantity = Number(match[2]);
        if (quantity <= MAX_QUANTITY) quantities.set(match[1], quantity);
    }
    return cart.flatMap(({ slug, quantity }) => {
        const selected = quantities.get(slug);
        return selected ? [{ slug, quantity: Math.min(selected, quantity) }] : [];
    });
}

export function readCart(raw: string): CartItem[] {
    try {
        const value: unknown = JSON.parse(raw);
        if (!Array.isArray(value)) return [];
        const items = new Map<string, number>();
        for (const item of value) {
            if (!item || typeof item.slug !== "string" || !getProduct(item.slug)?.available || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
            items.set(item.slug, Math.min(MAX_QUANTITY, (items.get(item.slug) ?? 0) + item.quantity));
        }
        return [...items].map(([slug, quantity]) => ({ slug, quantity }));
    } catch {
        return [];
    }
}

export function getCartLines(items: CartItem[]) {
    return items.flatMap((item) => {
        const product = getProduct(item.slug);
        return product?.available ? [{ ...item, product, lineTotal: product.priceVnd * item.quantity }] : [];
    });
}

export function getShipping(subtotal: number, configuredFee?: string): number | null {
    if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
    if (configuredFee === undefined || configuredFee.trim() === "") return null;
    const fee = Number(configuredFee);
    if (!Number.isSafeInteger(fee) || fee < 0 || fee > 1000000) throw new Error("SHIPPING_FEE_VND is invalid");
    return fee;
}
