import { observeMotion, observeScroll } from "@/lib/native-motion";
import { getScrollViewportHeight } from "@/lib/scroll-viewport";
import styles from "./ImageReveal.module.css";

export function setupImageReveal(root: HTMLElement, parallax: number) {
    const layer = root.querySelector<HTMLElement>("[data-image-reveal-layer]");
    if (!layer) return;

    return observeMotion("(prefers-reduced-motion: no-preference)", () => {
        const update = () => {
            const { top, height } = root.getBoundingClientRect();
            if (!height) return;
            const viewport = getScrollViewportHeight();
            const inView = top < viewport + 100 && top + height > -100;
            root.classList.toggle(styles.inView, inView);
            if (!inView) {
                layer.style.removeProperty("transform");
                return;
            }
            const progress = Math.max(0, Math.min(1, (viewport - top) / (viewport + height)));
            const range = Math.max(0, parallax);
            layer.style.transform = `translate3d(0, ${(progress - 0.5) * range}px, 0) scale(${1 + range / height})`;
        };
        const stop = observeScroll(update);
        return () => {
            stop();
            root.classList.remove(styles.inView);
            layer.style.removeProperty("transform");
        };
    });
}
