import { products, type Product } from "@/data/products";

export function wholesaleHref(product?: Product, variationId?: number, sample = false) {
    const params = new URLSearchParams();
    params.set("chu-de", sample ? "mau-thu" : "ban-si");
    if (product) {
        params.set("hat", product.category.toLowerCase());
        params.set("sp", String(product.wooId));
        if (variationId) params.set("goi", String(variationId));
    }
    if (sample) params.set("mau-thu", "1");
    if (!product) params.set("bao-gia", "1");
    return `/lien-he/?${params}#footer-consultation-title`;
}

export function wholesaleSelection(params: Pick<URLSearchParams, "get">) {
    const coffee = params.get("hat");
    const product = products.find(item => String(item.wooId) === params.get("sp") && item.category.toLowerCase() === coffee);
    if (!product) return coffee === "robusta" ? "Robusta" : coffee === "arabica" ? "Arabica" : "";

    const size = product.variations
        ? product.variations.find(option => String(option.id) === params.get("goi"))?.sizeLabel
        : product.sizeLabel;
    return size ? `${product.name} · ${size}` : product.name;
}
