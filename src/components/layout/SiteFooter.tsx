"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { ContactForm } from "@/components/ui/ContactForm";
import { Button } from "@/components/ui/Button";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { SEO_ADDRESS, SEO_EMAIL, PHONE_HREF, ZALO_PHONE, ZALO_URL } from "@/data/contact";
import { contactContent, siteContent as content } from "@/data/page-content";
import { siteImages } from "@/data/page-images";
import { enhanceWhenVisible } from "@/lib/enhance-when-visible";
import { siteConfig } from "@/lib/site-config";
import styles from "./SiteFooter.module.css";

const primaryLinks = siteConfig.header.headerItems;
const siteLinks = [
    { href: siteConfig.header.href, ariaLabel: content.site_nav_home },
    { href: "/faq/", ariaLabel: content.site_nav_faq },
    { href: "/tra-cuu-don-hang/", ariaLabel: "Tra cứu đơn hàng" },
    { href: "/chinh-sach/", ariaLabel: "Chính sách mua hàng" },
    { href: "/bao-mat/", ariaLabel: "Bảo mật và cookie" },
    { href: "/lien-he/", ariaLabel: content.site_nav_contact },
];

const coffeeLinks = [
    { href: "/san-pham/", label: content.site_footer_cta_products },
    { href: "/cung-cap/", label: content.site_footer_cta_wholesale },
];

export function SiteFooter() {
    const coffeeRef = useRef<HTMLElement>(null);
    const pathname = usePathname();
    const onContactPage = pathname === "/lien-he/" || pathname === "/lien-he";

    useLayoutEffect(() => {
        const coffee = coffeeRef.current;
        if (!coffee) return;
        return enhanceWhenVisible(coffee, () => import("./footer-parallax-runtime").then(module => module.setupFooterParallax));
    }, [pathname]);

    useEffect(() => {
        if (location.hash === "#footer-consultation-title") document.getElementById("footer-consultation-title")?.focus({ preventScroll: true });
    }, [pathname]);

    return (
        <>
            <div data-footer-reveal className={styles.revealBoundary}>
                <footer data-site-footer className={styles.footer}>
                    <div className={onContactPage ? styles.navigationColumns : styles.columns}>
                        <nav aria-labelledby="footer-explore-title" className={styles.explore}>
                            <h2 id="footer-explore-title" className={styles.heading}>{content.site_footer_explore}</h2>
                            <ul>
                                {primaryLinks.map(({ href, ariaLabel }) => (
                                    <li key={href}>
                                        <Link href={href} aria-current={pathname === href ? "page" : undefined}>{ariaLabel}</Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>

                        <div className={styles.navigationColumn}>
                            <nav aria-labelledby="footer-menu-title" className={styles.menu}>
                                <h2 id="footer-menu-title" className={styles.heading}>{content.site_footer_navigation}</h2>
                                <ul>
                                    {siteLinks.map(({ href, ariaLabel }) => (
                                        <li key={href}>
                                            <Link href={href} aria-current={pathname === href ? "page" : undefined}>{ariaLabel}</Link>
                                        </li>
                                    ))}
                                </ul>
                            </nav>

                            {!onContactPage && (
                                <address className={styles.contact} aria-label={content.site_footer_contact}>
                                    {SEO_ADDRESS.length > 0 && (
                                        <p>
                                            <span className={styles.contactLabel}>{contactContent.contact_h2_1}</span>
                                            {SEO_ADDRESS.map((line, index) => <span key={index}>{index > 0 && <br />}{line}</span>)}
                                        </p>
                                    )}
                                    {(ZALO_PHONE || content.site_zalo_url) && (
                                        <p>
                                            {ZALO_PHONE && <>
                                                <span className={styles.contactLabel}>{content.site_contact_phone}</span>
                                                <a href={PHONE_HREF}>{ZALO_PHONE}</a>
                                                <span aria-hidden="true">&nbsp;·&nbsp;</span>
                                            </>}
                                            <a href={ZALO_URL}>Zalo</a>
                                        </p>
                                    )}
                                    {SEO_EMAIL && (
                                        <p>
                                            <span className={styles.contactLabel}>Email</span>
                                            <a href={`mailto:${SEO_EMAIL}`}>{SEO_EMAIL}</a>
                                        </p>
                                    )}
                                </address>
                            )}
                        </div>

                        {!onContactPage && <section className={styles.consultation} aria-labelledby="footer-consultation-title">
                            <h2 id="footer-consultation-title" tabIndex={-1} className={styles.consultationTitle}>{content.site_contact_title}</h2>
                            <ContactForm />
                        </section>}
                    </div>

                    <div className={styles.bottom} data-coffee-print="after">
                        <small>© {siteConfig.footer.copyright}</small>
                    </div>
                </footer>
            </div>

            <nav ref={coffeeRef} aria-label="Mua cà phê và hợp tác bán sỉ" className={styles.coffee} data-footer-coffee data-reveal-skip data-image-reveal-skip>
                <div className={styles.backdrop} data-footer-coffee-media>
                    <SkeletonImage src={siteImages.site_image_footer} alt="" fill sizes="100vw" loading="lazy" className={styles.image} />
                </div>

                <ul className={styles.coffeeLinks}>
                    {coffeeLinks.map(({ href, label }) => (
                        <li key={href}>
                            <Button href={href} dark={href === "/cung-cap/"} prefetch={false}>{label}</Button>
                        </li>
                    ))}
                </ul>
            </nav>
        </>
    );
}
