import { observeMotion, observeScroll } from "@/lib/native-motion";
import { getScrollViewportHeight } from "@/lib/scroll-viewport";
import styles from "./ImageReveal.module.css";

export function setupImageReveal(root: HTMLElement, parallax: number) {
    const layer = root.querySelector<HTMLElement>("[data-image-reveal-layer]");
    if (!layer) return;

    const mobileHome = root.closest('[data-page="home"]') ? window.matchMedia("(width < 48rem)") : null;
    const distance = Math.max(0, parallax);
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
            // Keep the crop on small gallery frames within 10% of their height.
            const range = mobileHome?.matches ? Math.min(distance, 24, height * 0.1) : distance;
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
