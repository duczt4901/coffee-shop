"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { preload } from "react-dom";
import { ImmersivePage } from "@/components/layout/ImmersivePage";
import { homeImages as images, pageVideos } from "@/data/page-images";
import styles from "./HomeImmersivePage.module.css";

export function HomeImmersivePage({ heroContent, heroLabelledBy, children }: {
    heroContent: ReactNode;
    heroLabelledBy: string;
    children: ReactNode;
}) {
    const poster = images.home_image_coffee_cherry_sorting_hero_poster;
    if (poster) preload(poster, { as: "image", fetchPriority: "high" });
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const video = videoRef.current;
        const hero = video?.closest("[data-hero]");
        if (!video || !hero) return;

        let inView = false;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const reveal = document.querySelector<HTMLElement>("[data-page-reveal]");
        const updatePlayback = () => {
            const pageReady = !reveal || reveal.hidden || reveal.dataset.revealState !== "waiting";
            if (pageReady && inView && !document.hidden && !reducedMotion.matches) {
                if (!video.getAttribute("src")) video.src = pageVideos.home_video_hero;
                void video.play().catch(() => {
                    /* Autoplay can be blocked by browser preferences. */
                });
            } else {
                video.pause();
            }
        };

        const observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            updatePlayback();
        });
        observer.observe(hero);
        const revealObserver = new MutationObserver(updatePlayback);
        if (reveal) revealObserver.observe(reveal, { attributes: true, attributeFilter: ["data-reveal-state", "hidden"] });
        document.addEventListener("visibilitychange", updatePlayback);
        reducedMotion.addEventListener("change", updatePlayback);

        return () => {
            observer.disconnect();
            revealObserver.disconnect();
            document.removeEventListener("visibilitychange", updatePlayback);
            reducedMotion.removeEventListener("change", updatePlayback);
            video.pause();
        };
    }, []);

    return (
        <ImmersivePage
            pageName="home"
            heroLabelledBy={heroLabelledBy}
            backdrop={
                <div className={styles.media}>
                    <video
                        ref={videoRef}
                        data-hero-video
                        muted
                        loop
                        playsInline
                        preload="none"
                        poster={poster}
                        aria-hidden="true"
                        className={styles.video}
                    />
                </div>
            }
            heroContent={heroContent}
        >
            {children}
        </ImmersivePage>
    );
}
