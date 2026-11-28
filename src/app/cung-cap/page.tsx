import Image from "next/image";
import { FaqItem } from "@/app/faq/FaqContent";
import { EditorialHero } from "@/app/ve-chung-toi/EditorialHero";
import editorialStyles from "@/app/ve-chung-toi/page.module.css";
import { BrandMark } from "@/components/layout/BrandIntro";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import { ZALO_URL } from "@/data/contact";
import { faqContent } from "@/data/page-content";
import { storyImages } from "@/data/page-images";
import { createMetadata } from "@/lib/metadata";
import { WholesaleCatalogue } from "./WholesaleCatalogue";
import styles from "./page.module.css";

export const metadata = createMetadata({
    path: "/cung-cap/",
    title: "Cà phê rang mộc cho quán | Là Vườn Coffee",
    description: "Khám phá Robusta và Arabica rang mộc của Là Vườn, chọn hạt theo cách pha và nhận báo giá sỉ theo sản lượng của quán.",
});

const steps = [
    { title: "Gửi nhu cầu", description: "Chia sẻ menu, thiết bị pha và số kg dự kiến mỗi tháng.", illustration: "gui-nhu-cau-solid-light.webp" },
    { title: "Chọn dòng hạt", description: "Cùng Là Vườn tìm dòng hạt phù hợp với gu vị và cách pha tại quán.", illustration: "chon-dong-hat-solid-light.webp" },
    { title: "Trao đổi về mẫu thử", description: "Nếu có mẫu phù hợp, thử ngay với công thức và thiết bị của quán.", illustration: "trao-doi-mau-thu-solid-light.webp", branded: true },
    { title: "Chốt giá và lịch giao", description: "Thống nhất mức giá theo sản lượng và thời điểm nhận hàng.", illustration: "chot-gia-lich-giao-solid-light.webp" },
];

const questions = [
    [faqContent.faq_question_answer_31, faqContent.faq_question_answer_32],
    [faqContent.faq_question_answer_3, faqContent.faq_question_answer_4],
    [faqContent.faq_question_answer_9, faqContent.faq_question_answer_10],
    [faqContent.faq_question_answer_11, faqContent.faq_question_answer_12],
];

export default function WholesalePage() {
    return (
        <article className={editorialStyles.page}>
            <EditorialHero
                image={storyImages.story_image_coffee_drying_beds_aerial}
                eyebrow="Hợp tác bán sỉ cùng Là Vườn"
                title={<>Cà phê rang mộc{" "}<br />cho quán</>}
                actions={
                    <div className={styles.actions}>
                        <RevealLink href="#bang-gia-si">Xem bảng giá sỉ</RevealLink>
                        <RevealLink href="#nhan-bao-gia" className={styles.heroSecondary}>Nhận báo giá</RevealLink>
                    </div>
                }
            >
                <WholesaleCatalogue />

                <section className={styles.process} aria-labelledby="wholesale-process-title">
                    <EditorialReveal>
                        <header className={editorialStyles.centerCopy}>
                            <h2 id="wholesale-process-title" data-reveal="words">Quy trình hợp tác</h2>
                        </header>
                    </EditorialReveal>
                    <EditorialReveal>
                        <ol className={styles.steps} role="list">
                            {steps.map(({ title, description, illustration, branded }, index) => (
                                <li key={title} className={styles.step} data-reveal-step={index}>
                                    <div data-reveal="block" className={styles.stepContent}>
                                        <h3>{title}</h3>
                                        <div className={styles.stepArtwork}>
                                            <Image
                                                src={`/images/wholesale/${illustration}`}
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

                <section className={styles.faq} aria-labelledby="wholesale-faq-title">
                    <EditorialReveal>
                        <header className={styles.sectionHeading}>
                            <h2 id="wholesale-faq-title" data-reveal="words">Câu hỏi thường gặp</h2>
                        </header>
                    </EditorialReveal>
                    {questions.map(([question, answer], index) => (
                        <FaqItem key={question} id={`wholesale-faq-${index}`} question={question} answer={answer} />
                    ))}
                </section>

                <section id="nhan-bao-gia" className={styles.contact} aria-labelledby="wholesale-contact-title">
                    <EditorialReveal>
                        <div className={editorialStyles.centerCopy}>
                            <h2 id="wholesale-contact-title" data-reveal="words">Tìm hạt phù hợp cho quán</h2>
                            <p data-reveal="lines">Cho Vườn biết quán đang pha gì và dùng khoảng bao nhiêu kg mỗi tháng.</p>
                            <div className={styles.actions}>
                                <RevealLink href="/lien-he/">Nhận báo giá sỉ</RevealLink>
                                <RevealLink href={ZALO_URL} className={styles.contactSecondary}>Nhắn Zalo</RevealLink>
                            </div>
                        </div>
                    </EditorialReveal>
                </section>
            </EditorialHero>
        </article>
    );
}
