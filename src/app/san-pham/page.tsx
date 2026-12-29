import { productsImages as images } from "@/data/page-images";
import { database } from "@/lib/database";
import { BreadcrumbSchema, JsonLd } from "@/components/seo/json-ld";
import { productsContent as content } from "@/data/page-content";
import type { Metadata } from "next";
import Link from "next/link";
import { productHref } from "@/lib/product-url";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import { ProductCard } from "@/components/commerce/ProductCard";
import { products } from "@/data/products";
import { createMetadata } from "@/lib/metadata";
import styles from "./page.module.css";
import print from "@/styles/CoffeePrint.module.css";

export const metadata: Metadata = createMetadata({
    title: "Sản phẩm | Là Vườn Coffee",
    description: "Khám phá bộ sưu tập cà phê Robusta và Arabica, với những hương vị từ cao nguyên Việt Nam.",
    path: "/san-pham/",
});

export default function ProductsPage() {
    const fields: Record<string, unknown> = content;
    const suggestions = [content.products_li_1, content.products_li_2, content.products_li_3].map((label, index) => ({
        label,
        product: products.find(product => product.wooId === fields[`products_pick_${index + 1}`]),
    }));
    return (
        <div className={styles.page}>
            <BreadcrumbSchema path="/san-pham/" />
            <JsonLd data={{
                "@context": "https://schema.org",
                "@type": "ItemList",
                mainEntityOfPage: new URL("/san-pham/", database.site.url).href,
                itemListElement: products.map((product, index) => ({
                    "@type": "ListItem",
                    position: index + 1,
                    url: new URL(productHref(product), database.site.url).href,
                })),
            }} />
            <EditorialReveal>
                <header className={`${styles.intro} ${print.sprigs}`} data-coffee-print="before after">
                    <h1 data-reveal="words">{content.products_h1_1}</h1>
                    <p data-reveal="lines">{content.products_p_1}</p>
                </header>
            </EditorialReveal>

            <section id="bo-suu-tap" className={styles.collection} aria-label="Bộ sưu tập cà phê">
                <EditorialReveal root as="ul" className={styles.productGrid}>
                    {products.map((product, index) => (
                        <li key={product.slug} data-reveal-wrap>
                            <ProductCard product={product} heading="h2" loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : undefined} />
                        </li>
                    ))}
                </EditorialReveal>
            </section>

            <section className={styles.feature} aria-labelledby="coffee-ritual-title">
                <div className={styles.featureImage}>
                    <Image
                        src={images.products_image_coffee_drinks_assortment}
                        alt="Espresso, cappuccino và những tách cà phê cho mỗi ngày"
                        fill
                        sizes="(min-width: 768px) 50vw, 100vw"
                        className={styles.photo}
                    />
                </div>
                <EditorialReveal>
                    <div className={styles.featureCopy}>
                        <h2 data-reveal="words" id="coffee-ritual-title">
                            {content.products_h2_2}
                            <br />
                            {content.products_h2_3}
                        </h2>
                        <ul>
                            {suggestions.map(({ label, product }, index) => (
                                <li key={index} data-reveal="block">
                                    {product ? <Link href={productHref(product)}>{label}</Link> : label}
                                </li>
                            ))}
                        </ul>
                        <RevealLink href="/lien-he/">{content.products_reveallink_1}</RevealLink>
                    </div>
                </EditorialReveal>
            </section>
        </div>
    );
}
