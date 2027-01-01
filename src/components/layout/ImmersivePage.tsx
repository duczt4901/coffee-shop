"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { observeMotion, observeScroll } from "@/lib/native-motion";
import { getScrollViewportHeight } from "@/lib/scroll-viewport";
import styles from "./ImmersivePage.module.css";

type ImmersivePageProps = {
    backdrop: ReactNode;
    heroContent?: ReactNode;
    children: ReactNode;
    overlay?: boolean;
    textScrim?: boolean;
    pageName?: string;
    heroLabelledBy?: string;
};

export function ImmersivePage({ backdrop, heroContent, children, overlay = true, textScrim = false, pageName, heroLabelledBy }: ImmersivePageProps): React.ReactElement {
    const mediaRef = useRef<HTMLDivElement>(null);
    const mediaClasses = [styles.heroMedia, overlay && styles.shadedMedia, textScrim && styles.textScrim].filter(Boolean).join(" ");

    useLayoutEffect(() => {
        const media = mediaRef.current;
        if (!media) return;
        if (typeof CSS !== "undefined" && CSS.supports("(animation-timeline: view()) and (animation-range: entry) and (animation-range: exit-crossing 0% exit-crossing 100%)")) return;
        const motionQuery = pageName === "home"
            ? "(prefers-reduced-motion: no-preference) and (min-width: 48rem)"
            : "(prefers-reduced-motion: no-preference)";
        return observeMotion(motionQuery, () => {
            let previousDistance = -1;
            const stop = observeScroll(() => {
                const bounds = media.getBoundingClientRect();
                const distance = Math.max(0, Math.min(bounds.height || getScrollViewportHeight(), -bounds.top));
                if (distance === previousDistance) return;
                previousDistance = distance;
                media.style.setProperty("--hero-parallax", `${distance * 0.5}px`);
            });
            return () => {
                stop();
                media.style.removeProperty("--hero-parallax");
            };
        });
    }, [pageName]);

    return (
        <div data-page={pageName} className={styles.pageFrame}>
            <section data-hero data-section="hero" className={styles.heroSection} aria-labelledby={heroLabelledBy}>
                <div ref={mediaRef} data-hero-media data-image-reveal-skip aria-hidden="true" className={mediaClasses}>
                    <div className={styles.heroBackdrop}>
                        {backdrop}
                    </div>
                </div>

                <div data-hero-content className={styles.heroContent}>{heroContent}</div>
            </section>

            <div className={styles.pageContent}>{children}</div>
        </div>
    );
}
