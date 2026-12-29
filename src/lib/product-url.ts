import type { Product } from "../schemas/product";

export function productHref(product: Pick<Product, "slug">, variationId?: number) {
    const path = `/san-pham/${product.slug}/`;
    return variationId ? `${path}?variation=${variationId}` : path;
}

export function productHeading(product: Product) {
    if (!/^Là Vườn Coffee (Robusta|Arabica)( (Grand|Large) Pack)?$/.test(product.name)) {
        return product.name;
    }
    const region = product.origin.split(",")[0].trim();
    const detail = product.process === "Honey" ? " Honey" : product.variations ? "" : ` ${product.sizeLabel}`;
    return `Cà phê ${product.category} ${region}${detail}`;
}
