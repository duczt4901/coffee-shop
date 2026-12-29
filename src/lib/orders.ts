import { z } from "zod";
import { cartItemKey, getPurchasableProduct, MAX_QUANTITY, normalizePhone } from "./commerce";

const text = (min: number, max: number) => z.string().trim().min(min).max(max).regex(/^[^<>\p{Cc}]*$/u);
const amount = z.number().int().nonnegative();
export const orderSchema = z.object({
    reference: z.string().uuid(),
    customer: z.object({
        name: text(2, 100),
        phone: z.string().max(100).transform(normalizePhone).pipe(z.string().regex(/^0[35789]\d{8}$/)),
        email: z.string().trim().max(254).email().or(z.literal("")),
        city: text(2, 100),
        ward: text(2, 100),
        address: text(5, 300),
    }),
    items: z.array(z.object({
        slug: text(1, 100), variationId: z.number().int().positive().optional(),
        quantity: z.number().int().min(1).max(MAX_QUANTITY),
    })).min(1).max(20),
    notes: z.string().trim().max(1000).regex(/^[^<>\x00]*$/).default(""),
    website: z.literal("").default(""),
    displayed: z.array(z.object({ price: amount, size: text(1, 100) })).min(1).max(20),
    shippingFee: amount.nullable(),
    shippingThreshold: z.number().int().positive().optional(),
    // Orders accepted by older storefronts have no policy acknowledgement.
    policyAcceptance: z.object({
        terms: z.literal(true), privacy: z.literal(true), version: z.string().regex(/^v1-(?:snapshot|[0-9a-f-]{36})$/i),
    }).optional(),
}).refine(order => order.items.length === order.displayed.length);

export type OrderInput = z.infer<typeof orderSchema>;

export function resolveLines(items: OrderInput["items"]) {
    const seen = new Set<string>();
    return items.map(item => {
        const product = getPurchasableProduct(item);
        const key = cartItemKey(item);
        if (!product?.wooId || seen.has(key)) throw new Error("Sản phẩm không hợp lệ hoặc đã hết hàng.");
        seen.add(key);
        return { product_id: product.wooId, variation_id: item.variationId, quantity: item.quantity, size: product.sizeLabel, price: product.priceVnd };
    });
}
