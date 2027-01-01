"use client";
import Link from "next/link";
import { faqContent as content, productsContent, siteContent } from "@/data/page-content";
import { products } from "@/data/products";
import { productHeading, productHref } from "@/lib/product-url";
import { faqGroups as categories } from "@/data/faq";
import { faqImages, pageImageAlt } from "@/data/page-images";
import { SkeletonImage } from "@/components/ui/SkeletonImage";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EditorialReveal, RevealLink } from "@/components/ui/EditorialReveal";
import { Dropdown } from "@/components/ui/Dropdown";
import { useEnhancedDisclosure } from "@/components/ui/useEnhancedDisclosure";
import styles from "./page.module.css";

const picks: Record<string, unknown> = productsContent;
const recommendations = [picks.products_pick_1, picks.products_pick_2, picks.products_pick_3];
const choices: Record<string, number[]> = { q3: [0, 2], q7: [0, 1, 2], q9: [0, 1], q11: [0, 2] };
const destinations: Record<string, [string, string]> = {
    q1: ["/san-pham/", siteContent.site_drawer_products],
    q5: ["/cau-chuyen/", siteContent.site_nav_story],
    q23: ["/san-pham/", siteContent.site_nav_products],
    q25: ["/chinh-sach/#giao-hang", "Giao hàng và kiểm hàng"],
    q27: ["/chinh-sach/#dat-hang", "Sửa hoặc hủy đơn"],
    q29: ["/chinh-sach/#doi-tra", "Đổi trả và hoàn tiền"],
    q31: ["/cung-cap/", siteContent.site_nav_wholesale],
    q33: ["/lien-he/", siteContent.site_nav_contact],
};


function CoffeeAnswer({ id, answer }: { id: string; answer: string }) {
    const links = (choices[id] ?? []).flatMap(index => {
        const product = products.find(item => item.wooId === recommendations[index] && item.available);
        return product ? [[productHref(product), productHeading(product)]] : [];
    });
    if (destinations[id]) links.push(destinations[id]);
    if (id === "q27" || id === "q29") links.push(["/lien-he/", siteContent.site_nav_contact]);
    return (
        <>
            <p>{answer}</p>
            {links.length > 0 && (
                <ul className={styles.relatedLinks}>
                    {links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}
                </ul>
            )}
        </>
    );
}

export function FaqItem({ question, answer, id, name }: { question: string; answer: ReactNode; id: string; name?: string }) {
    const { detailsRef, panelRef, enhanced, open, nativeOpen, setOpen } = useEnhancedDisclosure();
    const expanded = !enhanced || open;
    // Named details close their siblings immediately. Keep enhanced panels mounted
    // outside that native visibility toggle so both grid transitions can finish.
    const separatePanel = enhanced && Boolean(name);
    const panel = (
        <div
            ref={panelRef}
            id={`${id}-answer`}
            role="region"
            aria-labelledby={`${id}-question`}
            aria-hidden={enhanced ? !open : undefined}
            inert={!expanded}
            className={`${styles.answer} ${expanded ? "" : styles.collapsed}`}
        >
            <div>
                {typeof answer === "string" ? <p>{answer}</p> : answer}
            </div>
        </div>
    );

    return (
        <EditorialReveal inline={Boolean(name)}>
            <details ref={detailsRef} name={name} className={`${styles.item} ${enhanced ? styles.enhanced : ""}`} open={nativeOpen || undefined}>
                <summary
                    id={`${id}-question`}
                    className={styles.question}
                    aria-expanded={enhanced ? open : undefined}
                    aria-controls={`${id}-answer`}
                    onClick={(event) => {
                        if (!enhanced) return;
                        event.preventDefault();
                        setOpen(!open);
                    }}
                >
                    <span data-reveal-title className={styles.questionRow}>
                        <span aria-hidden="true" data-reveal="border" data-reveal-border className={styles.border} />
                        <span data-reveal="block" className={styles.questionText}>
                            {question}
                        </span>
                        <span aria-hidden="true" className={`${styles.plus} ${open ? styles.open : ""}`} />
                    </span>
                </summary>
                {!separatePanel && panel}
            </details>
            {separatePanel && panel}
        </EditorialReveal>
    );
}

export function FaqContent() {
    const rootRef = useRef<HTMLElement>(null);
    const [active, setActive] = useState<string>(categories[0].id);

    useEffect(() => {
        let frame = 0;
        const update = () => {
            const sections = rootRef.current?.querySelectorAll<HTMLElement>("[data-faq-category]");
            let current: string = categories[0].id;
            sections?.forEach((section) => {
                if (section.getBoundingClientRect().top <= 180) current = section.id;
            });
            setActive(current);
            frame = 0;
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);

    const goTo = (id: string) => {
        const target = document.getElementById(id);
        const heading = document.getElementById(`${id}-title`);
        if (!target || !heading) return;
        const hash = `#${id}`;
        if (window.location.hash !== hash) window.history.pushState(null, "", hash);
        heading.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: "instant", block: "start" });
    };

    return (
        <article ref={rootRef} className={styles.page}>
            <div className={styles.container}>
                <EditorialReveal>
                    <header className={styles.hero}>
                        <h1 data-reveal="words" data-coffee-print="after">{content.faq_h1_1}</h1>
                        {faqImages.faq_image_intro && <SkeletonImage src={faqImages.faq_image_intro} alt={pageImageAlt[faqImages.faq_image_intro] ?? ""} width={1600} height={900} sizes="(min-width: 1000px) 50vw, 100vw" className="my-8 aspect-video w-full object-cover" />}
                    </header>
                </EditorialReveal>
                <div className={styles.mobileNav}>
                    <label htmlFor="faq-category">{content.faq_label_1}</label>
                    <Dropdown id="faq-category" label="Chủ đề câu hỏi" value={active} onChange={goTo} options={categories.map(({ id, title }) => ({ value: id, label: title, href: `#${id}` }))} />
                </div>
                <div className={styles.layout}>
                    <nav aria-label="Chủ đề câu hỏi" className={styles.categoryNav}>
                        {categories.map(({ id, title }) => (
                            <a
                                key={id}
                                href={`#${id}`}
                                data-transition-ignore="true"
                                aria-current={active === id ? "location" : undefined}
                                onClick={(event) => {
                                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                                    event.preventDefault();
                                    goTo(id);
                                }}
                            >
                                {title}
                            </a>
                        ))}
                    </nav>
                    <div className={styles.groups}>
                        {categories.map(({ id, title, questions }) => (
                            <section key={id} id={id} data-faq-category aria-labelledby={`${id}-title`} className={styles.group}>
                                <EditorialReveal>
                                    <h2 data-reveal="words" id={`${id}-title`} tabIndex={-1}>
                                        {title}
                                    </h2>
                                </EditorialReveal>
                                {questions.map(({id: key, question, answer}, index) => (
                                    <FaqItem key={key} id={`${id}-${index}`} question={question} answer={<CoffeeAnswer id={key} answer={answer} />} />
                                ))}
                            </section>
                        ))}
                    </div>
                </div>
                <EditorialReveal>
                    <section className={styles.contact} data-coffee-print="before" aria-labelledby="faq-contact-title">
                        <p data-reveal="lines">{content.faq_p_2}</p>
                        <h2 data-reveal="words" id="faq-contact-title">
                            {content.faq_h2_1}
                        </h2>
                        <RevealLink href="/lien-he/">{content.faq_reveallink_1}</RevealLink>
                    </section>
                </EditorialReveal>
            </div>
        </article>
    );
}
