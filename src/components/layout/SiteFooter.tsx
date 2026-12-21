"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { ContactForm } from "@/components/ui/ContactForm";
import { LinkMarker } from "@/components/ui/LinkMarker";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import { CONTACT_ADDRESS, CONTACT_EMAIL, PHONE_HREF, ZALO_PHONE, ZALO_URL } from "@/data/contact";
import { siteContent as content } from "@/data/page-content";
import { siteImages } from "@/data/page-images";
import { enhanceWhenVisible } from "@/lib/enhance-when-visible";
import { siteConfig } from "@/lib/site-config";
import styles from "./SiteFooter.module.css";

const primaryLinks = siteConfig.header.headerItems;
const siteLinks = [
    { href: siteConfig.header.href, ariaLabel: content.site_nav_home },
    { href: "/faq/", ariaLabel: content.site_nav_faq },
    { href: "/lien-he/", ariaLabel: content.site_nav_contact },
];

const coffeeLinks = [
    { href: "/san-pham/", label: content.site_footer_cta_products },
    { href: "/cung-cap/", label: content.site_footer_cta_wholesale },
];

export function SiteFooter() {
    const coffeeRef = useRef<HTMLElement>(null);
    const consultationHeadingRef = useRef<HTMLHeadingElement>(null);
    const pathname = usePathname();
    const onContactPage = pathname === "/lien-he/" || pathname === "/lien-he";

    useLayoutEffect(() => {
        const coffee = coffeeRef.current;
        if (!coffee) return;
        return enhanceWhenVisible(coffee, () => import("./footer-parallax-runtime").then(module => module.setupFooterParallax));
    }, [pathname]);

    useEffect(() => {
        if (location.hash === "#footer-consultation-title") consultationHeadingRef.current?.focus({ preventScroll: true });
    }, [pathname]);

    return (
        <>
            <div data-footer-reveal className={styles.revealBoundary}>
                <footer data-site-footer className={styles.footer}>
                    <div className={styles.columns}>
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

                            {!onContactPage && <section className={styles.contact} aria-labelledby="footer-contact-title">
                                <h2 id="footer-contact-title" className={styles.heading}>{content.site_footer_contact}</h2>
                                <address>
                                    {CONTACT_ADDRESS.length > 0 && <p>{CONTACT_ADDRESS.map((line, index) => <span key={index}>{index > 0 && <br />}{line}</span>)}</p>}
                                    <ul>
                                        {ZALO_PHONE && <li>{content.site_contact_phone} · <a href={PHONE_HREF}>{ZALO_PHONE}</a></li>}
                                        {(content.site_zalo_url || ZALO_PHONE) && <li><a href={ZALO_URL}>{content.site_drawer_zalo}</a></li>}
                                        {CONTACT_EMAIL && <li>Email · <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>}
                                    </ul>
                                </address>
                            </section>}
                        </div>

                        <section className={styles.consultation} aria-labelledby="footer-consultation-title">
                            <h2 ref={consultationHeadingRef} id="footer-consultation-title" tabIndex={-1} className={styles.consultationTitle}>{content.site_contact_title}</h2>
                            <ContactForm />
                        </section>
                    </div>

                    <div className={styles.bottom}>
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
                            <Link href={href} className={styles.coffeeLink} prefetch={false}>
                                {label}
                                <LinkMarker />
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </>
    );
}
