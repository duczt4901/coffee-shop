import { observeScroll } from "@/lib/native-motion";
import { splitWords } from "@/lib/split-words";
import { getScrollViewportHeight } from "@/lib/scroll-viewport";
import type { CoffeeParallaxHandle } from "./CoffeeParallaxScene";
import styles from "./CoffeeBagExperience.module.css";

export function setupCoffeeExperience(section: HTMLElement, modelRef: { current: CoffeeParallaxHandle | null }) {
    const scene = section.querySelector<HTMLElement>("[data-coffee-scene]");
    const openingCopy = section.querySelector<HTMLElement>("[data-display-copy]");
    if (!scene || !openingCopy) return;

    const photo = scene.querySelector<HTMLImageElement>("[data-coffee-photo]");
    const mobile = window.matchMedia("(max-width: 47.999rem)");
    const nativeTimeline = typeof CSS !== "undefined" && CSS.supports("(animation-timeline: view()) and (view-timeline: --coffee-beans block)");
    const reducedMotion = nativeTimeline ? null : window.matchMedia("(prefers-reduced-motion: reduce)");
    const fallback = nativeTimeline ? null : modelRef.current;
    let exited: boolean | undefined;
    section.classList.add(styles.animated);
    const sync = () => {
        const bounds = scene.getBoundingClientRect();
        const viewport = getScrollViewportHeight();
        let openingExited = bounds.top + bounds.height * 0.65 <= viewport * 0.6;
        if (openingExited && mobile.matches && photo) {
            const photoBounds = photo.getBoundingClientRect();
            const copyBounds = openingCopy.getBoundingClientRect();
            // Ignore the photo's transparent top edge and the copy's accent padding.
            openingExited = photoBounds.top + photoBounds.height * 0.08 <= copyBounds.bottom - copyBounds.height * 0.1;
        }
        if (fallback && !reducedMotion?.matches) {
            fallback.setProgress((viewport - bounds.top) / (viewport + bounds.height));
        }
        if (exited === openingExited) return;
        exited = openingExited;
        openingCopy.classList.toggle(styles.copyVisible, !openingExited);
        openingCopy.classList.toggle(styles.copyAbove, openingExited);
    };

    const split = splitWords(openingCopy, styles.revealWord, styles.revealLine);
    split.words.forEach((word, index) => word.style.setProperty("--word-index", String(index)));
    const stop = observeScroll(sync);
    const updateMotion = () => {
        if (reducedMotion?.matches) fallback?.setProgress(0.5);
        sync();
    };
    reducedMotion?.addEventListener("change", updateMotion);

    return () => {
        stop();
        reducedMotion?.removeEventListener("change", updateMotion);
        fallback?.setProgress(0.5);
        split.revert();
        openingCopy.classList.remove(styles.copyVisible, styles.copyAbove);
        section.classList.remove(styles.animated);
    };
}
