import type { Metadata } from "next";
import { homeContent } from "@/data/page-content";
import type { ReactElement } from "react";

import { ImmersivePage } from "@/components/layout/ImmersivePage";
import { CoffeeBagExperience } from "@/components/experience/CoffeeBagExperience";
import { createMetadata } from "@/lib/metadata";
// import { CoffeeOriginSection } from "@/components/sections/home-page/CoffeeOriginSection";
import { BenefitsSection } from "@/components/sections/home-page/BenefitsSection";
import { ProcessGallerySection } from "@/components/sections/home-page/ProcessGallerySection";
import { HeroVideo, FeaturedProducts } from "@/components/sections/home-page";
import { BrandIntro } from "@/components/layout/BrandIntro";
import { HomeOpeningSections } from "./HomeOpeningSections";
import styles from "./page.module.css";

export const metadata: Metadata = createMetadata({
    path: "/",
});

export default function HomePage(): ReactElement {
    return (
        <>
            <ImmersivePage extendBackdrop backdrop={<HeroVideo />} heroContent={<div data-hero-brand className={styles.heroBrand}><BrandIntro heading slogan={homeContent.hero_slogan} /></div>}>
                <BenefitsSection />
                <div className={styles.homeSections}>
                    <HomeOpeningSections />
                    {/* <CoffeeOriginSection /> */}
                    <ProcessGallerySection />
                    <section className="bg-background font-cormorant text-foreground" aria-labelledby="product-title">
                        <CoffeeBagExperience />
                        <div className="px-page pb-section-large">
                            <FeaturedProducts limit={4} />
                        </div>
                    </section>
                </div>
            </ImmersivePage>
        </>
    );
}
