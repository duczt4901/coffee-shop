import { productsImages as images } from "@/data/page-images";
import { deliveryAnswer, productQuestions, returnsCopy } from "@/data/faq";
import { faqContent, homeContent, productsContent as content, siteContent, siteSeo } from "@/data/page-content";
import { FaqItem } from "@/app/faq/FaqContent";
import type { Metadata } from "next";
import manifest from "../../../../wordpress/page-fields.json";
import { ExploreSection } from "@/components/sections/ExploreSection";
import { FaqSection } from "@/components/sections/FaqSection";
import { ProductGallery } from "@/components/commerce/ProductGallery";
import { SkeletonHtml } from "@/components/ui/SkeletonHtml";
import Link from "next/link";
import { notFound } from "next/navigation";

import { freeShippingThreshold } from "@/lib/checkout-config";
import { formatPrice } from "@/lib/commerce";
import { createMetadata } from "@/lib/metadata";
import { getProduct, productDescriptions, products, productSeo } from "@/data/products";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { ProductPurchase } from "@/components/commerce/ProductPurchase";
import { FeaturedProducts } from "@/components/sections/home-page/FeaturedProductsSection";
import styles from "./page.module.css";

type ProductPageProps = {
    params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

const labels: Partial<Record<"products_promotion_note" | "products_specs_heading" | "products_description_heading", string>> = content;
const defaults = manifest.products.fields;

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

    const description = productDescriptions[product.slug];
    const promotion = (labels.products_promotion_note ?? defaults.products_promotion_note.default)
        .replaceAll("{free_shipping}", formatPrice(freeShippingThreshold));
    const returnsAnswer = (
        <p>
            {returnsCopy}
            <br />
            <Link href="/lien-he/" className="mt-2 inline-block underline underline-offset-4">{siteContent.site_nav_contact}</Link>
        </p>
    );
    const orderDetails = (
        <>
            <FaqItem id="product-delivery" name="product-purchase" question={faqContent.faq_title_4} answer={
                <>
                    <p>{deliveryAnswer}</p>
                    <p>{homeContent.home_benefit_3_description}</p>
                </>
            } />
            <FaqItem id="product-returns" name="product-purchase" question={content.products_returns_title} answer={returnsAnswer} />
        </>
    );
    const questions = productQuestions.map(item => {
        if (item.id === "q17") return { ...item, id: "storage" };
        if (item.id === "q25") return { ...item, id: "delivery" };
        if (item.id === "q29") return { id: "returns", question: content.products_returns_title, answer: returnsAnswer };
        return item;
    });

    return (
        <article data-page="product" className={styles.product}>
            <BreadcrumbSchema path={productPath} items={breadcrumb} seo={productSeo[slug]} />
            <ProductPurchase key={product.slug} product={product} promotion={promotion} orderDetails={orderDetails}>
                <EditorialReveal as="section" data-section="product-specifications" className={styles.specifications} aria-labelledby="product-specs-title">
                    <h2 id="product-specs-title" data-reveal="words">
                        {labels.products_specs_heading || defaults.products_specs_heading.default}
                    </h2>
                    <dl data-product-specs>
                        {details.map(([label, value], index) => (
                            <div key={label} data-reveal="block" data-reveal-step={index}>
                                <dt className={styles.label}>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                </EditorialReveal>
                <EditorialReveal as="section" data-section="product-description" data-product-information className={styles.information} aria-labelledby="product-information-title">
                    <h2 id="product-information-title" data-reveal="words">
                        {labels.products_description_heading || defaults.products_description_heading.default}
                    </h2>
                    <div data-product-description>
                        <SkeletonHtml html={description} className={styles.description} />
                    </div>
                </EditorialReveal>
                <ProductGallery
                    product={product}
                    title={content.products_gallery_title}
                    fallback={/<img\b/i.test(description) ? undefined : images.products_image_sun_dried_coffee_cherries}
                />
            </ProductPurchase>

            <ExploreSection />
            <FaqSection
                id="product-faq"
                title={faqContent.faq_h1_1}
                questions={questions}
                className={styles.faq}
                headingClassName={styles.heading}
            />
            <section data-section="related-products" className="pb-section" aria-labelledby="product-related-title">
                <h2 id="product-related-title" className={styles.heading}>{content.products_h2_2} {content.products_h2_3}</h2>
                <FeaturedProducts excludeSlug={product.slug} limit={4} />
            </section>
        </article>
    );
}
