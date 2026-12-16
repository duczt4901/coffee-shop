import { productsImages as images } from "@/data/page-images";
import { faqContent, homeContent, productsContent as content, siteContent, siteSeo, storyContent } from "@/data/page-content";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import { SkeletonHtml } from "@/components/ui/SkeletonHtml";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqItem } from "@/app/faq/FaqContent";

import { createMetadata } from "@/lib/metadata";
import { getProduct, productDescriptions, products, productSeo } from "@/data/products";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import { ProductPurchase } from "@/components/commerce/ProductPurchase";
import { FeaturedProducts } from "@/components/sections/home-page/FeaturedProductsSection";
import styles from "./page.module.css";

type ProductPageProps = {
    params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

function storyTextColor(accent: string) {
    const [red, green, blue] = [1, 3, 5].map(offset => {
        const channel = Number.parseInt(accent.slice(offset, offset + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    const contrastWithBlack = (luminance + 0.05) / 0.05;
    const contrastWithWhite = 1.05 / (luminance + 0.05);
    return contrastWithBlack >= contrastWithWhite ? "#000" : "var(--white)";
}

export function generateStaticParams() {
    return products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
    const { slug } = await params;
    const product = getProduct(slug);

    return product
        ? createMetadata({
              title: `${product.name} | Là Vườn Coffee`,
              description: product.tagline,
              path: `/san-pham/${product.slug}/`,
              image: product.image,
              page: productSeo[slug],
          })
        : {};
}

export default async function ProductPage({ params }: ProductPageProps) {
    const { slug } = await params;
    const product = getProduct(slug);

    if (!product) notFound();
    const productPath = `/san-pham/${product.slug}/`;
    const yoastTrail = productSeo[slug]?.breadcrumbs ?? [];
    const breadcrumb = siteSeo.breadcrumbs === false ? [] : [
        ...yoastTrail.filter(item => item.path === "/"),
        { path: "/san-pham/", name: siteContent.site_nav_products },
        { path: productPath, name: yoastTrail.find(item => item.path === productPath)?.name ?? product.name },
    ];

    const details = [
        ["Xuất xứ", product.origin],
        ["Sơ chế", product.process],
        ["Giống", product.varieties],
        ["Độ cao", product.altitude],
        ["Mức rang", product.roast],
        ["Khối lượng", product.variations?.map(option => option.sizeLabel).join(", ") ?? product.sizeLabel],
    ];

    const purchasePolicies = (
        <ul data-product-policies data-reveal-skip className={styles.purchasePolicies} role="list">
            <li>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2.5 16V6.5h13V16m0-6h3.7l2.3 3v3h-2m-4 0h-6m-4 0h-3" />
                    <circle cx="7.5" cy="16" r="2" />
                    <circle cx="17.5" cy="16" r="2" />
                </svg>
                <div>
                    <p>{faqContent.faq_title_4}</p>
                    <p>{homeContent.home_benefit_2_description}</p>
                </div>
            </li>
            <li>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m12 3.5 7.5 4.25v8.5L12 20.5l-7.5-4.25v-8.5L12 3.5Zm-7.5 4.25L12 12m0 8.5V12m0 0 7.5-4.25M8.25 5.6l7.5 4.25" />
                </svg>
                <div>
                    <p>{homeContent.home_benefit_3_title}</p>
                    <p>{homeContent.home_benefit_3_description}</p>
                </div>
            </li>
        </ul>
    );

    const productDetails = (
        <div className={styles.information}>
            <dl data-product-specs className={styles.specifications}>
                {details.map(([label, value]) => (
                    <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
            <section data-product-information className={styles.detailSection} aria-labelledby="product-information-title">
                <h2 id="product-information-title" className={styles.heading}>Thông tin</h2>
                <div data-product-description>
                    <SkeletonHtml html={productDescriptions[product.slug]} className={styles.description} />
                </div>
                <div data-product-accordion className={styles.accordion}>
                    <FaqItem id="product-storage" question={faqContent.faq_title_3} answer={faqContent.faq_question_answer_18} />
                    <FaqItem id="product-delivery" question={faqContent.faq_title_4} answer={
                        <>
                            <p>{faqContent.faq_question_answer_26}</p>
                            <p>{homeContent.home_benefit_3_description}</p>
                        </>
                    } />
                    <FaqItem id="product-returns" question={content.products_returns_title} answer={
                        <p>
                            {faqContent.faq_question_answer_30}
                            <br />
                            <Link href="/lien-he/" className="mt-2 inline-block underline underline-offset-4">{siteContent.site_nav_contact}</Link>
                        </p>
                    } />
                </div>
            </section>
        </div>
    );

    return (
        <article className="bg-background text-foreground">
            <BreadcrumbSchema path={productPath} items={breadcrumb} seo={productSeo[slug]} />
            <ProductPurchase key={product.slug} product={product} details={productDetails} policies={purchasePolicies} galleryTitle={content.products_gallery_title} breadcrumb={breadcrumb} separator={siteSeo.separator} />

            <section className="px-page pb-section" aria-labelledby="product-related-title">
                <h2 id="product-related-title" className={`${styles.heading} ${styles.relatedHeading}`}>{content.products_h2_2} {content.products_h2_3}</h2>
                <FeaturedProducts limit={4} align="start" />
            </section>

            <section
                className={`${styles.story} overflow-hidden px-page py-20 md:py-32`}
                style={{ backgroundColor: product.accent, "--story-foreground": storyTextColor(product.accent) } as CSSProperties}
                aria-labelledby="product-story-title"
            >
                <div>
                    <EditorialReveal>
                        <div className="ml-auto max-w-2xl">
                            <h2 data-reveal="words" id="product-story-title" className="text-[clamp(4rem,8vw,8rem)] font-semibold leading-none tracking-[-0.055em]">
                                {content.products_origin_title}
                            </h2>
                            <p data-reveal="lines" className="body-copy mt-10">
                                {storyContent.story_p_1}
                            </p>
                            <RevealLink href="/cau-chuyen/" variant="border" className={`${styles.storyLink} mt-8 text-sm font-semibold uppercase`}>
                                {content.products_story_cta}
                            </RevealLink>
                        </div>
                    </EditorialReveal>

                    <div className="mt-20 grid gap-6 md:grid-cols-2">
                        <figure>
                            <Image src={images.products_image_sun_dried_coffee_cherries} alt="Cà phê được phơi sau thu hoạch" width={1600} height={900} className="aspect-[4/3] w-full object-cover" />
                            {content.products_drying_caption && <figcaption className="mt-2 text-xs">{content.products_drying_caption}</figcaption>}
                        </figure>
                        <figure className="md:mt-24">
                            <Image src={images.products_image_coffee_cherry_harvest} alt="Thu hái cà phê chín" width={1600} height={900} className="aspect-[4/3] w-full object-cover" />
                            {content.products_harvest_caption && <figcaption className="mt-2 text-xs">{content.products_harvest_caption}</figcaption>}
                        </figure>
                    </div>
                </div>
            </section>
        </article>
    );
}
