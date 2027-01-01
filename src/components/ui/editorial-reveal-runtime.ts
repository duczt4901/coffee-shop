import { observeMotion, observeScroll } from "@/lib/native-motion";
import { getScrollViewportHeight } from "@/lib/scroll-viewport";
import { splitLines } from "@/lib/split-lines";
import { splitWords } from "@/lib/split-words";
import { isRevealVisible, REVEAL } from "@/lib/reveal";
import styles from "./EditorialReveal.module.css";

const CONTENT_FRAMES = [
    { opacity: 0, transform: "translateY(16px)" },
    { opacity: 1, transform: "translateY(0)" },
];
const TEXT_FRAMES = [{ transform: "translateY(160%)" }, { transform: "translateY(0)" }];
const REVEALS = {
    words: TEXT_FRAMES,
    lines: CONTENT_FRAMES,
    block: CONTENT_FRAMES,
    fade: [{ opacity: 0 }, { opacity: 1 }],
    border: [
        { transform: "scaleX(0)", transformOrigin: "left" },
        { transform: "scaleX(1)", transformOrigin: "left" },
    ],
    marker: [
        { transform: "scale(0) rotate(20deg)", transformOrigin: "left top" },
        { transform: "scale(1) rotate(0)", transformOrigin: "left top" },
    ],
};

export function setupEditorialReveal(scope: HTMLElement) {
    if (typeof scope.animate !== "function") return;

    return observeMotion("(prefers-reduced-motion: no-preference)", () => {
        const footerBoundary = scope.closest<HTMLElement>("[data-footer-reveal]");
        const animations = new Map<HTMLElement, Animation[]>();
        const splits = new Map<HTMLElement, () => void>();
        const runtime = window.__lavuonReveal;
        const modeFor = (target: HTMLElement) => (runtime?.revealMode?.(target) ?? target.dataset.reveal) as keyof typeof REVEALS;
        const candidates = runtime?.prepareContent?.(scope) ?? Array.from(scope.querySelectorAll<HTMLElement>("[data-reveal]"));
        const targets = candidates.filter(target => {
            // A native wrapper starts its own stagger, but shares the surrounding
            // EditorialReveal controller, including any inline rules and links.
            const group = target.closest("[data-reveal-wrap]") ?? target;
            return (group === scope || group.closest("[data-editorial-reveal]") === scope) && modeFor(target) in REVEALS;
        });
        const pending = runtime?.contentGroups?.(targets) ?? new Map([[scope, targets]]);
        let stop = () => {};
        const cleanup = () => {
            stop();
            window.removeEventListener("lavuon:reveal-done", sync);
            window.removeEventListener("lavuon:entry-ready", onEntry);
            scope.removeEventListener("focusin", revealFocused);
            animations.forEach(parts => parts.forEach(animation => animation.cancel()));
            animations.clear();
            splits.forEach(revert => revert());
            splits.clear();
            targets.forEach((target) => target.removeAttribute("data-reveal-pending"));
            pending.clear();
        };
        const fail = (error: unknown) => {
            cleanup();
            console.error("Text reveal failed; keeping its content visible.", error);
        };

        const reveal = (target: HTMLElement, delay: number, entry = false) => {
            const mode = modeFor(target);
            if (!entry) runtime?.scheduleImages?.(target, delay);
            if (target.tagName === "IMG") return;
            let parts = [{ element: target, index: 0 }];
            // Measure at the group's start, after layout, for both arrival and scroll.
            if (mode === "words") {
                const split = splitWords(target, styles.word, styles.mask);
                splits.set(target, split.revert);
                parts = split.words.map((element, index) => ({ element, index }));
            } else if (target.tagName === "P" || target.dataset.reveal === "lines") {
                const split = splitLines(target, styles.word, styles.mask);
                if (split.parts.length) {
                    splits.set(target, split.revert);
                    parts = split.parts;
                }
            }
            target.removeAttribute("data-reveal-pending");
            const frames = splits.has(target) ? TEXT_FRAMES : REVEALS[mode];
            const stagger = mode === "words" ? REVEAL.wordStagger : REVEAL.lineStagger;
            const running: Animation[] = [];
            animations.set(target, running);
            parts.forEach(({ element, index }, i) => {
                const animation = element.animate(frames, {
                    duration: REVEAL.duration,
                    delay: delay + index * stagger,
                    easing: REVEAL.easing,
                    fill: "both",
                });
                animation.onfinish = () => {
                    animation.cancel();
                    const linkLabel = mode === "words" && target.tagName === "SPAN";
                    if (linkLabel) element.parentElement?.classList.add(styles.finished);
                    if (i === parts.length - 1) {
                        animations.delete(target);
                        if (!linkLabel) {
                            splits.get(target)?.();
                            splits.delete(target);
                        }
                    }
                };
                running.push(animation);
            });
        };
        const takeEntry = () => {
            for (const [wrap, elements] of pending) {
                const remaining = elements.filter(target => {
                    if (!runtime?.ownsEntry?.(target)) return true;
                    const delay = runtime.takeTextDelay?.(target);
                    if (delay !== undefined) reveal(target, delay, true);
                    else target.removeAttribute("data-reveal-pending");
                    return false;
                });
                if (!remaining.length) pending.delete(wrap);
                else if (remaining.length !== elements.length) pending.set(wrap, remaining);
            }
            if (!pending.size) stop();
        };
        const onEntry = () => {
            try { takeEntry(); } catch (error) { fail(error); }
        };
        const sync = () => {
            if (document.documentElement.dataset.revealActive === "true") return;
            const viewport = getScrollViewportHeight();
            const atPageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
            const clip = footerBoundary?.getBoundingClientRect();
            for (const [wrap, elements] of pending) {
                const bounds = runtime?.wrapBounds?.(wrap) ?? (wrap.firstElementChild ?? wrap).getBoundingClientRect();
                const top = Math.max(bounds.top, clip?.top ?? bounds.top);
                const bottom = Math.min(bounds.top + bounds.height, clip?.bottom ?? Infinity);
                if (!isRevealVisible({ top, height: Math.max(0, bottom - top) }, viewport, atPageEnd)) continue;

                pending.delete(wrap);
                elements.forEach((target, index) => reveal(target, index * REVEAL.elementStagger));
            }
            if (!pending.size) stop();
        };
        const revealFocused = (event: FocusEvent) => {
            const focused = event.target;
            if (!(focused instanceof Node)) return;
            const containsFocus = (target: HTMLElement) => target.contains(focused) || target.closest("a, button, summary")?.contains(focused);
            // Keyboard users must not have to wait for their turn in the sequence.
            for (const [wrap, elements] of pending) {
                if (!elements.some(containsFocus)) continue;
                elements.forEach(target => target.removeAttribute("data-reveal-pending"));
                pending.delete(wrap);
            }
            for (const [target, running] of animations) {
                if (containsFocus(target)) running.forEach(animation => animation.finish());
            }
            if (!pending.size) stop();
        };
        try {
            for (const target of targets) {
                if (target.tagName !== "IMG") target.setAttribute("data-reveal-pending", "");
            }
            window.addEventListener("lavuon:reveal-done", sync);
            window.addEventListener("lavuon:entry-ready", onEntry);
            takeEntry();
            if (pending.size) stop = observeScroll(sync, fail);
            if (!pending.size) stop();
            scope.addEventListener("focusin", revealFocused);
        } catch (error) {
            fail(error);
        }
        return cleanup;
    });
}
