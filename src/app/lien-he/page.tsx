import type { Metadata } from "next";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { ContactForm } from "@/components/ui/ContactForm";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { PHONE_HREF, publicContactEmail, SEO_ADDRESS, SEO_EMAIL, ZALO_PHONE, ZALO_URL } from "@/data/contact";
import { contactContent as content, siteContent } from "@/data/page-content";
import { contactImages, pageImageAlt } from "@/data/page-images";
import { createMetadata } from "@/lib/metadata";
import styles from "./page.module.css";
import print from "@/styles/CoffeePrint.module.css";

export const metadata: Metadata = createMetadata({
    title: "Liên hệ | Là Vườn Coffee",
    description: "Thông tin liên hệ và các đầu mối hỗ trợ của Là Vườn Coffee.",
    path: "/lien-he/",
});

const emailContacts = [
    { label: content.contact_label_1, email: SEO_EMAIL },
    { label: content.contact_label_2, email: publicContactEmail(content.contact_email_2) },
    { label: content.contact_label_3, email: publicContactEmail(content.contact_email_3) },
    { label: content.contact_label_4, email: publicContactEmail(content.contact_email_4) },
].filter(({ email }) => email);
const introImage = contactImages.contact_image_intro;
const intro = content.contact_intro_1;

export default function ContactPage() {
    return (
        <article data-page="contact" data-coffee-print="after bottom" className={`${styles.page} ${print.corner}`}>
            <BreadcrumbSchema path="/lien-he/" />
            <div className={styles.spread} data-coffee-print="after bottom">
                <section className={styles.directory} data-section="contact-details" aria-labelledby="contact-title">
                    <header data-coffee-print="before">
                        <h1 id="contact-title">{content.contact_h1_1}</h1>
                    </header>

                    {introImage && (
                        <SkeletonImage src={introImage} alt={pageImageAlt[introImage] ?? ""} width={1200} height={800} sizes="(min-width: 800px) 36vw, 90vw" className={styles.editorialPhoto} />
                    )}

                    <div className={styles.channels}>
                        {(ZALO_PHONE || siteContent.site_zalo_url) && (
                            <div className={styles.phoneGroup}>
                                {ZALO_PHONE && <div>
                                    <h2 className={styles.channelLabel}>{content.contact_h2_2}</h2>
                                    <a className={styles.phone} href={PHONE_HREF}>{ZALO_PHONE.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3")}</a>
                                </div>}
                                <a className={styles.zalo} href={ZALO_URL}>{content.contact_reveallink_1}<span aria-hidden="true">↗</span></a>
                            </div>
                        )}
                        {SEO_ADDRESS.length > 0 && <div className={styles.channelGroup}>
                            <h2 className={styles.channelLabel}>{content.contact_h2_1}</h2>
                            <address>{SEO_ADDRESS.map((line, index) => <span key={index}>{line}</span>)}</address>
                        </div>}
                        {emailContacts.length > 0 && <div className={styles.channelGroup}>
                            <h2 className={styles.channelLabel}>{content.contact_h2_3}</h2>
                            <ul>{emailContacts.map(({ label, email }) => (
                                <li key={label + email}>{label}{content.contact_reveallink_2} <a href={`mailto:${email}`}>{email}</a></li>
                            ))}</ul>
                        </div>}
                    </div>
                </section>

                <section data-section="contact-consultation" data-coffee-print="before after" aria-labelledby="footer-consultation-title" className={styles.consultation}>
                    <h2 id="footer-consultation-title" tabIndex={-1}>{siteContent.site_contact_title}</h2>
                    {intro && !/^Lorem ipsum dolor sit amet\b/i.test(intro) && <p className={styles.intro}>{intro}</p>}
                    <ContactForm />
                </section>
            </div>
        </article>
    );
}
