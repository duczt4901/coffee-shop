import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import { FeaturedProducts } from "@/components/sections/home-page";
import { aboutContent as content, homeContent as home } from "@/data/page-content";
import { aboutImages, homeImages } from "@/data/page-images";
import { EditorialDivider, EditorialPhoto as Photo } from "./ve-chung-toi/EditorialHero";
import editorialStyles from "./ve-chung-toi/page.module.css";
import styles from "./HomePage.module.css";
import print from "@/styles/CoffeePrint.module.css";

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
        <div className={styles.editorialOpening}>
            <section data-section="coffee-intro" data-coffee-print="after bottom" className={`${editorialStyles.editorialTypography} ${styles.introLayout} ${print.corner}`} aria-labelledby="about-everyday-title">
                <Photo className={styles.introPhoto} src={aboutImages.about_image_ripe_coffee_cherries} alt="Sắc đỏ và xanh của những trái cà phê chín" sizes="(min-width: 48rem) 36vw, 100vw" />
                <EditorialReveal as="div" className={styles.introCopy} data-coffee-print="before">
                    <h2 id="about-everyday-title">
                        {content.about_h2_7}
                        <br />
                        {content.about_h2_8}
                    </h2>
                    <p>{content.about_p_5}</p>
                    <p>{content.about_p_6}</p>
                </EditorialReveal>
            </section>

            <FeaturedProducts limit={4} className={styles.featuredShelf} />

            <EditorialDivider className={styles.storyDivider} coffeePrint="after" />

            <section data-section="coffee-journey" className={editorialStyles.editorialTypography} aria-labelledby="home-journey-title">
                <EditorialReveal as="header" data-section-text-split className={styles.journeyHeader} data-coffee-print="before bottom">
                    <h2 id="home-journey-title" data-reveal="words">{home.home_journey_title}</h2>
                    <div data-reveal-wrap className={styles.journeySummary}>
                        <p data-reveal="lines">{home.home_journey_intro}</p>
                        <RevealLink href="/cau-chuyen/" className={editorialStyles.cta}>{home.home_journey_cta}</RevealLink>
                    </div>
                </EditorialReveal>

                <div data-section-four-images data-image-reveal-sequence className={styles.journeyGallery} role="group" aria-label={home.home_journey_gallery}>
                    {journeyPhotos.map(({ src, alt, title, verse: [firstLine, secondLine] }) => (
                        <figure key={alt}>
                            <Photo as="div" className={styles.journeyPhoto} src={src} alt={alt} sizes="(min-width: 48rem) 25vw, (min-width: 23.5rem) 50vw, 34vw" />
                            <EditorialReveal as="figcaption" className={styles.journeyCaption}>
                                <h3 data-reveal="block">{title}</h3>
                                <span data-reveal="block" className={styles.journeyVerse}>{firstLine}<br />{secondLine}</span>
                            </EditorialReveal>
                        </figure>
                    ))}
                </div>
            </section>
        </div>
    );
}
