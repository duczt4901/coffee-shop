import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import { productHeading } from "@/lib/product-url";
import type { Product } from "@/data/products";
import styles from "./Commerce.module.css";

const sizes = "(min-width: 75rem) 53vw, (min-width: 56rem) 46vw, 100vw";

export function ProductMainImage({ product }: { product: Product }) {
    return (
        <div data-product-media data-reveal-wrap data-reveal="block" data-image-reveal-skip className={styles.purchaseMedia}>
            <Image
                src={product.image}
                alt={product.imageAlt || productHeading(product)}
                width={1200}
                height={1200}
                loading="eager"
                revealOnLoad={false}
                fetchPriority="high"
                sizes={sizes}
                className={styles.purchasePackshot}
            />
        </div>
    );
}

export function ProductGallery({ product, title, fallback }: {
    product: Product;
    title: string;
    fallback?: string;
}) {
    const photos = product.gallery?.length
        ? product.gallery
        : fallback ? [{ src: fallback, alt: "Cà phê được phơi sau thu hoạch" }] : [];
    if (!photos.length) return null;

    return (
        <ul role="list" aria-label={title} data-product-gallery className={styles.purchaseGallery}>
            {photos.map(photo => (
                <li key={photo.src}>
                    <Image
                        src={photo.src}
                        alt={photo.alt || productHeading(product)}
                        width={1200}
                        height={photo.src === fallback ? 720 : 1200}
                        loading="lazy"
                        sizes={sizes}
                    />
                </li>
            ))}
        </ul>
    );
}
