import { getProduct, type Product } from "../data/products";

type ProductSelection = { slug: string; variationId?: number };
export type CartItem = ProductSelection & { quantity: number };
type ProductOption = Pick<Product, "sizeLabel" | "priceVnd" | "available"> & { id?: number };
export const CHECKOUT_ENABLED = true;
export const FREE_SHIPPING_THRESHOLD = 500000;
export const MAX_QUANTITY = 99;
const priceFormatter = new Intl.NumberFormat("vi-VN");
export const formatPrice = (amount: number) => `${priceFormatter.format(amount)} ₫`;
export const withFreeShippingAmount = (text: string) => text.replaceAll("{free_shipping}", formatPrice(FREE_SHIPPING_THRESHOLD));
export const formatListingPrice = (amount: number) => `${priceFormatter.format(amount)} vnđ`;

export function getProductOptions(product: Product): ProductOption[] {
    return product.variations ?? [{ sizeLabel: product.sizeLabel, priceVnd: product.priceVnd, available: product.available }];
}

export function getInitialProductOption(product: Product, variationId?: number): ProductOption {
    const options = getProductOptions(product);
    return options.find(option => option.available && option.id === variationId)
        ?? options.find(option => option.available && option.sizeLabel === product.sizeLabel)
        ?? options.find(option => option.available)
        ?? options[0];
}

export function cartItemKey({ slug, variationId }: ProductSelection) {
    return variationId === undefined ? slug : `${slug}~${variationId}`;
}

export function getPurchasableProduct({ slug, variationId }: ProductSelection) {
    const product = getProduct(slug);
    if (!product?.available) return;
    if (!product.variations) return variationId === undefined ? product : undefined;
    const option = product.variations.find(option => option.id === variationId && option.available);
    if (option) return { ...product, sizeLabel: option.sizeLabel, priceVnd: option.priceVnd };
}

export function getCheckoutHref(items: CartItem[]) {
    const params = new URLSearchParams(items.map(item => ["item", `${cartItemKey(item)}:${item.quantity}`]));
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
    return cart.flatMap((item) => {
        const selected = quantities.get(cartItemKey(item));
        return selected ? [{ ...item, quantity: Math.min(selected, item.quantity) }] : [];
    });
}

export function readCart(raw: string): CartItem[] {
    try {
        const value: unknown = JSON.parse(raw);
        if (!Array.isArray(value)) return [];
        const items = new Map<string, CartItem>();
        for (const item of value) {
            if (!item || typeof item.slug !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
            const { slug, variationId } = item;
            if (!getPurchasableProduct({ slug, variationId })) continue;
            const key = cartItemKey({ slug, variationId });
            const quantity = Math.min(MAX_QUANTITY, (items.get(key)?.quantity ?? 0) + item.quantity);
            items.set(key, variationId === undefined ? { slug, quantity } : { slug, variationId, quantity });
        }
        return [...items.values()];
    } catch {
        return [];
    }
}

export function getCartLines(items: CartItem[]) {
    return items.flatMap((item) => {
        const product = getPurchasableProduct(item);
        return product ? [{ ...item, product, lineTotal: product.priceVnd * item.quantity }] : [];
    });
}

export function getShipping(subtotal: number, configuredFee?: string): number | null {
    if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
    if (configuredFee === undefined || configuredFee.trim() === "") return null;
    const fee = Number(configuredFee);
    if (!Number.isSafeInteger(fee) || fee < 0 || fee > 1000000) throw new Error("SHIPPING_FEE_VND is invalid");
    return fee;
}
