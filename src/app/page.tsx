import type { Metadata } from "next";
import { aboutContent, homeContent } from "@/data/page-content";
import type { ReactElement } from "react";

import { CoffeeBagExperience } from "@/components/experience/CoffeeBagExperience";
import { BreadcrumbSchema } from "@/components/seo/json-ld";
import { createMetadata } from "@/lib/metadata";
import { BenefitsSection } from "@/components/sections/home-page/BenefitsSection";
import { ProcessGallerySection } from "@/components/sections/home-page/ProcessGallerySection";
import { HomeImmersivePage } from "@/components/sections/home-page";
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
                    <Button href="/san-pham/">{aboutContent.about_cta_2}</Button>
                </div>
            }
        >
            <BreadcrumbSchema path="/" />
            <BenefitsSection />
            <div className={styles.sectionStack}>
                <HomeOpeningSections />
                <ProcessGallerySection />
                <section className={styles.featuredCoffee} aria-labelledby="wholesale-title">
                    <CoffeeBagExperience />
                </section>
            </div>
        </HomeImmersivePage>
    );
}
