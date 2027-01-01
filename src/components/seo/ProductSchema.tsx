import { siteSeo } from "@/data/seo";
import { database } from "@/lib/database";
import { productListings } from "@/lib/product-listings";
import { productHeading, productHref } from "@/lib/product-url";
import type { Product } from "@/schemas/product";
import { JsonLd } from "./json-ld";

export function ProductSchema({ product }: { product: Product }) {
    const url = new URL(productHref(product), database.site.url).href;
    const common = {
        description: product.tagline,
        category: product.category,
        additionalProperty: [
            ["Xuất xứ", product.origin], ["Sơ chế", product.process],
            ["Giống", product.varieties], ["Mức rang", product.roast],
        ].filter(([, value]) => value).map(([name, value]) => ({ "@type": "PropertyValue", name, value })),
        brand: { "@type": "Brand", name: database.site.name },
        image: [product.image, ...(product.gallery ?? []).map(photo => photo.src)].map(src => new URL(src, url).href),
    };
    const variants = productListings(product).map(item => ({
        "@type": "Product",
        "@id": item.url + "#product",
        ...common,
        url: item.url,
        name: item.title,
        productID: item.id,
        size: item.size,
        weight: item.grams ? { "@type": "QuantitativeValue", value: item.grams, unitCode: "GRM" } : undefined,
        offers: item.price > 0 ? {
            "@type": "Offer",
            url: item.url,
            priceCurrency: "VND",
            price: item.price,
            availability: item.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: siteSeo.organization ? { "@id": new URL("/#organization", url).href } : undefined,
        } : undefined,
    }));
    const entity = product.variations ? {
        "@type": "ProductGroup",
        "@id": url + "#product",
        ...common,
        url,
        name: productHeading(product),
        productGroupID: String(product.wooId),
        variesBy: ["https://schema.org/size"],
        hasVariant: variants,
    } : variants[0];
    return <JsonLd data={{ "@context": "https://schema.org", ...entity, sku: product.sku, mainEntityOfPage: { "@id": url } }} />;
}
