import { BrandMark } from "@/components/layout/BrandIntro";
import { EditorialReveal, RevealLine, RevealLink } from "@/components/ui/EditorialReveal";
import { aboutContent as content, homeContent as home } from "@/data/page-content";
import { aboutImages, homeImages } from "@/data/page-images";
import { EditorialPhoto as Photo } from "./ve-chung-toi/EditorialHero";
import editorialStyles from "./ve-chung-toi/page.module.css";
import styles from "./page.module.css";

const journeyPhotos = [
    {
        src: homeImages.home_image_lam_dong_coffee_farm_panorama,
        alt: "Toàn cảnh vườn cà phê ở Lâm Đồng",
        title: home.home_journey_1_title,
        verse: [home.home_journey_1_first, home.home_journey_1_second],
    },
    {
        src: homeImages.home_image_coffee_cherry_harvest,
        alt: "Thu hái quả cà phê chín trong vườn",
        title: home.home_journey_2_title,
        verse: [home.home_journey_2_first, home.home_journey_2_second],
    },
    {
        src: homeImages.home_image_sun_dried_coffee_cherries,
        alt: "Quả cà phê được phơi dưới nắng",
        title: home.home_journey_3_title,
        verse: [home.home_journey_3_first, home.home_journey_3_second],
    },
    {
        src: homeImages.home_image_journey_drinks,
        alt: "Những tách cà phê được pha theo nhiều cách",
        title: home.home_journey_4_title,
        verse: [home.home_journey_4_first, home.home_journey_4_second],
    },
];

export function HomeOpeningSections() {
    return (
        <div className={editorialStyles.page}>
            <section className={editorialStyles.splitSection} aria-labelledby="about-everyday-title">
                <div className={editorialStyles.splitGrid}>
                    <Photo src={aboutImages.about_image_ripe_coffee_cherries} alt="Sắc đỏ và xanh của những trái cà phê chín" sizes="(min-width: 721px) 36vw, 100vw" />
                    <EditorialReveal>
                        <div className={editorialStyles.splitCopy}>
                            <p className={editorialStyles.eyebrow}>{content.about_eyebrow_4}</p>
                            <h2 id="about-everyday-title">
                                {content.about_h2_7}
                                <br />
                                {content.about_h2_8}
                            </h2>
                            <p>{content.about_p_5}</p>
                            <p>{content.about_p_6}</p>
                            <RevealLink href="/san-pham/" className={editorialStyles.cta}>
                                {content.about_cta_2}
                            </RevealLink>
                        </div>
                    </EditorialReveal>
                </div>
            </section>

            <div className={editorialStyles.ornamentRule}>
                <RevealLine className={editorialStyles.ruleLine} />
                <div data-reveal="block" className={editorialStyles.ornament}>
                    <BrandMark />
                </div>
            </div>

            <section data-section-text-split aria-labelledby="home-journey-title">
                <EditorialReveal>
                    <div className={styles.textSplit}>
                        <h2 id="home-journey-title" data-reveal="words">{home.home_journey_title}</h2>
                        <div className={styles.textSplitCopy}>
                            <p data-reveal="lines">
                                {home.home_journey_intro}
                            </p>
                            <RevealLink href="/cau-chuyen/" variant="border">{home.home_journey_cta}</RevealLink>
                        </div>
                    </div>
                </EditorialReveal>
            </section>

            <section data-section-four-images data-image-reveal-sequence className={styles.fourImages} aria-label={home.home_journey_gallery}>
                {journeyPhotos.map(({ src, alt, title, verse: [firstLine, secondLine] }) => (
                    <figure key={alt}>
                        <Photo as="div" src={src} alt={alt} sizes="(min-width: 768px) 25vw, 50vw" />
                        <figcaption className={styles.photoCaption}>
                            <EditorialReveal>
                                <h3 data-reveal="block">{title}</h3>
                                <span data-reveal="block" className={styles.photoVerse}>{firstLine}<br />{secondLine}</span>
                            </EditorialReveal>
                        </figcaption>
                    </figure>
                ))}
            </section>
        </div>
    );
}
