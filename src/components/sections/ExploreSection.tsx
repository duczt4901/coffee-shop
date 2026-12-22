import Link from "next/link";
import manifest from "../../../wordpress/page-fields.json";
import { siteContent } from "@/data/page-content";
import { siteImages, storyImages, productsImages, wholesaleImages, pageImageAlt } from "@/data/page-images";
import { mainLinks } from "@/lib/site-config";
import { EditorialDivider } from "@/app/ve-chung-toi/EditorialHero";
import { BrandMark } from "@/components/layout/BrandIntro";
import { RollingLabel } from "@/components/ui/RollingLabel";
import buttonStyles from "@/components/ui/Button.module.css";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import styles from "./ExploreSection.module.css";

const destinations = [
    { key: "about", fallback: storyImages.story_image_lam_dong_coffee_farm },
    { key: "story", fallback: productsImages.products_image_coffee_cherry_harvest },
    { key: "wholesale", fallback: wholesaleImages.wholesale_image_benefit_4 },
] as const;

// Snapshots built before the shared section was added have no explore fields.
const images: Record<string, string> = siteImages;
const copy: Record<string, unknown> = siteContent;
function text(key: Extract<keyof typeof manifest.site.fields, `site_explore_${string}`>) {
    const value = copy[key];
    return typeof value === "string" && value ? value : manifest.site.fields[key].default;
}

export function ExploreSection() {
    return (
        <section className={styles.explore} data-section="explore" data-reveal-skip data-image-reveal-skip aria-labelledby="explore-title">
            <header className={styles.intro}>
                <EditorialDivider className={styles.divider} reveal={false} />
                <h2 id="explore-title">{text("site_explore_title")}</h2>
                <p>{text("site_explore_description")}</p>
            </header>
            <ul className={styles.cards} role="list">
                {destinations.map(({ key, fallback }) => {
                    const image = images[`site_image_explore_${key}`] || fallback;
                    const title = text(`site_explore_${key}_title`);
                    return (
                        <li key={key}>
                            <Link href={mainLinks[key].href} className={styles.card}>
                                <SkeletonImage revealOnLoad={false} src={image} alt={pageImageAlt[image] || ""} fill sizes="(min-width: 56rem) 30vw, 100vw" />
                                <span className={styles.eyebrow}>{text(`site_explore_${key}_eyebrow`)}</span>
                                <div className={styles.copy}>
                                    <h3>{title}</h3>
                                    <p>{text(`site_explore_${key}_description`)}</p>
                                </div>
                                <span className={`${buttonStyles.button} ${styles.action}`}>
                                    <BrandMark />
                                    <RollingLabel>{text(`site_explore_${key}_cta`)}</RollingLabel>
                                    <BrandMark />
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
