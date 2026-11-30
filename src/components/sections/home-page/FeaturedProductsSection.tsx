import { homeContent as content } from "@/data/page-content";
import React from "react";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import Link from "next/link";
import { products } from "@/data/products";
import { formatListingPrice } from "@/lib/commerce";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";

export function FeaturedProductsSection() {
    return (
        <section className="px-page pb-section-large font-cormorant flex flex-col" aria-labelledby="product-title">
            <EditorialReveal>
                <header className="flex flex-col items-center justify-center px-3 py-section-large text-center md:px-6">
                    <p data-reveal="block" className="mb-8 text-[clamp(0.8rem,1vw,1rem)] italic">
                        {content.featured_p_1}
                    </p>
                    <h2
                        data-reveal="words"
                        id="product-title"
                        className="text-[clamp(2.75rem,14vw,3.75rem)] font-medium uppercase leading-none tracking-[-0.06em] md:text-[clamp(3.75rem,8.5vw,10rem)]"
                    >
                        <em className="font-normal lowercase">{content.featured_em_1}</em> {content.featured_h2_1}
                        <br /> <em className="font-normal lowercase">{content.featured_em_2}</em> {content.featured_h2_2}
                    </h2>
                </header>
            </EditorialReveal>

            <FeaturedProducts />
        </section>
    );
}

export function FeaturedProducts({ limit = products.length }: { limit?: number }) {
    return (
        <div className="flex flex-col items-center gap-20">
            <EditorialReveal>
                <div className="grid grid-cols-2 gap-x-3 gap-y-8 self-stretch sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
                    {products.slice(0, limit).map((product, index) => (
                        <article key={product.slug} data-reveal-step={index} className="group">
                            {/* Product image */}
                            <Link
                                data-reveal="block"
                                href={`/san-pham/${product.slug}/`}
                                className="relative flex aspect-4/5 items-center justify-center overflow-hidden bg-[#ede8dd]"
                                aria-label={`Xem ${product.name}`}
                            >
                                <Image
                                    src={product.image}
                                    alt={product.imageAlt || product.name}
                                    width={800}
                                    height={1000}
                                    sizes="(min-width: 1024px) 16vw, 33vw"
                                    className="h-auto w-2/3 object-contain transition-transform duration-120 group-hover:scale-[1.02]"
                                    style={{ objectFit: "contain" }}
                                />

                                {product.badge && (
                                    <span className="absolute bottom-4 left-4 bg-[#b64d4e] px-1.5 py-0.5 text-xs font-medium uppercase leading-none text-white">{product.badge}</span>
                                )}
                            </Link>
                            {/* Product info */}
                            <div data-product-details className="pt-4 sm:pt-7">
                                <h3 className="text-xs text-[clamp(1rem,1.2vw,1.2rem)] leading-tight tracking-[-0.02em] text-neutral-800 font-semibold">
                                    <Link href={`/san-pham/${product.slug}/`}>
                                        {product.name} {product.sizeLabel}
                                    </Link>
                                </h3>

                                <p className="mt-1 text-[clamp(1rem,1.2vw,1.2rem)] text-neutral-400">{formatListingPrice(product.priceVnd)}</p>
                            </div>
                        </article>
                    ))}
                </div>
            </EditorialReveal>

            <RevealLink href="/san-pham/">
                {content.featured_reveallink_1} <em>{content.featured_em_3}</em>
            </RevealLink>
        </div>
    );
}
