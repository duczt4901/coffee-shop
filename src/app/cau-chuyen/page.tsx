import type { ReactNode } from "react";
import { BrandMark } from "@/components/layout/BrandIntro";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { FeaturedProductsSection } from "@/components/sections/home-page";
import { EditorialReveal } from "@/components/ui/EditorialReveal";
import { ImageReveal } from "@/components/ui/ImageReveal";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { storyContent as content } from "@/data/page-content";
import { storyImages as images } from "@/data/page-images";
import { EditorialDivider } from "../ve-chung-toi/EditorialHero";
import styles from "./page.module.css";

export default function StoryPage() {
    return (
        <article className={styles.page} data-story-page>
            <BreadcrumbSchema path="/cau-chuyen/" />
            <section className={styles.opening} aria-labelledby="story-title">
                <EditorialReveal>
                    <div className={styles.intro} data-story-intro>
                        <div className={styles.ornament} data-reveal="block" aria-hidden="true"><BrandMark /></div>
                        <p className={styles.eyebrow} data-reveal="block">{content.story_chapter_1}</p>
                        <h1 id="story-title" data-reveal="words">
                            {content.story_h1_1} {content.story_em_1} {content.story_h1_2}
                        </h1>
                        <p className={styles.introTheme} data-reveal="lines">{content.story_eyebrow_1}</p>
                        <p className={styles.introLede} data-reveal="lines">{content.story_lede_1}</p>
                    </div>
                </EditorialReveal>
                <StoryPhoto className={styles.openingPhoto} src={images.story_image_lam_dong_coffee_farm} alt="Vùng trồng cà phê trên cao nguyên" sizes="(width > 768px) 96.67vw, 100vw" opening />
            </section>

            <section className={`${styles.shell} ${styles.split}`} aria-labelledby="story-origin-title">
                <StoryPhoto className={styles.splitPhoto} src={images.story_image_lam_dong_coffee_farm_panorama} alt="Vườn cà phê Lâm Đồng" sizes="(min-width: 768px) 48vw, 100vw" />
                <div className={styles.copy}>
                    <StoryHeading id="story-origin-title" label={content.story_eyebrow_2}>
                        {content.story_h2_1} {content.story_em_2}
                    </StoryHeading>
                    <p className={styles.lead}>{content.story_lede_2}</p>
                    <p>{content.story_p_1}</p>
                    <p className={styles.fact}><strong>{content.story_strong_1}</strong> {content.story_span_1}</p>
                </div>
            </section>

            <div className={styles.shell}><EditorialDivider /></div>

            <div className={`${styles.shell} ${styles.chapters}`}>
                <section className={styles.chapter} aria-labelledby="story-harvest-title">
                    <StoryPhoto className={styles.chapterPhoto} src={images.story_image_coffee_harvest_bucket} alt="Người thu hái những quả cà phê chín" sizes="(min-width: 768px) 48vw, 100vw" />
                    <div className={styles.copy}>
                        <StoryHeading id="story-harvest-title" label={content.story_eyebrow_3}>
                            {content.story_h2_2} {content.story_em_3}
                        </StoryHeading>
                        <p className={styles.lead}>{content.story_lede_3}</p>
                        <p>{content.story_p_2}</p>
                        <p className={styles.fact}><strong>{content.story_strong_2}</strong> {content.story_span_2}</p>
                    </div>
                </section>
                <section className={styles.chapter} aria-labelledby="story-processing-title">
                    <StoryPhoto className={styles.chapterPhoto} src={images.story_image_coffee_drying_beds_aerial} alt="Những mẻ cà phê được phơi thành từng luống" sizes="(min-width: 768px) 48vw, 100vw" />
                    <div className={styles.copy}>
                        <StoryHeading id="story-processing-title" label={content.story_eyebrow_4}>
                            {content.story_h2_3} {content.story_em_4}
                        </StoryHeading>
                        <p>{content.story_p_3}</p>
                        <p>{content.story_p_4}</p>
                    </div>
                </section>
            </div>

            <section className={styles.roast} aria-labelledby="story-roast-title">
                <div className={`${styles.shell} ${styles.split}`}>
                    <div className={styles.copy}>
                        <StoryHeading id="story-roast-title" label={content.story_eyebrow_5}>
                            {content.story_h2_4} {content.story_em_5} {content.story_h2_5}
                        </StoryHeading>
                        <p className={styles.lead}>{content.story_lede_4}</p>
                        <p>{content.story_p_5}</p>
                    </div>
                    <StoryPhoto className={styles.splitPhoto} src={images.story_image_coffee_roast_levels} alt="Các cấp độ rang của hạt cà phê" sizes="(min-width: 768px) 48vw, 100vw" />
                </div>
            </section>

            <section className={`${styles.shell} ${styles.brew}`} aria-labelledby="story-brew-title">
                <div className={`${styles.copy} ${styles.centerCopy}`}>
                    <StoryHeading id="story-brew-title" label={content.story_eyebrow_6}>
                        {content.story_h2_6} {content.story_em_6}
                    </StoryHeading>
                    <p>{content.story_lede_5}</p>
                </div>
                <figure>
                    <StoryPhoto className={styles.brewPhoto} src={images.story_image_coffee_drinks_assortment} alt="Những tách cà phê đã hoàn thiện" sizes="100vw" />
                    <figcaption className={styles.caption}>{content.story_brewingnote_1}</figcaption>
                </figure>
            </section>

            <FeaturedProductsSection />
        </article>
    );
}

function StoryHeading({ id, label, children }: { id: string; label: string; children: ReactNode }) {
    return (
        <EditorialReveal>
            <div className={styles.heading}>
                <p className={styles.eyebrow} data-reveal="block">{label}</p>
                <h2 id={id} data-reveal="words">{children}</h2>
            </div>
        </EditorialReveal>
    );
}

function StoryPhoto({ src, alt, sizes, className, opening }: { src: string; alt: string; sizes: string; className: string; opening?: boolean }) {
    return (
        <div className={`${styles.photo} ${className}`} data-image-reveal-skip={opening ? undefined : true}>
            <ImageReveal parallax={32} revealFullBleed={opening}>
                <SkeletonImage src={src} alt={alt} fill sizes={sizes} loading={opening ? "eager" : "lazy"} />
            </ImageReveal>
        </div>
    );
}
