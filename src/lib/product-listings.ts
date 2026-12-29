import { database } from "./database";
import { getProductOptions } from "./commerce";
import { productHeading, productHref } from "./product-url";
import type { Product } from "@/schemas/product";

export function productListings(product: Product) {
    const base = database.site.url;
    const title = productHeading(product);
    return getProductOptions(product).map(option => ({
        id: String(option.id ?? product.wooId),
        groupId: option.id ? String(product.wooId) : undefined,
        title: title.endsWith(option.sizeLabel) ? title : `${title} – ${option.sizeLabel}`,
        description: product.tagline,
        size: option.sizeLabel,
        url: new URL(productHref(product, option.id), base).href,
        image: new URL(product.image, base).href,
        brand: database.site.name,
        price: option.priceVnd,
        available: product.available && option.available && option.priceVnd > 0,
    }));
}
