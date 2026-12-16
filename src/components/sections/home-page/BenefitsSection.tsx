"use client";

import { useRef, type MouseEvent } from "react";
import { homeContent as content } from "@/data/page-content";
import styles from "./BenefitsSection.module.css";

const benefits = [
    [content.home_benefit_1_title, content.home_benefit_1_description],
    [content.home_benefit_2_title, content.home_benefit_2_description],
    [content.home_benefit_3_title, content.home_benefit_3_description],
].map(([title, description]) => ({ title, description }));
const openDialogCommand = { commandfor: "home-benefits-details", command: "show-modal" };

export function BenefitsSection() {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const invoker = useRef<HTMLButtonElement>(null);
    const open = (event: MouseEvent<HTMLButtonElement>) => {
        const dialog = dialogRef.current;
        if (!dialog?.showModal) return;
        event.preventDefault();
        if (dialog.open) return;
        invoker.current = event.currentTarget;
        dialog.showModal();
    };

    return (
        <div data-section="benefits" data-home-benefits data-reveal-skip className={styles.benefitsBar}>
            <ul role="list" aria-label={content.home_benefits_details} className={styles.list}>
                {benefits.map(({ title }, index) => (
                    <li key={index}>
                        <button type="button" className={styles.item} {...openDialogCommand} aria-haspopup="dialog" aria-controls="home-benefits-details" onClick={open}>
                            {/* Reserved for the approved sun icon once image generation is available. */}
                            <span data-benefit-icon aria-hidden="true" className={styles.icon} />
                            <span>{title}</span>
                        </button>
                    </li>
                ))}
            </ul>
            <dialog
                ref={dialogRef}
                id="home-benefits-details"
                aria-labelledby="home-benefits-details-title"
                closedby="any"
                data-lenis-prevent
                className={styles.details}
                onClose={() => {
                    invoker.current?.focus({ preventScroll: true });
                    invoker.current = null;
                }}
            >
                <div className={styles.detailsHeader}>
                    <h2 id="home-benefits-details-title">{content.home_benefits_details}</h2>
                    <form method="dialog">
                        <button type="submit" autoFocus className={styles.close}>{content.home_benefits_close}</button>
                    </form>
                </div>
                <dl className={styles.descriptions}>
                    {benefits.map(({ title, description }, index) => (
                        <div key={index}>
                            <dt>{title}</dt>
                            <dd>{description}</dd>
                        </div>
                    ))}
                </dl>
            </dialog>
        </div>
    );
}
