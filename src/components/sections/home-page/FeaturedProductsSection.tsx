import { homeContent as content } from "@/data/page-content";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import Link from "next/link";
import { products } from "@/data/products";
import { formatListingPrice } from "@/lib/commerce";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import styles from "./FeaturedProductsSection.module.css";

export function FeaturedProductsSection() {
    return (
        <section className={styles.catalogSection} aria-labelledby="product-title">
            <EditorialReveal as="header" className={styles.sectionHeading}>
                <p data-reveal="block" className={styles.sectionKicker}>
                    {content.featured_p_1}
                </p>
                <h2
                    data-reveal="words"
                    id="product-title"
                    className={styles.sectionTitle}
                >
                    <em>{content.featured_em_1}</em> {content.featured_h2_1}
                    <br /> <em>{content.featured_em_2}</em> {content.featured_h2_2}
                </h2>
            </EditorialReveal>

            <FeaturedProducts />
        </section>
    );
}

export function FeaturedProducts({ limit = products.length, align = "center", className = "" }: { limit?: number; align?: "center" | "start"; className?: string }) {
    const shelfClasses = [styles.productShelf, align === "start" && styles.alignStart, className].filter(Boolean).join(" ");
    return (
        <div className={shelfClasses}>
            <EditorialReveal as="ul" role="list" className={styles.productGrid}>
                {products.slice(0, limit).map((product, index) => (
                    <li key={product.slug} data-reveal-step={index} className={styles.productCard}>
                        <Link
                            data-reveal="block"
                            href={`/san-pham/${product.slug}/`}
                            className={styles.productMedia}
                            aria-label={`Xem ${product.name}`}
                        >
                            <Image
                                src={product.image}
                                alt={product.imageAlt || product.name}
                                width={800}
                                height={1000}
                                sizes="(min-width: 1024px) 16vw, 33vw"
                                className={styles.productImage}
                                style={{ objectFit: "contain" }}
                            />

                            {product.badge && (
                                <span className={styles.productBadge}>{product.badge}</span>
                            )}
                        </Link>

                        <div data-product-details className={styles.productDetails}>
                            <h3 className={styles.productName}>
                                <Link href={`/san-pham/${product.slug}/`}>
                                    {product.name} {product.sizeLabel}
                                </Link>
                            </h3>

                            <p className={styles.productPrice}>{product.available ? formatListingPrice(product.priceVnd) : "Hết hàng"}</p>
                        </div>
                    </li>
                ))}
            </EditorialReveal>

            <RevealLink href="/san-pham/">
                {content.featured_reveallink_1} <em>{content.featured_em_3}</em>
            </RevealLink>
        </div>
    );
}
