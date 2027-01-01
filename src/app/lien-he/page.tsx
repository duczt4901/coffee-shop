import type { Metadata } from "next";
import { BreadcrumbSchema, JsonLd } from "@/components/seo/json-ld";
import { ContactForm } from "@/components/ui/ContactForm";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { ContactChannels } from "@/components/ui/ContactChannels";
import { contactContent as content, siteContent } from "@/data/page-content";
import { business } from "@/data/seo";
import { contactImages, pageImageAlt } from "@/data/page-images";
import { createMetadata } from "@/lib/metadata";
import styles from "./page.module.css";
import print from "@/styles/CoffeePrint.module.css";

export const metadata: Metadata = createMetadata({
    title: "Liên hệ | Là Vườn Coffee",
    description: "Thông tin liên hệ và các đầu mối hỗ trợ của Là Vườn Coffee.",
    path: "/lien-he/",
});

const introImage = contactImages.contact_image_intro;
const intro = content.contact_intro_1;

export default function ContactPage() {
    return (
        <article data-page="contact" data-coffee-print="after bottom" className={`${styles.page} ${print.corner}`}>
            <BreadcrumbSchema path="/lien-he/" />
            {business.store && <JsonLd data={business.store} />}
            <div className={styles.spread} data-coffee-print="after bottom">
                <section className={styles.directory} data-section="contact-details" aria-labelledby="contact-title">
                    <header data-coffee-print="before">
                        <h1 id="contact-title">{content.contact_h1_1}</h1>
                    </header>

                    {introImage && (
                        <SkeletonImage src={introImage} alt={pageImageAlt[introImage] ?? ""} width={1200} height={800} sizes="(min-width: 800px) 36vw, 90vw" className={styles.editorialPhoto} />
                    )}

                    <ContactChannels />
                </section>

                <section data-section="contact-consultation" data-coffee-print="before after" aria-labelledby="footer-consultation-title" className={styles.consultation}>
                    <h2 id="footer-consultation-title" tabIndex={-1}>{siteContent.site_contact_title}</h2>
                    {intro && !/^Lorem ipsum dolor sit amet\b/i.test(intro) && <p className={styles.intro}>{intro}</p>}
                    <ContactForm contactPage />
                </section>
            </div>
        </article>
    );
}
