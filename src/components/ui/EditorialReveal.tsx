"use client";

import { useCallback, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { enhanceWhenVisible } from "@/lib/enhance-when-visible";
import styles from "./EditorialReveal.module.css";
import { Button } from "./Button";
import { LinkMarker } from "./LinkMarker";

type EditorialRevealProps = HTMLAttributes<HTMLElement> & {
    as?: "div" | "section" | "header" | "figure" | "figcaption" | "ul";
    root?: boolean;
    inline?: boolean;
    step?: number;
};

export function EditorialReveal({ as, className, children, step, root, inline, ...attributes }: EditorialRevealProps) {
    const Scope = as ?? "div";
    const scopeRef = useRef<HTMLElement>(null);
    const attachScope = useCallback((element: HTMLElement | null) => { scopeRef.current = element; }, []);
    const pathname = usePathname();

    useLayoutEffect(() => {
        const scope = scopeRef.current;
        if (!scope) return;
        // Inline rules and links share the surrounding sequence when there is one.
        if (inline && scope.parentElement?.closest("[data-reveal-wrap]")) return;
        // A display:contents wrapper has no intersection box. Preload the runtime
        // from its container, then let the group bounds decide when to start.
        const anchor = as ? scope : scope.parentElement;
        if (!anchor) return;
        return enhanceWhenVisible(anchor, () => import("./editorial-reveal-runtime").then(module => () => module.setupEditorialReveal(scope)));
    }, [as, inline, pathname]);

    return (
        <Scope
            {...attributes}
            ref={attachScope}
            className={[styles.scope, !as && styles.unboxed, className].filter(Boolean).join(" ")}
            data-editorial-reveal
            data-reveal-root={root || undefined}
            data-reveal-wrap={root || inline ? undefined : true}
            data-reveal-step={step}
        >
            {children}
        </Scope>
    );
}

export function RevealLine({ side = "top", thickness = 1, className = "" }: { side?: "top" | "bottom"; thickness?: number; className?: string }) {
    return (
        <EditorialReveal inline>
            <span aria-hidden="true" data-reveal="border" data-edge={side} className={`${styles.divider} ${className}`} style={{ height: thickness }} />
        </EditorialReveal>
    );
}

export function RevealLink({
    href,
    children,
    variant = "button",
    className = "",
    step,
}: {
    href: string;
    children: ReactNode;
    variant?: "button" | "border";
    className?: string;
    step?: number;
}) {
    const router = useRouter();
    const navigateAnchor = (event: { preventDefault: () => void }) => {
        if (!href.startsWith("#") || href.length === 1) return;
        const target = document.getElementById(href.slice(1));
        if (!target) return;
        event.preventDefault();
        router.push(href, { scroll: false });
        target.scrollIntoView({ behavior: "instant", block: "start" });
    };
    const bordered = variant === "border";
    if (!bordered)
        return (
            <EditorialReveal inline step={step}>
                <Button href={href} className={className} onNavigate={navigateAnchor}>
                    <span data-reveal="words" className={styles.label}>
                        {children}
                    </span>
                </Button>
            </EditorialReveal>
        );
    return (
        <EditorialReveal inline step={step}>
            <Link href={href} className={`${styles.borderLink} ${className}`} onNavigate={navigateAnchor}>
                {bordered && <span aria-hidden="true" data-reveal="border" data-reveal-border className={styles.border} />}
                <span data-reveal="words" className={styles.label}>
                    {children}
                </span>
                {bordered && (
                    <span aria-hidden="true" data-reveal="marker" className={styles.marker}>
                        <LinkMarker />
                    </span>
                )}
            </Link>
        </EditorialReveal>
    );
}
