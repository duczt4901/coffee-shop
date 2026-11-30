import { productsImages as images } from "@/data/page-images";
import type { Metadata } from "next";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import { notFound } from "next/navigation";

import { createMetadata } from "@/lib/metadata";
import { getProduct, products } from "@/data/products";
import { EditorialReveal, RevealLine, RevealLink } from "@/components/ui/EditorialReveal";
import { ProductPurchase } from "@/components/commerce/ProductPurchase";

type ProductPageProps = {
    params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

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
          })
        : {};
}

export default async function ProductPage({ params }: ProductPageProps) {
    const { slug } = await params;
    const product = getProduct(slug);

    if (!product) notFound();

    const details = [
        ["Xuất xứ", product.origin],
        ["Sơ chế", product.process],
        ["Giống", product.varieties],
        ["Độ cao", product.altitude],
        ["Mức rang", product.roast],
    ];

    const productDetails = (
        <section data-product-specs aria-labelledby="product-details-title" className="min-w-0 bg-background/90 p-5">
            <h2 id="product-details-title" className="mb-3 font-cormorant text-3xl font-semibold">Về sản phẩm</h2>
            <EditorialReveal>
                <dl className="border-t border-transparent">
                    {details.map(([label, value], index) => (
                        <div key={label} data-reveal-step={index} className="relative grid grid-cols-[minmax(4.25rem,0.7fr)_minmax(0,1.3fr)] gap-3 border-b border-transparent py-4 text-sm">
                            {index === 0 && <RevealLine className="text-foreground/35" />}
                            <RevealLine side="bottom" className="text-foreground/25" />
                            <dt data-reveal="lines" className="uppercase text-foreground/70">
                                {label}
                            </dt>
                            <dd data-reveal="lines" className="text-right font-medium">
                                {value}
                            </dd>
                        </div>
                    ))}
                </dl>
            </EditorialReveal>

            <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="flex min-h-32 flex-col justify-between gap-3 bg-foreground/5 p-3">
                    <strong className="font-cormorant text-2xl">Nông hộ Lâm Đồng</strong>
                    <span className="text-sm">Đồng hành sản xuất</span>
                </div>
                <div className="flex min-h-32 flex-col justify-between gap-3 bg-foreground/5 p-3">
                    <strong className="font-cormorant text-2xl">Thu hoạch chọn lọc</strong>
                    <span className="text-sm">Ưu tiên trái chín</span>
                </div>
            </div>
        </section>
    );

    return (
        <article className="bg-background text-foreground">
            <ProductPurchase key={product.slug} product={product} details={productDetails} />

            {!!product.gallery?.length && (
                <section className="px-page pb-16" aria-labelledby="product-gallery-title">
                    <h2 id="product-gallery-title" className="mb-5 font-cormorant text-3xl">Ảnh sản phẩm</h2>
                    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3" role="list">
                        {product.gallery.map(({ src, alt }) => (
                            <li key={src} className="relative aspect-square">
                                <Image src={src} alt={alt} fill sizes="(min-width: 768px) 30vw, 45vw" className="object-contain" />
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/*
            <section className="px-page py-20 md:py-32" aria-labelledby="product-details-title">
                <div className="grid gap-14 md:grid-cols-2 md:gap-20">
                    <EditorialReveal>
                        <h2 data-reveal="words" id="product-details-title" className="font-cormorant text-[clamp(3.5rem,7vw,7rem)] font-semibold leading-none tracking-[-0.05em]">
                            Về sản phẩm
                        </h2>
                    </EditorialReveal>

                    {productDetails}
                </div>
            </section>
            */}

            <section className="overflow-hidden px-page py-20 md:py-32" style={{ backgroundColor: product.accent }} aria-labelledby="product-story-title">
                <div>
                    <EditorialReveal>
                        <div className="ml-auto max-w-2xl">
                            <h2 data-reveal="words" id="product-story-title" className="font-cormorant text-[clamp(4rem,8vw,8rem)] font-semibold leading-none tracking-[-0.055em]">
                                Cao nguyên
                            </h2>
                            <p data-reveal="lines" className="mt-8 max-w-xl text-base font-medium leading-relaxed md:text-lg">
                                {product.story}
                            </p>
                            <RevealLink href="/cau-chuyen/" variant="border" className="mt-8 text-sm font-semibold uppercase">
                                Đọc câu chuyện
                            </RevealLink>
                        </div>
                    </EditorialReveal>

                    <div className="mt-20 grid gap-6 md:grid-cols-2">
                        <figure>
                            <Image src={images.products_image_sun_dried_coffee_cherries} alt="Cà phê được phơi sau thu hoạch" width={1600} height={900} className="aspect-[4/3] w-full object-cover" />
                            <figcaption className="mt-2 text-xs">Mùa thu hoạch tại cao nguyên Việt Nam</figcaption>
                        </figure>
                        <figure className="md:mt-24">
                            <Image src={images.products_image_coffee_cherry_harvest} alt="Thu hái cà phê chín" width={1600} height={900} className="aspect-[4/3] w-full object-cover" />
                            <figcaption className="mt-2 text-xs">Những trái cà phê được hái chọn lọc</figcaption>
                        </figure>
                    </div>
                </div>
            </section>
        </article>
    );
}
