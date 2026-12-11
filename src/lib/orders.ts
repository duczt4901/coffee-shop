import { z } from "zod";
import { cartItemKey, getPurchasableProduct, getShipping, MAX_QUANTITY } from "./commerce";

export const orderSchema = z.object({
    checkoutId: z.string().uuid(),
    customer: z.object({
        name: z.string().trim().min(2).max(100),
        phone: z
            .string()
            .trim()
            .max(20)
            .transform((value) => value.replace(/[\s.-]/g, "").replace(/^\+84/, "0"))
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
});
export type OrderInput = z.infer<typeof orderSchema>;

export function priceOrder(items: OrderInput["items"], shippingFee?: string) {
    const seen = new Set<string>();
    const lines = items.map(({ slug, variationId, quantity }) => {
        const product = getPurchasableProduct({ slug, variationId });
        const key = cartItemKey({ slug, variationId });
        if (!product || seen.has(key)) throw new Error("Sản phẩm không hợp lệ hoặc đã hết hàng. Vui lòng cập nhật giỏ hàng.");
        seen.add(key);
        const lineTotal = product.priceVnd * quantity;
        if (!Number.isSafeInteger(lineTotal)) throw new Error("Giá trị đơn hàng vượt giới hạn cho phép.");
        return { slug, ...(variationId === undefined ? {} : { variationId }), quantity, name: product.name, sizeLabel: product.sizeLabel, unitPrice: product.priceVnd, lineTotal };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const shipping = getShipping(subtotal, shippingFee);
    const total = shipping === null ? null : subtotal + shipping;
    if (!Number.isSafeInteger(subtotal) || (total !== null && !Number.isSafeInteger(total))) throw new Error("Giá trị đơn hàng vượt giới hạn cho phép.");
    return { lines, subtotal, shippingFee: shipping, total };
}
