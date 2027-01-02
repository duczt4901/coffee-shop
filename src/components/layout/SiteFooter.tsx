"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ContactForm } from "@/components/ui/ContactForm";
import { PrivacyOptions } from "@/components/ui/AnalyticsConsent";
import { ContactChannels } from "@/components/ui/ContactChannels";
import { siteContent as content } from "@/data/page-content";
import { siteConfig } from "@/lib/site-config";
import styles from "./SiteFooter.module.css";

const primaryLinks = siteConfig.header.headerItems;
const siteLinks = [
    { href: siteConfig.header.href, ariaLabel: content.site_nav_home },
    { href: "/faq/", ariaLabel: content.site_nav_faq },
    { href: "/tra-cuu-don-hang/", ariaLabel: "Tra cứu đơn hàng" },
    { href: "/chinh-sach/", ariaLabel: "Chính sách mua hàng" },
    { href: "/bao-mat/", ariaLabel: "Bảo mật và cookie" },
];

export function SiteFooter() {
    const pathname = usePathname();
    const onContactPage = pathname === "/lien-he/" || pathname === "/lien-he";

    useEffect(() => {
        if (location.hash === "#footer-consultation-title") document.getElementById("footer-consultation-title")?.focus({ preventScroll: true });
    }, [pathname]);

    return (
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
                                <ContactChannels footer />
                            </address>
                        )}
                    </div>

                    {!onContactPage && (
                        <section className={styles.consultation} aria-labelledby="footer-consultation-title">
                            <h2 id="footer-consultation-title" tabIndex={-1} className={styles.consultationTitle}>
                                {content.site_contact_title}
                            </h2>
                            <ContactForm />
                        </section>
                    )}
                </div>

                <div className={styles.bottom} data-coffee-print="after">
                    <small>© {siteConfig.footer.copyright}</small>
                    <PrivacyOptions />
                </div>
            </footer>
        </div>
    );
}
