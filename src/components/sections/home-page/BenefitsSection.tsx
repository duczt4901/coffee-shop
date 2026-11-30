import { homeContent as content } from "@/data/page-content";
import { withFreeShippingAmount } from "@/lib/commerce";
import styles from "./BenefitsSection.module.css";

const benefits = [
    [content.home_benefit_1_title, content.home_benefit_1_description],
    [content.home_benefit_2_title, content.home_benefit_2_description],
    [content.home_benefit_3_title, content.home_benefit_3_description],
].map(([title, description]) => ({ title: withFreeShippingAmount(title), description: withFreeShippingAmount(description) }));

export function BenefitsSection() {
    return (
        <section data-home-benefits data-reveal-skip className={styles.section} aria-labelledby="home-benefits-title">
            <h2 id="home-benefits-title" className={styles.label}>{content.home_benefits_label}</h2>
            <ul className={styles.list}>
                {benefits.map(({ title }, index) => (
                    <li key={index}>
                        <button type="button" className={styles.item} popoverTarget="home-benefits-details" aria-haspopup="dialog">
                            {/* Reserved for the approved sun icon once image generation is available. */}
                            <span data-benefit-icon aria-hidden="true" className={styles.icon} />
                            <span>{title}</span>
                        </button>
                    </li>
                ))}
            </ul>
            <div id="home-benefits-details" popover="auto" role="dialog" aria-labelledby="home-benefits-details-title" data-lenis-prevent className={styles.details}>
                <div className={styles.detailsHeader}>
                    <h2 id="home-benefits-details-title">{content.home_benefits_details}</h2>
                    <button type="button" popoverTarget="home-benefits-details" popoverTargetAction="hide" className={styles.close}>{content.home_benefits_close}</button>
                </div>
                <dl className={styles.descriptions}>
                    {benefits.map(({ title, description }, index) => (
                        <div key={index}>
                            <dt>{title}</dt>
                            <dd>{description}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}
