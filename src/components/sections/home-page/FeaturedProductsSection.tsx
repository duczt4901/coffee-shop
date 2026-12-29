import { homeContent as content } from "@/data/page-content";
import { ProductCard } from "@/components/commerce/ProductCard";
import { products } from "@/data/products";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import print from "@/styles/CoffeePrint.module.css";
import styles from "./FeaturedProductsSection.module.css";

export function FeaturedProductsSection() {
    return (
        <section className={styles.catalogSection} aria-labelledby="product-title">
            <EditorialReveal as="header" className={`${styles.sectionHeading} ${print.sprigs}`} data-coffee-print="before after">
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

export function FeaturedProducts({ limit = products.length, className = "", excludeSlug }: {
    limit?: number;
    className?: string;
    excludeSlug?: string;
}) {
    const entries = (excludeSlug
        ? products.filter(product => product.slug !== excludeSlug)
        : products).slice(0, limit);
    const shelfClasses = [styles.productShelf, className].filter(Boolean).join(" ");
    return (
        <div className={shelfClasses}>
            {entries.length > 0 && <EditorialReveal root as="ul" role="list" className={styles.productGrid}>
                {entries.map(product => (
                    <li key={product.slug} data-reveal-wrap>
                        <ProductCard product={product} heading="h3" />
                    </li>
                ))}
            </EditorialReveal>}

            <RevealLink href="/san-pham/">
                {`${content.featured_reveallink_1} ${content.featured_em_3}`}
            </RevealLink>
        </div>
    );
}
