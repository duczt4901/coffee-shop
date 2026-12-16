import { homeContent as content } from "@/data/page-content";
import { ProductCard } from "@/components/commerce/ProductCard";
import { products } from "@/data/products";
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
                    <li key={product.slug} data-reveal-step={index}>
                        <ProductCard product={product} heading="h3" />
                    </li>
                ))}
            </EditorialReveal>

            <RevealLink href="/san-pham/">
                {content.featured_reveallink_1} <em>{content.featured_em_3}</em>
            </RevealLink>
        </div>
    );
}
