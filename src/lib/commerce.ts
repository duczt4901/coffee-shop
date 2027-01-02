import { getProduct, products, type Product } from "../data/products";

type ProductSelection = { slug: string; variationId?: number };
export type CartItem = ProductSelection & { quantity: number };
export type CheckoutType = "cart" | "buy_now";
type ProductOption = Pick<Product, "sizeLabel" | "priceVnd" | "available"> & { id?: number };
export const MAX_QUANTITY = 99;
export const normalizePhone = (value: string) => value.trim().replace(/[\s.-]/g, "").replace(/^\+84/, "0");
const priceFormatter = new Intl.NumberFormat("vi-VN");
export const formatPrice = (amount: number) => `${priceFormatter.format(amount)} ₫`;
export const formatListingPrice = formatPrice;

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

// Retired v1 cart keys identify WooCommerce records, never storefront routes.
const retiredCartKeys = new Map([
    ["trung-toan-coffee-robusta", 17],
    ["trung-toan-coffee-arabica", 19],
    ["trung-toan-coffee-robusta-500g", 21],
    ["trung-toan-coffee-robusta-1000g", 23],
]);

function cartProduct(key: string) {
    const id = retiredCartKeys.get(key);
    if (id !== undefined) return products.find(item => item.wooId === id);
    return getProduct(key) ?? products.find(item => item.sku === key);
}

function cartKeyFor(key: string) {
    const product = cartProduct(key);
    return product?.sku ?? product?.slug ?? key;
}

export function cartItemKey({ slug, variationId }: ProductSelection) {
    const key = cartKeyFor(slug);
    return variationId === undefined ? key : `${key}~${variationId}`;
}

export function getPurchasableProduct({ slug, variationId }: ProductSelection) {
    const product = cartProduct(slug);
    if (!product?.available) return;
    if (!product.variations) return variationId === undefined ? product : undefined;
    const option = product.variations.find(option => option.id === variationId && option.available);
    if (option) return { ...product, sizeLabel: option.sizeLabel, priceVnd: option.priceVnd };
}

export function getBuyNowHref(item: CartItem) {
    const params = new URLSearchParams({ buy: cartKeyFor(item.slug) });
    if (item.variationId !== undefined) params.set("variation", String(item.variationId));
    params.set("qty", String(item.quantity));
    return `/thanh-toan/?${params}`;
}

// A partial or invalid direct link must never turn into an order for the visitor's cart.
export function checkoutSource(params: Pick<URLSearchParams, "getAll">) {
    const buy = params.getAll("buy");
    const variations = params.getAll("variation");
    const qty = params.getAll("qty");
    const legacy = params.getAll("item");
    if (!buy.length && !variations.length && !qty.length && legacy.length <= 1) {
        return { type: "cart" as const, legacy };
    }
    const product = buy.length === 1 && buy[0] ? cartProduct(buy[0]) : undefined;
    const invalid = { type: "invalid" as const, product };
    if (!product || legacy.length || variations.length > 1 || qty.length !== 1 ||
        !/^[1-9]\d*$/.test(qty[0]) || Number(qty[0]) > MAX_QUANTITY) return invalid;
    const variationId = variations.length ? Number(variations[0]) : undefined;
    if (variationId !== undefined && (!Number.isSafeInteger(variationId) || !/^[1-9]\d*$/.test(variations[0]))) return invalid;
    const item = { slug: product.sku ?? product.slug, variationId, quantity: Number(qty[0]) };
    if (!getPurchasableProduct(item)) return invalid;
    return { type: "buy_now" as const, item };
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
        const key = match[1].replace(/^[^~]+/, cartKeyFor);
        if (quantity <= MAX_QUANTITY) quantities.set(key, quantity);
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
            const { variationId } = item;
            const product = getPurchasableProduct(item);
            if (!product) continue;
            const key = cartItemKey(item);
            const previous = items.get(key);
            // A pending v1 order must retry with the exact same payload.
            const slug = retiredCartKeys.has(item.slug) ? item.slug : previous?.slug ?? product.sku ?? product.slug;
            const quantity = Math.min(MAX_QUANTITY, (previous?.quantity ?? 0) + item.quantity);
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
