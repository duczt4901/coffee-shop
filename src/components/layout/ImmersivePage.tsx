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
    extendBackdrop?: boolean;
    className?: string;
};

export function ImmersivePage({ backdrop, heroContent, children, overlay = true, extendBackdrop = false, className = "" }: ImmersivePageProps): React.ReactElement {
    const mediaRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const media = mediaRef.current;
        if (!media) return;
        if (typeof CSS !== "undefined" && CSS.supports("(animation-timeline: view()) and (animation-range: entry) and (animation-range: exit-crossing 0% exit-crossing 100%)")) return;
        return observeMotion("(prefers-reduced-motion: no-preference)", () => {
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
    }, []);

    return (
        <div className="relative isolate">
            <section data-hero className="relative">
                <div ref={mediaRef} data-hero-media data-image-reveal-skip aria-hidden="true" className={`${styles.media} ${extendBackdrop ? styles.extendedMedia : ""} pointer-events-none z-0 bg-neutral-950`}>
                    <div className={`${styles.backdropParallax} absolute inset-x-0 -inset-y-[16svh] ${className}`}>
                        {backdrop}
                    </div>

                    {overlay && (
                        <>
                            <div className="absolute inset-0 bg-black/20" />

                            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.16)_0%,transparent_38%,rgba(0,0,0,0.35)_100%)]" />

                            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.28)_0%,transparent_48%)]" />
                        </>
                    )}
                </div>

                <div data-hero-content className={`${styles.heroContent} relative z-10`}>{heroContent}</div>
            </section>

            <div className="relative z-20 bg-background">{children}</div>
        </div>
    );
}
