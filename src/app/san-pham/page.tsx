import { productsImages as images } from "@/data/page-images";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { productsContent as content } from "@/data/page-content";
import type { Metadata } from "next";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import Link from "next/link";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import { products } from "@/data/products";
import { formatListingPrice } from "@/lib/commerce";
import { createMetadata } from "@/lib/metadata";
import styles from "./page.module.css";

export const metadata: Metadata = createMetadata({
    title: "Sản phẩm | Là Vườn Coffee",
    description: "Khám phá bộ sưu tập cà phê Robusta và Arabica, với những hương vị từ cao nguyên Việt Nam.",
    path: "/san-pham/",
});

export default function ProductsPage() {
    return (
        <div className={styles.page}>
            <BreadcrumbSchema path="/san-pham/" />
            <EditorialReveal>
                <header className={styles.intro}>
                    <h1 data-reveal="words">{content.products_h1_1}</h1>
                    <p data-reveal="lines">{content.products_p_1}</p>
                </header>
            </EditorialReveal>

            <section id="bo-suu-tap" className={styles.collection} aria-label="Bộ sưu tập cà phê">
                <ul className={styles.productGrid}>
                    {products.map((product, index) => (
                        <li key={product.slug} data-reveal-step={index + 1}>
                            <EditorialReveal>
                                <div>
                                    <Link href={`/san-pham/${product.slug}/`} className={styles.productCard}>
                                        <div data-reveal="block" className={styles.productImage}>
                                            <Image
                                                src={product.image}
                                                alt={product.imageAlt || product.name}
                                                fill
                                                sizes="(min-width: 1024px) 25vw, 50vw"
                                                loading="eager"
                                                fetchPriority={index === 0 ? "high" : undefined}
                                                className={styles.packshot}
                                                style={{ objectFit: "contain" }}
                                            />
                                            <span className={styles.sizeLabel}>{product.sizeLabel}</span>
                                            {product.badge && <span className={styles.badge}>{product.badge}</span>}
                                        </div>
                                        <div data-product-details className={styles.productInfo}>
                                            <h2>{product.name}</h2>
                                            <p>{product.available ? formatListingPrice(product.priceVnd) : "Hết hàng"}</p>
                                        </div>
                                    </Link>
                                </div>
                            </EditorialReveal>
                        </li>
                    ))}
                </ul>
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
                            <li data-reveal="lines">{content.products_li_1}</li>
                            <li data-reveal="lines">{content.products_li_2}</li>
                            <li data-reveal="lines">{content.products_li_3}</li>
                        </ul>
                        <RevealLink href="#bo-suu-tap">{content.products_reveallink_1}</RevealLink>
                    </div>
                </EditorialReveal>
            </section>
        </div>
    );
}
