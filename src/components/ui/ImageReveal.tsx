"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { enhanceWhenVisible } from "@/lib/enhance-when-visible";
import styles from "./ImageReveal.module.css";

/** Fills an existing positioned image frame without changing its layout. */
export function ImageReveal({ children, parallax = 80 }: { children: ReactNode; parallax?: number }) {
    const rootRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        return enhanceWhenVisible(root, () => import("./image-reveal-runtime").then(module => element => module.setupImageReveal(element, parallax)));
    }, [parallax]);

    return (
        <div ref={rootRef} className={styles.root} data-image-reveal>
            <div data-image-reveal-layer className={styles.layer}>
                {children}
            </div>
        </div>
    );
}
