"use client";

import Link from "next/link";
import { productHeading, productHref } from "@/lib/product-url";
import { Button } from "@/components/ui/Button";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { EditorialReveal, RevealLine } from "@/components/ui/EditorialReveal";
import { wholesaleHref } from "@/lib/wholesale";
import { products } from "@/data/products";
import { getProductOptions } from "@/lib/commerce";
import { wholesaleContent as content } from "@/data/page-content";
import styles from "./page.module.css";

const categories = ["Robusta", "Arabica"] as const;
const catalogue = categories.map((label) => ({
    label,
    id: label.toLowerCase(),
    products: products.filter((product) => product.category === label && product.available),
})).filter((group) => group.products.length);
const subscribe = () => () => {};
const tabId = (id: string) => `hat-${id}-tab`;
const catalogueTitle = content.wholesale_catalogue_title === "Catalogue và bảng giá sỉ"
    ? "Danh mục cà phê sỉ"
    : content.wholesale_catalogue_title;

export function WholesaleCatalogue() {
    const interactive = useSyncExternalStore(subscribe, () => true, () => false);
    const tabbed = interactive && catalogue.length > 1;
    const rootRef = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(catalogue[0]?.id);

    useLayoutEffect(() => {
        if (!tabbed) return;
        rootRef.current?.querySelectorAll<HTMLElement>("[data-catalogue-panel]").forEach((panel) => {
            // React serializes the hidden prop as a boolean attribute.
            if (panel.dataset.cataloguePanel === active) panel.removeAttribute("hidden");
            else panel.setAttribute("hidden", "until-found");
        });
    }, [active, tabbed]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const syncMatch = (event: Event) => {
            if (!(event.target instanceof HTMLElement)) return;
            const id = event.target.dataset.cataloguePanel;
            if (id) setActive(id);
        };
        root.addEventListener("beforematch", syncMatch);
        return () => root.removeEventListener("beforematch", syncMatch);
    }, []);

    const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const count = catalogue.length;
        const destinations: Record<string, number> = {
            ArrowLeft: (index + count - 1) % count,
            ArrowRight: (index + 1) % count,
            Home: 0,
            End: count - 1,
        };
        const next = destinations[event.key];
        if (typeof next !== "number") return;
        event.preventDefault();
        document.getElementById(tabId(catalogue[next].id))?.focus();
    };

    return (
        <section id="bang-gia-si" data-coffee-lines="white" className={styles.catalogue} data-coffee-print="before after" aria-labelledby="wholesale-catalogue-title">
            <EditorialReveal>
                <header className={styles.sectionHeading}>
                    <h2 id="wholesale-catalogue-title" data-reveal="words">{catalogueTitle}</h2>
                </header>
            </EditorialReveal>
            <div ref={rootRef}>
                {tabbed && (
                    <EditorialReveal>
                        <div role="tablist" aria-label="Dòng hạt cà phê" className={styles.tabs}>
                            {catalogue.map(({ label, id }, index) => (
                                <button
                                    key={id}
                                    id={tabId(id)}
                                    type="button"
                                    role="tab"
                                    aria-selected={active === id}
                                    tabIndex={active === id ? 0 : -1}
                                    onFocus={() => setActive(id)}
                                    onClick={() => setActive(id)}
                                    onKeyDown={(event) => moveFocus(event, index)}
                                >
                                    <span data-reveal="block">{label}</span>
                                </button>
                            ))}
                        </div>
                    </EditorialReveal>
                )}
                {catalogue.map(({ label, id, products: entries }) => (
                    <div
                        key={id}
                        role={tabbed ? "tabpanel" : undefined}
                        aria-labelledby={tabbed ? tabId(id) : undefined}
                        data-catalogue-panel={id}
                    >
                        {!tabbed && <h3 className={styles.groupName}>{label}</h3>}
                        {/* Remount the reveal scope when the panel changes visibility. */}
                        <EditorialReveal root as="ul" role="list" className={styles.catalogueList} key={tabbed && active !== id ? "hidden" : "visible"}>
                            {entries.map((product, index) => (
                                <li key={product.slug} className={styles.catalogueRow} data-reveal-wrap>
                                    <RevealLine className={styles.rule} />
                                    <div className={styles.rowContent} data-reveal="block">
                                        <h3 className={styles.productName}>
                                            <Link href={productHref(product)}>{productHeading(product)}</Link>
                                            <span className={styles.packSizes}>
                                                {getProductOptions(product)
                                                    .filter(option => option.available)
                                                    .map(option => option.sizeLabel.replaceAll(" ", "\u00a0"))
                                                    .join(" · ")}
                                            </span>
                                        </h3>
                                        <div className={styles.productInfo}>
                                            <p>{product.origin} · {product.process}</p>
                                            <p>{product.roast}. {product.tagline}</p>
                                        </div>
                                        <div className={styles.quote}>
                                            <p>{content.wholesale_catalogue_quote}</p>
                                            <Button href={wholesaleHref(product)}>{content.wholesale_contact_cta}</Button>
                                        </div>
                                    </div>
                                    {index === entries.length - 1 && <RevealLine side="bottom" className={styles.rule} />}
                                </li>
                            ))}
                        </EditorialReveal>
                    </div>
                ))}
            </div>
        </section>
    );
}
