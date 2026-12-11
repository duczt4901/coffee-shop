import type { Metadata } from "next";
import { homeContent } from "@/data/page-content";
import type { ReactElement } from "react";

import { ImmersivePage } from "@/components/layout/ImmersivePage";
import { CoffeeBagExperience } from "@/components/experience/CoffeeBagExperience";
import { createMetadata } from "@/lib/metadata";
import { BenefitsSection } from "@/components/sections/home-page/BenefitsSection";
import { ProcessGallerySection } from "@/components/sections/home-page/ProcessGallerySection";
import { HeroVideo, FeaturedProducts } from "@/components/sections/home-page";
import { BrandIntro } from "@/components/layout/BrandIntro";
import { HomeOpeningSections } from "./HomeOpeningSections";
import styles from "./HomePage.module.css";

export const metadata: Metadata = createMetadata({
    path: "/",
});

export default function HomePage(): ReactElement {
    const titleId = "home-title";
    return (
        <ImmersivePage
            pageName="home"
            extendBackdrop
            backdrop={<HeroVideo />}
            heroLabelledBy={titleId}
            heroContent={<BrandIntro heading headingId={titleId} slogan={homeContent.hero_slogan} className={styles.heroBrand} />}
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
        </ImmersivePage>
    );
}
