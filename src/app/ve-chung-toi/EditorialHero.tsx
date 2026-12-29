import type { ReactNode } from "react";
import { BrandMark } from "@/components/layout/BrandIntro";
import { ImmersivePage } from "@/components/layout/ImmersivePage";
import { EditorialReveal, RevealLine } from "@/components/ui/EditorialReveal";
import { ImageReveal } from "@/components/ui/ImageReveal";
import { SkeletonImage } from "@/components/ui/SkeletonImage";
import type { ImageRevealDirection } from "@/lib/site-image-reveal";
import styles from "./page.module.css";

export function EditorialDivider({ className = "", reveal = true, coffeePrint }: { className?: string; reveal?: boolean; coffeePrint?: "after" }) {
    return (
        <div className={className ? `${styles.ornamentRule} ${className}` : styles.ornamentRule} data-coffee-print={coffeePrint} aria-hidden="true">
            {reveal ? <RevealLine className={styles.ruleLine} /> : <span className={styles.staticRule} />}
            <div data-reveal={reveal ? "block" : undefined} className={styles.ornament}>
                <BrandMark />
            </div>
        </div>
    );
}

export function EditorialPhoto({ src, alt, className = "", sizes, from, as: Frame = "figure" }: {
    src: string;
    alt: string;
    className?: string;
    sizes: string;
    from?: ImageRevealDirection;
    as?: "figure" | "div";
}) {
    return (
        <Frame className={`${styles.photo} ${className}`}>
            <ImageReveal parallax={40} from={from}>
                <SkeletonImage src={src} alt={alt} fill sizes={sizes} className={styles.image} />
            </ImageReveal>
        </Frame>
    );
}

export function EditorialHero({ image, eyebrow, title, actions, children }: {
    image: string;
    eyebrow?: string;
    title: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
}) {
    return (
        <ImmersivePage
            textScrim
            backdrop={<SkeletonImage src={image} alt="" fill sizes="100vw" loading="eager" fetchPriority="high" className={styles.image} />}
            heroContent={
                <EditorialReveal>
                    <div className={styles.heroHeading}>
                        <div data-reveal="block" className={styles.ornament}>
                            <BrandMark />
                        </div>
                        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
                        <h1>{title}</h1>
                        {actions}
                    </div>
                </EditorialReveal>
            }
        >
            {children}
        </ImmersivePage>
    );
}
