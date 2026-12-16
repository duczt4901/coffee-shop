import Link from "next/link";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import type { Product } from "@/data/products";
import { formatListingPrice } from "@/lib/commerce";
import styles from "./ProductCard.module.css";

export function ProductCard({ product, heading: Heading, loading, fetchPriority }: {
    product: Product;
    heading: "h2" | "h3";
    loading?: "eager" | "lazy";
    fetchPriority?: "high";
}) {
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
                    <span className={styles.sizeLabel}>{product.sizeLabel}</span>
                    {product.badge && <span className={styles.badge}>{product.badge}</span>}
                </div>
                <div className={styles.details} data-product-details>
                    <Heading className={styles.name}>{product.name}</Heading>
                    <p className={styles.price}>{product.available ? formatListingPrice(product.priceVnd) : "Hết hàng"}</p>
                </div>
            </article>
        </Link>
    );
}
