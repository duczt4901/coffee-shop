import { BrandMark } from "@/components/layout/BrandIntro";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { FeaturedProductsSection } from "@/components/sections/home-page";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { ImageReveal } from "@/components/ui/ImageReveal";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { FACEBOOK_URL } from "@/data/contact";
import { storyContent as content } from "@/data/page-content";
import { homeImages, storyImages as images, wholesaleImages } from "@/data/page-images";
import { ProcessSteps, StepNumber } from "@/components/sections/ProcessSteps";
import styles from "./page.module.css";

const chapters = [
    {
        id: "story-intake-title",
        title: content.story_step_intake_title,
        description: content.story_step_intake_description,
        photo: images.story_image_lam_dong_coffee_farm_panorama,
        alt: "Vùng trồng cà phê ở Lâm Đồng",
    },
    {
        id: "story-batch-title",
        title: content.story_step_batch_title,
        description: content.story_step_batch_description,
        photo: homeImages.home_image_coffee_processing_stages,
        alt: "Quả và nhân cà phê sau các công đoạn sơ chế",
    },
    {
        id: "story-roast-title",
        title: content.story_step_roast_title,
        description: content.story_step_roast_description,
        photo: images.story_image_coffee_roast_levels,
        alt: "Màu hạt cà phê ở các mức rang khác nhau",
    },
    {
        id: "story-heat-title",
        title: content.story_step_heat_title,
        description: content.story_step_heat_description,
        photo: homeImages.home_image_coffee_beans_winnowing,
        alt: "Hạt cà phê trong nia tre",
    },
    {
        id: "story-quality-title",
        title: content.story_step_quality_title,
        description: content.story_step_quality_description,
        photo: homeImages.home_image_journey_drinks,
        alt: "Các tách cà phê sau khi pha",
    },
    {
        id: "story-packing-title",
        title: content.story_step_packing_title,
        description: content.story_step_packing_description,
        photo: wholesaleImages.wholesale_image_benefit_4,
        alt: "Các dòng cà phê đóng túi của Là Vườn",
    },
];

export default function StoryPage() {
    return (
        <article className={styles.page} data-story-page>
            <BreadcrumbSchema path="/cau-chuyen/" />
            <section aria-labelledby="story-title">
                <EditorialReveal as="header" className={styles.opening}>
                    <div className={styles.intro} data-story-intro>
                        <div className={styles.ornament} data-reveal="block" aria-hidden="true"><BrandMark /></div>
                        <p className={styles.eyebrow} data-reveal="block">{content.story_chapter_1}</p>
                        <h1 id="story-title" data-reveal="words">
                            {content.story_h1_title}
                        </h1>
                        <p className={styles.introLede} data-reveal="lines">{content.story_lede_1}</p>
                    </div>
                </EditorialReveal>
                <figure className={styles.panorama} data-coffee-print="before after bottom">
                    <StoryPhoto className={styles.openingPhoto} src={images.story_image_lam_dong_coffee_farm} alt="Vùng trồng cà phê trên cao nguyên" sizes="(min-width: 120rem) calc(100vw - 8rem), (min-width: 48rem) 93.334vw, calc(100vw - 2rem)" opening />
                </figure>
            </section>

            <div className={styles.journey}>
                <EditorialReveal as="header" className={styles.heading}>
                    <h2 data-reveal="words">{content.story_step_heading}</h2>
                </EditorialReveal>
                <ProcessSteps steps={chapters} journey>
                    <section aria-labelledby="story-brew-title">
                        <figure className={styles.brew} data-coffee-print="before bottom">
                            <StepNumber value={chapters.length + 1} />
                            <StoryPhoto className={styles.brewPhoto} src={images.story_image_coffee_drinks_assortment} alt="Những tách cà phê đã hoàn thiện" sizes="(min-width: 98rem) 70rem, (min-width: 62rem) 72vw, (min-width: 34rem) 31.25rem, (min-width: 24rem) calc(100vw - 2.5rem), calc(100vw - 2rem)" />
                            <figcaption>
                                <EditorialReveal className={styles.brewHeading}>
                                    <h3 id="story-brew-title" data-reveal="words">{content.story_step_brew_title}</h3>
                                    <p className={styles.brewLede} data-reveal="lines">{content.story_step_brew_description}</p>
                                    <p className={styles.caption} data-reveal="block">{content.story_step_brew_note}</p>
                                </EditorialReveal>
                            </figcaption>
                        </figure>
                    </section>
                </ProcessSteps>
            </div>

            <FeaturedProductsSection />
            <p className={styles.follow}><a href={FACEBOOK_URL}>Theo dõi Là Vườn trên Facebook <span aria-hidden="true">↗</span></a></p>
        </article>
    );
}

function StoryPhoto({ src, alt, sizes, className, opening }: { src: string; alt: string; sizes: string; className: string; opening?: boolean }) {
    return (
        <div className={`${styles.photo} ${className}`} data-image-reveal-skip={opening ? undefined : true}>
            <ImageReveal parallax={32}>
                <SkeletonImage src={src} alt={alt} fill sizes={sizes} loading={opening ? "eager" : "lazy"} fetchPriority={opening ? "high" : undefined} />
            </ImageReveal>
        </div>
    );
}
