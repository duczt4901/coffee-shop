import { homeImages as images } from "@/data/page-images";
import { homeContent as content } from "@/data/page-content";
import type { ReactElement } from "react";
import { SkeletonImage as Image } from "@/components/ui/SkeletonImage";
import { ImageReveal } from "@/components/ui/ImageReveal";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import styles from "./ProcessGallerySection.module.css";

export function ProcessGallerySection(): ReactElement {
    return (
        <section data-section="coffee-processing" data-image-reveal-skip className={styles.processingSection} aria-labelledby="process-gallery-title">
            <EditorialReveal as="header" className={styles.sectionHeading}>
                <p data-reveal="block" className={styles.sectionKicker}>
                    {content.process_p_1}
                </p>
                <h2
                    data-reveal="words"
                    id="process-gallery-title"
                    className={styles.sectionTitle}
                >
                    {content.process_h2_1} <em> {content.process_em_1}</em>
                    <br /> <em>{content.process_em_2}</em>
                </h2>
            </EditorialReveal>

            <div data-process-gallery className={styles.galleryGrid}>
                <div data-process-feature className={styles.stickyPhoto}>
                    <ImageReveal>
                        <Image src={images.home_image_coffee_parchment_drying} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className={styles.photoImage} />
                    </ImageReveal>
                </div>

                <div className={styles.galleryDetails}>
                    <div className={styles.photoPair}>
                        <div className={styles.photoFrame}>
                            <ImageReveal parallax={80}>
                                <Image src={images.home_image_coffee_harvest_bucket} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className={styles.photoImage} />
                            </ImageReveal>
                        </div>
                        <div className={styles.photoFrame}>
                            <ImageReveal parallax={60}>
                                <Image src={images.home_image_raised_coffee_drying_beds} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className={styles.photoImage} />
                            </ImageReveal>
                        </div>
                    </div>

                    <div className={styles.processingStory}>
                        <div className={styles.storyLayout}>
                            <EditorialReveal as="div" className={styles.storyCopy}>
                                <p data-reveal="block" className={styles.storyKicker}>
                                    {content.process_p_2}
                                </p>

                                <h3 data-reveal="words" className={styles.storyTitle}>
                                    {content.process_h3_1}
                                    <br /> {content.process_h3_2}
                                </h3>

                                <p data-reveal="lines" className={styles.storyDescription}>
                                    {content.process_p_3}
                                </p>
                            </EditorialReveal>

                            <div className={styles.sampleFeature}>
                                <div className={styles.samplePhoto}>
                                    <ImageReveal parallax={60}>
                                        <Image src={images.home_image_coffee_processing_stages} alt="" fill sizes="(min-width: 768px) 20rem, 70vw" className={styles.photoImage} />
                                    </ImageReveal>
                                </div>

                                <RevealLink href="/cau-chuyen/">
                                    {content.process_reveallink_1} <em>{content.process_em_3}</em>
                                </RevealLink>
                            </div>
                        </div>

                        <div className={styles.photoPair}>
                            <div className={styles.photoFrame}>
                                <ImageReveal parallax={80}>
                                    <Image src={images.home_image_coffee_beans_winnowing} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className={styles.photoImage} />
                                </ImageReveal>
                            </div>

                            <div className={styles.photoFrame}>
                                <ImageReveal parallax={60}>
                                    <Image src={images.home_image_coffee_drying_raking} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className={styles.photoImage} />
                                </ImageReveal>
                            </div>
                        </div>
                    </div>

                    <EditorialReveal as="figure" className={styles.quoteFigure}>
                        <blockquote data-reveal="lines" className={styles.quoteText}>
                            {content.process_blockquote_1}
                        </blockquote>
                        <figcaption data-reveal="block" className={styles.quoteCredit}>
                            {content.process_figcaption_1}
                            <span>{content.process_span_1}</span>
                        </figcaption>
                    </EditorialReveal>
                </div>
            </div>
        </section>
    );
}
