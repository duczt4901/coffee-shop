import Link from "next/link";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import type { Product } from "@/data/products";
import { formatListingPrice, getProductOptions } from "@/lib/commerce";
import styles from "./ProductCard.module.css";

export function ProductCard({ product, heading: Heading, loading, fetchPriority }: {
    product: Product;
    heading: "h2" | "h3";
    loading?: "eager" | "lazy";
    fetchPriority?: "high";
}) {
    const options = getProductOptions(product);
    const available = options.filter(option => option.available && option.priceVnd > 0);
    const first = available.reduce<(typeof available)[number] | undefined>(
        (best, option) => !best || option.priceVnd < best.priceVnd ? option : best, undefined,
    );
    return (
        <Link href={`/san-pham/${product.slug}/`} className={styles.card} data-product-card>
            <article className={styles.content}>
                <div className={styles.media} data-reveal="block">
                    <SkeletonImage
                        src={product.image}
                        alt={product.imageAlt || product.name}
                        fill
                        sizes="(min-width: 56rem) 25vw, 50vw"
                        loading={loading}
                        fetchPriority={fetchPriority}
                        className={styles.packshot}
                    />
                    <span className={styles.sizes}>
                        {options.map(({ sizeLabel }) => (
                            <span key={sizeLabel} className={styles.sizeLabel}>{sizeLabel}</span>
                        ))}
                    </span>
                    {product.available
                        ? product.badge && <span className={styles.badge}>{product.badge}</span>
                        : <span className={styles.soldOut}><span>Tạm hết hàng</span></span>}
                </div>
                <div className={styles.details} data-product-details>
                    <Heading className={styles.name}>{product.name}</Heading>
                    <p className={styles.origin}>{product.origin}</p>
                    <p className={styles.taste}>{product.tagline}</p>
                    {product.available && first && (
                        <p className={styles.price}>
                            {available.some(option => option.priceVnd !== first.priceVnd) && "Từ "}
                            {formatListingPrice(first.priceVnd)} <span>/ {first.sizeLabel}</span>
                        </p>
                    )}
                </div>
            </article>
        </Link>
    );
}
