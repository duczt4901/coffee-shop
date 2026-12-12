"use client";

import { useState } from "react";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import { pageImageAlt, productsImages } from "@/data/page-images";
import type { Product } from "@/data/products";
import styles from "./Commerce.module.css";

const processPhotos = [
    { src: productsImages.products_image_coffee_cherry_harvest, alt: "Thu hái cà phê chín" },
    { src: productsImages.products_image_sun_dried_coffee_cherries, alt: "Cà phê được phơi sau thu hoạch" },
];

export function ProductGallery({ product, title }: { product: Product; title: string }) {
    const [selection, setSelection] = useState<number | null>(null);
    const selectedIndex = selection ?? 0;
    const primary = { src: product.image, alt: product.imageAlt || product.name };
    const photos = [primary, ...(product.gallery?.length ? product.gallery : processPhotos)];
    const selected = photos[selectedIndex] ?? primary;
    const alt = pageImageAlt[selected.src] || selected.alt || `Ảnh ${selectedIndex + 1} của ${product.name}`;

    return (
        <div className={styles.purchaseGallery} data-reveal-skip data-image-reveal-skip>
            {photos.length > 1 && (
                <ul aria-label={title} className={styles.purchaseThumbnails} role="list">
                    {photos.map(({ src, alt }, index) => (
                        <li key={src}>
                            <button
                                type="button"
                                className={styles.purchaseThumbnail}
                                aria-label={`Xem ảnh ${index + 1} · ${pageImageAlt[src] || alt || product.name}`}
                                aria-pressed={index === selectedIndex}
                                aria-controls="product-gallery-image"
                                onClick={() => {
                                    if (index !== selectedIndex) setSelection(index);
                                }}
                            >
                                <Image src={src} alt="" width={72} height={72} sizes="72px" fetchPriority="low" placeholder="empty" revealOnLoad={false} className={styles.purchaseThumbnailImage} />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <div id="product-gallery-image" data-product-media className={styles.purchaseMedia} style={{ backgroundColor: `color-mix(in srgb, ${product.accent} 5%, var(--background))` }}>
                <Image
                    key={selected.src}
                    src={selected.src}
                    alt={alt}
                    width={1200}
                    height={1200}
                    loading="eager"
                    placeholder={selection === null ? undefined : "empty"}
                    revealOnLoad={selection !== null}
                    fetchPriority={selected === primary ? "high" : undefined}
                    sizes={selected === primary
                        ? "(min-width: 48rem) 32vw, 76vw"
                        : "(min-width: 48rem) 42vw, calc(100vw - 2rem)"}
                    className={selected === primary ? styles.purchasePackshot : styles.purchaseGalleryPhoto}
                />
            </div>
        </div>
    );
}
