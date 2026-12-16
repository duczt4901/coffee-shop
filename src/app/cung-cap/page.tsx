import Image from "next/image";
import { FaqItem } from "@/app/faq/FaqContent";
import { EditorialHero } from "@/app/ve-chung-toi/EditorialHero";
import editorialStyles from "@/app/ve-chung-toi/page.module.css";
import { BrandMark } from "@/components/layout/BrandIntro";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { ZALO_URL } from "@/data/contact";
import { faqContent, wholesaleContent as content } from "@/data/page-content";
import { productsImages, storyImages, wholesaleImages as images } from "@/data/page-images";
import { createMetadata } from "@/lib/metadata";
import { WholesaleCatalogue } from "./WholesaleCatalogue";
import styles from "./page.module.css";

export const metadata = createMetadata({
    path: "/cung-cap/",
    title: "Cà phê rang mộc cho quán | Là Vườn Coffee",
    description: "Khám phá Robusta và Arabica rang mộc của Là Vườn, chọn hạt theo cách pha và nhận báo giá sỉ theo sản lượng của quán.",
});

const benefits = [
    { title: content.wholesale_benefit_1_title, description: content.wholesale_benefit_1_description, image: storyImages.story_image_lam_dong_coffee_farm, alt: "Vườn cà phê ở Lâm Đồng" },
    { title: content.wholesale_benefit_2_title, description: content.wholesale_benefit_2_description, image: storyImages.story_image_coffee_roast_levels, alt: "Hạt cà phê ở các mức rang khác nhau" },
    { title: content.wholesale_benefit_3_title, description: content.wholesale_benefit_3_description, image: productsImages.products_image_coffee_drinks_assortment, alt: "Các món cà phê pha chế" },
    { title: content.wholesale_benefit_4_title, description: content.wholesale_benefit_4_description, image: images.wholesale_image_benefit_4, alt: "Ba túi cà phê rang mộc Là Vườn" },
];

const standards = ["Xuất xứ", "Giống hạt", "Phương pháp sơ chế", "Độ cao vùng trồng", "Mức rang", "Khối lượng"];

const steps = [
    { title: content.wholesale_step_1_title, description: content.wholesale_step_1_description, illustration: images.wholesale_image_step_1 },
    { title: content.wholesale_step_2_title, description: content.wholesale_step_2_description, illustration: images.wholesale_image_step_2 },
    { title: content.wholesale_step_3_title, description: content.wholesale_step_3_description, illustration: images.wholesale_image_step_3, branded: true },
    { title: content.wholesale_step_4_title, description: content.wholesale_step_4_description, illustration: images.wholesale_image_step_4 },
];

const faqFields: Record<string, string> = faqContent;
const questions = content.wholesale_faq_selection.map(id => ({
    id,
    question: faqFields[`faq_question_answer_${id.slice(1)}`],
    answer: faqFields[`faq_question_answer_${Number(id.slice(1)) + 1}`],
})).filter(({ question, answer }) => question && answer);
const catalogueCta = content.wholesale_catalogue_cta === "Xem bảng giá sỉ"
    ? "Xem danh mục cà phê sỉ"
    : content.wholesale_catalogue_cta;

export default function WholesalePage() {
    return (
        <article className={editorialStyles.editorialTypography}>
            <BreadcrumbSchema path="/cung-cap/" />
            <EditorialHero
                image={images.wholesale_image_hero}
                eyebrow={content.wholesale_eyebrow}
                title={<>{content.wholesale_title_1}{content.wholesale_title_2 && <> <br />{content.wholesale_title_2}</>}</>}
                actions={
                    <div className={styles.actions}>
                        <RevealLink href="#bang-gia-si">{catalogueCta}</RevealLink>
                        <RevealLink href="#nhan-bao-gia" className={styles.heroSecondary}>{content.wholesale_quote_cta}</RevealLink>
                    </div>
                }
            >
                <WholesaleCatalogue />

                <section className={styles.benefits} aria-labelledby="wholesale-benefits-title">
                    <EditorialReveal>
                        <header className={styles.benefitsHeading} data-reveal-skip>
                            <h2 id="wholesale-benefits-title">{content.wholesale_benefits_title}</h2>
                        </header>
                        <ul className={styles.benefitRows} role="list">
                            {benefits.map(({ title, description, image, alt }, index) => (
                                <li key={index} className={styles.benefitRow} data-reveal-step={index}>
                                    <div data-reveal="block" className={styles.benefitImage}>
                                        <SkeletonImage
                                            src={image}
                                            alt={alt}
                                            fill
                                            sizes="(min-width: 80rem) 34rem, (min-width: 48rem) 50vw, 100vw"
                                            loading="lazy"
                                            className={styles.benefitPhoto}
                                        />
                                    </div>
                                    <div className={styles.benefitCopy} data-reveal-skip>
                                        <h3>{title}</h3>
                                        <p>{description}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </EditorialReveal>
                </section>

                <section className={styles.process} aria-labelledby="wholesale-process-title">
                    <EditorialReveal>
                        <header className={editorialStyles.centerCopy}>
                            <h2 id="wholesale-process-title" data-reveal="words">{content.wholesale_process_title}</h2>
                        </header>
                    </EditorialReveal>
                    <EditorialReveal>
                        <ol className={styles.steps} role="list">
                            {steps.map(({ title, description, illustration, branded }, index) => (
                                <li key={index} data-reveal-step={index}>
                                    <div data-reveal="block" className={styles.stepContent}>
                                        <h3>{title}</h3>
                                        <div className={styles.stepArtwork}>
                                            <Image
                                                src={illustration}
                                                alt=""
                                                width={640}
                                                height={480}
                                                loading="lazy"
                                                unoptimized
                                                className={styles.stepIllustration}
                                                data-image-reveal-skip
                                            />
                                            {branded && <BrandMark />}
                                        </div>
                                        <p>{description}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </EditorialReveal>
                </section>

                <section className={styles.standards} aria-labelledby="wholesale-standards-title">
                    <EditorialReveal>
                        <div className={styles.standardsLayout}>
                            <header className={styles.standardsCopy}>
                                <h2 id="wholesale-standards-title" data-reveal="words">{content.wholesale_standards_title}</h2>
                                <p data-reveal="lines">{content.wholesale_standards_intro}</p>
                            </header>
                            <ul className={styles.standardsList} role="list">
                                {standards.map(label => <li key={label} data-reveal="block">{label}</li>)}
                            </ul>
                        </div>
                    </EditorialReveal>
                </section>

                {questions.length > 0 && <section className={styles.faq} aria-labelledby="wholesale-faq-title">
                    <EditorialReveal>
                        <header className={styles.sectionHeading}>
                            <h2 id="wholesale-faq-title" data-reveal="words">{content.wholesale_faq_title}</h2>
                        </header>
                    </EditorialReveal>
                    {questions.map(({ id, question, answer }) => (
                        <FaqItem key={id} id={`wholesale-faq-${id}`} question={question} answer={answer} />
                    ))}
                </section>}

                <section id="nhan-bao-gia" className={styles.contact} aria-labelledby="wholesale-contact-title">
                    <EditorialReveal>
                        <div className={editorialStyles.centerCopy}>
                            <h2 id="wholesale-contact-title" data-reveal="words">{content.wholesale_contact_title}</h2>
                            <p data-reveal="lines">{content.wholesale_contact_intro}</p>
                            <div className={styles.actions}>
                                <RevealLink href="/lien-he/#footer-consultation-title">{content.wholesale_contact_cta}</RevealLink>
                                <RevealLink href={ZALO_URL} className={styles.contactSecondary}>{content.wholesale_contact_zalo}</RevealLink>
                            </div>
                        </div>
                    </EditorialReveal>
                </section>
            </EditorialHero>
        </article>
    );
}
