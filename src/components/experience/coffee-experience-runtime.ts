import { observeScroll } from "@/lib/native-motion";
import { splitWords } from "@/lib/split-words";
import { getScrollViewportHeight } from "@/lib/scroll-viewport";
import type { CoffeeParallaxHandle } from "./CoffeeParallaxScene";
import styles from "./CoffeeBagExperience.module.css";

export function setupCoffeeExperience(section: HTMLElement, modelRef: { current: CoffeeParallaxHandle | null }) {
    const model = modelRef.current;
    const scene = section.querySelector<HTMLElement>("[data-coffee-scene]");
    const closingCopy = section.querySelector<HTMLElement>('[data-display-copy="closing"]');
    const closingTrack = closingCopy?.parentElement;
    if (!scene || !closingCopy || !closingTrack) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    section.classList.add(styles.animated);
    const sync = () => {
        const bounds = scene.getBoundingClientRect();
        const viewport = getScrollViewportHeight();
        const progress = Math.max(0, Math.min(1, (viewport - bounds.top) / (viewport + bounds.height)));
        if (!reducedMotion.matches) modelRef.current?.setProgress(progress);
        // The track keeps moving after sticky text reaches its viewport anchor.
        closingCopy.classList.toggle(styles.copyVisible, closingTrack.getBoundingClientRect().top <= viewport * 0.7);
    };

    const split = splitWords(closingCopy, styles.revealWord, styles.revealLine);
    split.words.forEach((word, index) => word.style.setProperty("--word-index", String(index)));
    const stop = observeScroll(sync);
    const updateMotion = () => {
        if (reducedMotion.matches) modelRef.current?.setProgress(0.5);
        sync();
    };
    reducedMotion.addEventListener("change", updateMotion);

    return () => {
        stop();
        reducedMotion.removeEventListener("change", updateMotion);
        model?.setProgress(0.5);
        split.revert();
        closingCopy.classList.remove(styles.copyVisible);
        section.classList.remove(styles.animated);
    };
}
