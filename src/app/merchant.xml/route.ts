import { getSeo } from "@/data/seo";
import { productHref } from "@/lib/product-url";
import { products } from "@/data/products";
import { freeShippingThreshold, shippingFee } from "@/lib/checkout-config";
import { database } from "@/lib/database";
import { productListings } from "@/lib/product-listings";

export const dynamic = "force-static";

function escapeXml(text: string) {
    return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function GET() {
    const { name, url, description } = database.site;
    const items = products.filter(product => !getSeo(productHref(product))?.noindex)
        .flatMap(productListings)
        .filter(item => item.price > 0)
        .map(item => {
            const fields = {
                id: item.id, item_group_id: item.groupId, title: item.title, description: item.description,
                link: item.url, image_link: item.image, brand: item.brand, size: item.size,
                product_type: item.productType, product_weight: item.grams ? `${item.grams} g` : undefined,
                condition: "new", availability: item.available ? "in_stock" : "out_of_stock", price: `${item.price} VND`,
            };
            const tags = Object.entries(fields).map(([key, value]) =>
                value ? `<g:${key}>${escapeXml(value)}</g:${key}>` : ""
            ).join("");
            return `<item>${tags}
<g:shipping><g:country>VN</g:country><g:price>${shippingFee} VND</g:price></g:shipping>
<g:free_shipping_threshold><g:country>VN</g:country><g:price_threshold>${freeShippingThreshold} VND</g:price_threshold></g:free_shipping_threshold>
</item>`;
        });
    const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>${escapeXml(name)}</title><link>${escapeXml(url)}</link><description>${escapeXml(getSeo("/")?.description || description)}</description>
${items.join("\n")}
</channel></rss>`;
    return new Response(feed, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
