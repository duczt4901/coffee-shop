"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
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

const mobileQuery = "(width < 48rem)";

function subscribeToMobile(onChange: () => void) {
    const media = window.matchMedia(mobileQuery);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
}

function FooterConsultation({ compact }: { compact: boolean }) {
    const mobile = useSyncExternalStore(subscribeToMobile, () => window.matchMedia(mobileQuery).matches, () => false);
    const [expanded, setExpanded] = useState(false);
    const collapsible = compact && mobile;

    useEffect(() => {
        if (!collapsible) return;
        const openAtAnchor = () => {
            if (location.hash === "#footer-consultation-title") setExpanded(true);
        };
        openAtAnchor();
        window.addEventListener("hashchange", openAtAnchor);
        return () => window.removeEventListener("hashchange", openAtAnchor);
    }, [collapsible]);

    return (
        <section className={styles.consultation} aria-labelledby="footer-consultation-title">
            <h2 id="footer-consultation-title" tabIndex={-1} className={styles.consultationTitle}>
                {collapsible ? (
                    <button
                        type="button"
                        className={styles.consultationToggle}
                        aria-expanded={expanded}
                        aria-controls="footer-consultation-form"
                        onClick={() => setExpanded(value => !value)}
                    >
                        {content.site_contact_title}
                    </button>
                ) : content.site_contact_title}
            </h2>
            <div id="footer-consultation-form" hidden={collapsible && !expanded}>
                <ContactForm />
            </div>
        </section>
    );
}

export function SiteFooter() {
    const pathname = usePathname();
    const onContactPage = pathname === "/lien-he/" || pathname === "/lien-he";
    const onOrderPage = /^\/(thanh-toan|tra-cuu-don-hang)\/?$/.test(pathname);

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

                    {!onContactPage && <FooterConsultation compact={onOrderPage} />}
                </div>

                <div className={styles.bottom} data-coffee-print="after">
                    <small>© {siteConfig.footer.copyright}</small>
                    <PrivacyOptions />
                </div>
            </footer>
        </div>
    );
}
