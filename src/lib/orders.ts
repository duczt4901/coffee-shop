import { z } from "zod";
import { cartItemKey, getPurchasableProduct, MAX_QUANTITY, normalizePhone } from "./commerce";

export const orderSchema = z.object({
    checkoutId: z.string().uuid(),
    customer: z.object({
        name: z.string().trim().min(2).max(100),
        phone: z
            .string()
            .trim()
            .max(20)
            .transform(normalizePhone)
            .pipe(z.string().regex(/^0[35789]\d{8}$/)),
        email: z.string().trim().max(254).email().or(z.literal("")),
        city: z.string().trim().min(2).max(100),
        ward: z.string().trim().min(2).max(100),
        address: z.string().trim().min(5).max(300),
    }),
    items: z
        .array(z.object({ slug: z.string().min(1).max(100), variationId: z.number().int().positive().optional(), quantity: z.number().int().min(1).max(MAX_QUANTITY) }))
        .min(1)
        .max(20),
    notes: z.string().trim().max(1000).default(""),
    website: z.literal("").default(""),
    // An older client can still recover a saved receipt without a complete quote.
    quotedUnitPrices: z.array(z.number().int().nonnegative()).max(20).optional(),
    quotedSizeLabels: z.array(z.string().max(150)).max(20).optional(),
    quotedShippingFee: z.number().int().min(0).max(1000000).nullable().optional(),
});
export type OrderInput = z.infer<typeof orderSchema>;

export class UnavailableOrderLine extends Error {
    constructor(readonly index: number) {
        super("Sản phẩm không hợp lệ hoặc đã hết hàng. Vui lòng cập nhật giỏ hàng.");
    }
}

export function priceOrder(items: OrderInput["items"]) {
    const seen = new Set<string>();
    const lines = items.map(({ slug, variationId, quantity }, index) => {
        const product = getPurchasableProduct({ slug, variationId });
        const key = cartItemKey({ slug, variationId });
        if (!product || seen.has(key)) throw new UnavailableOrderLine(index);
        seen.add(key);
        const lineTotal = product.priceVnd * quantity;
        if (!Number.isSafeInteger(lineTotal)) throw new Error("Giá trị đơn hàng vượt giới hạn cho phép.");
        return { slug, ...(variationId === undefined ? {} : { variationId }), quantity, name: product.name, sizeLabel: product.sizeLabel, unitPrice: product.priceVnd, lineTotal };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    if (!Number.isSafeInteger(subtotal)) throw new Error("Giá trị đơn hàng vượt giới hạn cho phép.");
    return { lines, subtotal };
}
