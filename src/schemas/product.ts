import { z } from "zod";

const text = z.string().trim().min(1);
const imagePath = z.string().regex(/^\/images\/products\/wp-\d+-[a-f0-9]{16}\.(?:webp|png|jpg)$/);

export const productSchema = z.object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: text,
    category: text,
    tagline: text,
    sizeLabel: text,
    priceVnd: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    image: imagePath,
    imageAlt: text.optional(),
    gallery: z.array(z.object({ src: imagePath, alt: z.string() })).optional(),
    accent: z.string().regex(/^#[a-f0-9]{6}$/i),
    origin: text,
    process: text,
    varieties: text,
    altitude: text,
    roast: text,
    story: text,
    available: z.boolean(),
    badge: text.optional(),
});

export type Product = z.infer<typeof productSchema>;
