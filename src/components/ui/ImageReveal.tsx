"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { enhanceWhenVisible } from "@/lib/enhance-when-visible";
import type { ImageRevealDirection } from "@/lib/site-image-reveal";
import styles from "./ImageReveal.module.css";

type ImageRevealProps = {
    children: ReactNode;
    parallax?: number;
    effect?: "center" | "slide";
    from?: ImageRevealDirection;
    revealFullBleed?: boolean;
};

/** Fills an existing positioned image frame without changing its layout. */
export function ImageReveal({ children, parallax = 80, effect, from, revealFullBleed }: ImageRevealProps) {
    const rootRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        return enhanceWhenVisible(root, () => import("./image-reveal-runtime").then(module => element => module.setupImageReveal(element, parallax)));
    }, [parallax]);

    return (
        <div ref={rootRef} className={styles.root} data-image-reveal data-image-reveal-effect={effect} data-image-reveal-from={from} data-image-reveal-full-bleed={revealFullBleed || undefined}>
            <div data-image-reveal-layer className={styles.layer}>
                {children}
            </div>
        </div>
    );
}
