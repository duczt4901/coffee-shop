import { observeMotion, observeScroll } from "@/lib/native-motion";
import { isRevealVisible, REVEAL } from "@/lib/reveal";
import { getScrollViewportHeight } from "@/lib/scroll-viewport";

const pendingAttribute = "data-image-reveal-pending";
const zoomAttribute = "data-image-reveal-zoom";
const skipSelector = "[data-image-reveal-skip]";
const zoomFrames = [{ "--image-reveal-progress": "0" }, { "--image-reveal-progress": "1" }];
const maskFrames = [{ clipPath: "inset(100% 0 0)" }, { clipPath: "inset(0)" }];

export function setupSiteImageReveal(root: HTMLElement) {
    if (typeof IntersectionObserver === "undefined" || typeof root.animate !== "function") return;

    const shown = new WeakSet<HTMLImageElement>();
    return observeMotion("(prefers-reduced-motion: no-preference)", () => {
        const pending = new Map<HTMLImageElement, Element>();
        const inView = new Set<HTMLImageElement>();
        const active = new Map<HTMLImageElement, Animation>();
        const zoom = typeof CSS.registerProperty === "function";

        const untrack = (image: HTMLImageElement) => {
            pending.delete(image);
            inView.delete(image);
            observer.unobserve(image);
            image.removeAttribute(pendingAttribute);
        };
        const sync = () => {
            if (!inView.size || root.querySelector("[data-page-reveal][data-reveal-state='waiting']:not([hidden])")) return;
            const viewport = getScrollViewportHeight();
            const page = document.documentElement;
            const atPageEnd = window.scrollY + window.innerHeight >= page.scrollHeight - 1;

            for (const image of inView) {
                const frame = pending.get(image)!;
                const bounds = frame.getBoundingClientRect();
                // A split layout can become full-bleed at its mobile breakpoint.
                if (bounds.left <= 1 && bounds.right >= page.clientWidth - 1) {
                    shown.add(image);
                    untrack(image);
                    continue;
                }
                if (!image.complete || !image.naturalWidth || !isRevealVisible(bounds, viewport, atPageEnd)) continue;

                shown.add(image);
                untrack(image);
                const animation = image.animate(zoom ? zoomFrames : maskFrames, { duration: REVEAL.duration, easing: REVEAL.easing });
                if (zoom) image.setAttribute(zoomAttribute, "");
                active.set(image, animation);
                const finish = () => {
                    active.delete(image);
                    image.removeAttribute(zoomAttribute);
                };
                void animation.finished.then(finish, finish);
            }
        };
        const observer = new IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) {
                const image = target as HTMLImageElement;
                if (!pending.has(image)) continue;
                if (isIntersecting) inView.add(image);
                else inView.delete(image);
            }
            sync();
        });
        const track = (image: HTMLImageElement) => {
            if (shown.has(image) || pending.has(image) || image.closest(skipSelector)) return;
            if (image.complete && image.currentSrc && !image.naturalWidth) return;
            pending.set(image, image.closest("[data-image-reveal]") ?? image);
            image.setAttribute(pendingAttribute, "");
            observer.observe(image);
        };
        const scan = (element: Element) => {
            if (element instanceof HTMLImageElement) track(element);
            element.querySelectorAll("img").forEach(track);
        };
        const changes = new MutationObserver(records => {
            for (const { addedNodes } of records) {
                addedNodes.forEach(node => { if (node instanceof Element && root.contains(node)) scan(node); });
            }
            for (const image of pending.keys()) {
                if (!root.contains(image)) untrack(image);
            }
        });
        const settle = (event: Event) => {
            const image = event.target;
            if (!(image instanceof HTMLImageElement)) return;
            if (event.type === "error") untrack(image);
            else {
                track(image);
                sync();
            }
        };

        scan(root);
        changes.observe(root, { childList: true, subtree: true });
        root.addEventListener("load", settle, true);
        root.addEventListener("error", settle, true);
        window.addEventListener("lavuon:entry-ready", sync);
        window.addEventListener("lavuon:reveal-done", sync);
        const stop = observeScroll(sync);
        return () => {
            stop();
            changes.disconnect();
            observer.disconnect();
            root.removeEventListener("load", settle, true);
            root.removeEventListener("error", settle, true);
            window.removeEventListener("lavuon:entry-ready", sync);
            window.removeEventListener("lavuon:reveal-done", sync);
            for (const image of pending.keys()) image.removeAttribute(pendingAttribute);
            for (const [image, animation] of active) {
                animation.cancel();
                image.removeAttribute(zoomAttribute);
            }
        };
    });
}
