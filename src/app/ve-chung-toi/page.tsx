import { aboutImages as images } from "@/data/page-images";
import { aboutContent as content } from "@/data/page-content";
import { BrandMark } from "@/components/layout/BrandIntro";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import { createMetadata } from "@/lib/metadata";
import { EditorialDivider, EditorialHero, EditorialPhoto as Photo } from "./EditorialHero";
import styles from "./page.module.css";
import print from "@/styles/CoffeePrint.module.css";

export const metadata = createMetadata({ title: "Về chúng tôi | Là Vườn Coffee", path: "/ve-chung-toi/" });

export default function AboutPage() {
    return (
        <article className={styles.editorialTypography}>
            <BreadcrumbSchema path="/ve-chung-toi/" />
            <EditorialHero image={images.about_image_coffee_drinks_assortment} title={<>{content.about_h1_1}<br />{content.about_h1_2}</>}>
                <div className={styles.aboutSections}>
                    <section className={`${styles.sectionGallery} ${styles.values}`} data-coffee-print="before" aria-labelledby="about-values-title">
                        <EditorialReveal>
                            <div className={styles.centerCopy}>
                                <div data-reveal="block" className={styles.ornament}>
                                    <BrandMark />
                                </div>
                                <h2 id="about-values-title">
                                    {content.about_h2_5}
                                    <br />
                                    {content.about_h2_6}
                                </h2>
                                <p>{content.about_p_4}</p>
                            </div>
                        </EditorialReveal>
                        <div className={styles.threePhotos} role="group" aria-label="Những khoảnh khắc từ vườn cà phê">
                            <Photo src={images.about_image_coffee_harvest_bucket} alt="Thu hái cà phê bằng tay" sizes="(min-width: 721px) 32vw, 48vw" />
                            <Photo src={images.about_image_coffee_beans_winnowing} alt="Cà phê sau thu hoạch trong chiếc nia tre" sizes="(min-width: 721px) 32vw, 48vw" />
                            <Photo src={images.about_image_coffee_drying_raking} alt="Chăm sóc những luống cà phê đang phơi" sizes="32vw" />
                        </div>
                    </section>

                    <EditorialDivider />

                    <section className={styles.sectionGallery} aria-labelledby="about-origin-title">
                        <EditorialReveal>
                            <div className={styles.centerCopy}>
                                <h2 id="about-origin-title">
                                    {content.about_h2_3}
                                    <br />
                                    {content.about_h2_4}
                                </h2>
                                <p>{content.about_p_3}</p>
                            </div>
                        </EditorialReveal>
                        <div className={styles.photoPair} role="group" aria-label="Hai góc nhìn về hành trình cà phê">
                            <Photo src={images.about_image_raised_coffee_drying_beds} alt="Những giàn phơi cà phê dưới ánh nắng" sizes="50vw" from="left" />
                            <Photo src={images.about_image_coffee_roast_levels} alt="Sắc màu của hạt cà phê qua từng mức rang" sizes="50vw" from="right" />
                        </div>
                    </section>

                    <section className={`${styles.closing} ${print.canopy}`} data-coffee-print="before after" aria-labelledby="about-intro-title">
                        <EditorialReveal>
                            <div className={styles.centerCopy}>
                                <h2 id="about-intro-title">
                                    {content.about_h2_1}
                                    <br />
                                    {content.about_h2_2}
                                </h2>
                                <p>{content.about_p_1}</p>
                                <RevealLink href="/cau-chuyen/" className={styles.cta}>
                                    {content.about_cta_1}
                                </RevealLink>
                            </div>
                        </EditorialReveal>
                    </section>
                </div>
            </EditorialHero>
        </article>
    );
}
