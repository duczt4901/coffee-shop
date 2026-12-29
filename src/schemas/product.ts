import { z } from "zod";

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const imagePath = z.string().regex(/^\/images\/products\/wp-\d+-[a-f0-9]{16}\.(?:webp|png|jpg)$/);
const priceVnd = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

export const productSchema = z.object({
    wooId: z.number().int().positive(),
    slug,
    sku: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/).optional(),
    name: text,
    category: text,
    tagline: text,
    sizeLabel: text,
    priceVnd,
    variations: z.array(z.object({ id: z.number().int().positive(), sizeLabel: text, priceVnd, available: z.boolean() })).min(1).optional(),
    image: imagePath,
    imageAlt: text.optional(),
    gallery: z.array(z.object({ src: imagePath, alt: z.string() })).optional(),
    accent: z.string().regex(/^#[a-f0-9]{6}$/i),
    origin: text,
    process: text,
    varieties: text,
    altitude: text,
    roast: text,
    labelInfo: z.record(z.string(), text).optional(),
    available: z.boolean(),
    badge: text.optional(),
});

export type Product = z.infer<typeof productSchema>;
