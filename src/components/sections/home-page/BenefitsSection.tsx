"use client";

import { useRef, type MouseEvent } from "react";
import { homeContent as content } from "@/data/page-content";
import { freeShippingThreshold } from "@/lib/checkout-config";
import { formatPrice } from "@/lib/commerce";
import styles from "./BenefitsSection.module.css";

const shippingAmount = formatPrice(freeShippingThreshold);
const benefits = [
    [content.home_benefit_1_title, content.home_benefit_1_description],
    [content.home_benefit_2_title.replaceAll("{free_shipping}", shippingAmount),
        content.home_benefit_2_description.replaceAll("{free_shipping}", shippingAmount)],
    [content.home_benefit_3_title, content.home_benefit_3_description],
].map(([title, description]) => ({ title, description }));

export function BenefitsSection({ variant = "home", promotion }: {
    variant?: "home" | "purchase";
    promotion?: string;
}) {
    const purchase = variant === "purchase";
    const dialogId = `${variant}-benefits-details`;
    const openDialogCommand = { commandfor: dialogId, command: "show-modal" };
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
        <div
            data-section="benefits"
            data-home-benefits={!purchase || undefined}
            data-purchase-notices={purchase || undefined}
            data-reveal-skip={!purchase || undefined}
            data-reveal={purchase ? "block" : undefined}
            className={purchase ? styles.purchase : styles.benefitsBar}
        >
            <ul role="list" aria-label={content.home_benefits_details} className={styles.list}>
                {benefits.map(({ title }, index) => (
                    <li key={index}>
                        <button type="button" className={styles.item} {...openDialogCommand} aria-haspopup="dialog" aria-controls={dialogId} onClick={open}>
                            {!purchase && <span data-benefit-icon aria-hidden="true" className={styles.icon} />}
                            <span>{title}</span>
                        </button>
                    </li>
                ))}
                {promotion && <li>{promotion}</li>}
            </ul>
            <dialog
                ref={dialogRef}
                id={dialogId}
                aria-labelledby={`${dialogId}-title`}
                closedby="any"
                data-lenis-prevent
                className={styles.details}
                onClose={() => {
                    invoker.current?.focus({ preventScroll: true });
                    invoker.current = null;
                }}
            >
                <div className={styles.detailsHeader}>
                    <h2 id={`${dialogId}-title`}>{content.home_benefits_details}</h2>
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
