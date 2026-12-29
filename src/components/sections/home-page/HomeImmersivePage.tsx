"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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
    const controlRef = useRef<HTMLButtonElement>(null);
    const requestedPlayback = useRef<boolean | undefined>(undefined);
    const syncPlayback = useRef<() => void>(null);
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        const video = videoRef.current;
        const control = controlRef.current;
        const hero = video?.closest("[data-hero]");
        if (!video || !control || !hero) return;

        let inView = false;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const reveal = document.querySelector<HTMLElement>("[data-page-reveal]");
        const updatePlayback = () => {
            const pageReady = !reveal || reveal.hidden || reveal.dataset.revealState !== "waiting";
            const wantsPlayback = requestedPlayback.current ?? !reducedMotion.matches;
            if (pageReady && inView && !document.hidden && wantsPlayback) {
                if (!video.getAttribute("src")) video.src = pageVideos.home_video_hero;
                void video.play().catch(() => {
                    /* Autoplay can be blocked by browser preferences. */
                });
            } else {
                video.pause();
            }
        };

        syncPlayback.current = updatePlayback;
        control.hidden = false;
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
            syncPlayback.current = null;
            control.hidden = true;
            observer.disconnect();
            revealObserver.disconnect();
            document.removeEventListener("visibilitychange", updatePlayback);
            reducedMotion.removeEventListener("change", updatePlayback);
            video.pause();
        };
    }, []);

    const videoAction = playing ? "Tạm dừng video" : "Phát video";
    return (
        <ImmersivePage
            pageName="home"
            heroLabelledBy={heroLabelledBy}
            backdrop={
                <div className={styles.media}>
                    <video
                        id="home-hero-video"
                        ref={videoRef}
                        data-hero-video
                        muted
                        loop
                        playsInline
                        preload="none"
                        poster={poster}
                        aria-hidden="true"
                        onPlay={() => setPlaying(true)}
                        onPause={() => setPlaying(false)}
                        onError={() => setPlaying(false)}
                        className={styles.video}
                    />
                </div>
            }
            heroContent={
                <>
                    {heroContent}
                    <button
                        ref={controlRef}
                        type="button"
                        hidden
                        data-hero-video-control
                        aria-label={videoAction}
                        aria-controls="home-hero-video"
                        title={videoAction}
                        className={styles.playback}
                        onClick={() => {
                            requestedPlayback.current = videoRef.current?.paused ?? false;
                            syncPlayback.current?.();
                        }}
                    >
                        <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path d={playing ? "M5 4h3v12H5zM12 4h3v12h-3z" : "M7 4v12l9-6z"} />
                        </svg>
                    </button>
                </>
            }
        >
            {children}
        </ImmersivePage>
    );
}
