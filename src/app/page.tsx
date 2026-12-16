import type { Metadata } from "next";
import { aboutContent, homeContent } from "@/data/page-content";
import type { ReactElement } from "react";

import { CoffeeBagExperience } from "@/components/experience/CoffeeBagExperience";
import { createMetadata } from "@/lib/metadata";
import { BenefitsSection } from "@/components/sections/home-page/BenefitsSection";
import { ProcessGallerySection } from "@/components/sections/home-page/ProcessGallerySection";
import { HomeImmersivePage, FeaturedProducts } from "@/components/sections/home-page";
import { BrandIntro } from "@/components/layout/BrandIntro";
import { Button } from "@/components/ui/Button";
import { HomeOpeningSections } from "./HomeOpeningSections";
import styles from "./HomePage.module.css";

export const metadata: Metadata = createMetadata({
    path: "/",
});

export default function HomePage(): ReactElement {
    const titleId = "home-title";
    return (
        <HomeImmersivePage
            heroLabelledBy={titleId}
            heroContent={
                <div className={styles.heroBrand}>
                    <BrandIntro heading headingId={titleId} slogan={homeContent.hero_slogan} />
                    <Button href="/san-pham/" className={styles.heroCatalogue}>{aboutContent.about_cta_2}</Button>
                </div>
            }
        >
            <BenefitsSection />
            <div className={styles.sectionStack}>
                <HomeOpeningSections />
                <ProcessGallerySection />
                <section data-section="featured-coffee" className={styles.featuredCoffee} aria-labelledby="product-title">
                    <CoffeeBagExperience />
                    <FeaturedProducts limit={4} className={styles.featuredShelf} />
                </section>
            </div>
        </HomeImmersivePage>
    );
}
