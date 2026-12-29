import { observeMotion, observeScroll } from "@/lib/native-motion";
import { isRevealVisible, REVEAL } from "@/lib/reveal";
import { getScrollViewportHeight } from "@/lib/scroll-viewport";

const pendingAttribute = "data-image-reveal-pending";
const zoomAttribute = "data-image-reveal-zoom";
const skipSelector = "[data-image-reveal-skip]";
const sequenceSelector = "[data-image-reveal-sequence]";
const printSelector = "[data-coffee-print]";
const revealTiming = { duration: REVEAL.duration, easing: REVEAL.easing };
const fadeFrames = [{ opacity: 0 }, { opacity: 1 }];
const zoomFrames = [{ "--image-reveal-progress": "0" }, { "--image-reveal-progress": "1" }];
const slideMasks = {
    bottom: "inset(100% 0 0)",
    top: "inset(0 0 100%)",
    left: "inset(0 100% 0 0)",
    right: "inset(0 0 0 100%)",
};

export type ImageRevealDirection = keyof typeof slideMasks;

function animateImage(image: HTMLImageElement, frame: Element, delay: number) {
    const timing = { ...revealTiming, delay, fill: "backwards" as const };
    if (frame.getAttribute("data-image-reveal-effect") === "center") {
        return frame.animate([{ clipPath: "inset(20%)" }, { clipPath: "inset(0)" }], timing);
    }
    const from = frame.getAttribute("data-image-reveal-from");
    const direction = from && Object.hasOwn(slideMasks, from) ? from as ImageRevealDirection : "bottom";
    if (typeof CSS.registerProperty !== "function") {
        return image.animate([{ clipPath: slideMasks[direction] }, { clipPath: "inset(0)" }], timing);
    }
    const animation = image.animate(zoomFrames, timing);
    image.setAttribute(zoomAttribute, direction);
    return animation;
}

export function setupSiteImageReveal(root: HTMLElement) {
    if (typeof IntersectionObserver === "undefined" || typeof root.animate !== "function") return;

    const shown = new WeakSet<Element>();
    return observeMotion("(prefers-reduced-motion: no-preference)", () => {
        const pending = new Map<HTMLImageElement, { frame: Element; trigger: Element }>();
        const prints = new Set<Element>();
        const inView = new Set<Element>();
        const startedSequences = new WeakSet<Element>();
        const active = new Map<HTMLImageElement, Animation>();

        const untrack = (image: HTMLImageElement) => {
            const trigger = pending.get(image)?.trigger;
            pending.delete(image);
            if (trigger && (trigger === image || !Array.from(pending.values()).some(item => item.trigger === trigger))) {
                inView.delete(trigger);
                observer.unobserve(trigger);
            }
            image.removeAttribute(pendingAttribute);
        };
        const play = (image: HTMLImageElement, animation: Animation) => {
            shown.add(image);
            untrack(image);
            active.set(image, animation);
            const finish = () => {
                active.delete(image);
                image.removeAttribute(zoomAttribute);
            };
            void animation.finished.then(finish, finish);
        };
        const revealSequence = (sequence: Element) => {
            startedSequences.add(sequence);
            const images = Array.from(sequence.querySelectorAll("img")).filter(image => pending.has(image));
            const loading = images.filter(image => !image.complete);
            if (loading.length) {
                // The lower row can still be outside the browser's lazy-loading range.
                for (const image of loading) {
                    if (image.loading === "lazy") image.loading = "eager";
                }
                return;
            }

            images.forEach((image, index) => {
                if (!image.naturalWidth) {
                    untrack(image);
                    return;
                }
                play(image, image.animate(fadeFrames, { ...revealTiming, delay: index * REVEAL.elementStagger, fill: "backwards" }));
            });
        };
        const untrackPrint = (host: Element) => {
            prints.delete(host);
            inView.delete(host);
            observer.unobserve(host);
            host.removeAttribute("data-print-pending");
        };
        const sync = () => {
            if (!inView.size || root.querySelector("[data-page-reveal][data-reveal-state='waiting']:not([hidden])")) return;
            const viewport = getScrollViewportHeight();
            const page = document.documentElement;
            const atPageEnd = window.scrollY + window.innerHeight >= page.scrollHeight - 1;

            for (const trigger of inView) {
                if (prints.has(trigger)) {
                    const rect = trigger.getBoundingClientRect();
                    // A print at the foot of a long article enters much later than its host.
                    const height = trigger.matches('[data-coffee-print~="bottom"]')
                        ? Math.min(rect.height, viewport * 0.2)
                        : rect.height;
                    if (isRevealVisible({ top: rect.bottom - height, height }, viewport, atPageEnd)) {
                        shown.add(trigger);
                        untrackPrint(trigger);
                    }
                    continue;
                }
                if (!(trigger instanceof HTMLImageElement)) {
                    if (startedSequences.has(trigger) || isRevealVisible(trigger.getBoundingClientRect(), viewport, atPageEnd)) revealSequence(trigger);
                    continue;
                }
                const image = trigger;
                const frame = pending.get(image)?.frame;
                if (!frame) continue;
                const bounds = frame.getBoundingClientRect();
                // A split layout can become full-bleed at its mobile breakpoint.
                if (!frame.hasAttribute("data-image-reveal-full-bleed") && bounds.left <= 1 && bounds.right >= page.clientWidth - 1) {
                    shown.add(image);
                    untrack(image);
                    continue;
                }
                if (!image.complete || !image.naturalWidth) continue;
                const start = window.__lavuonReveal?.imageStarts?.get(image);
                if (start === undefined) {
                    if (!isRevealVisible(bounds, viewport, atPageEnd)) continue;
                    if (image.closest("[data-reveal-wrap]")?.querySelector("[data-reveal-pending]")) continue;
                }
                play(image, animateImage(image, frame, start === undefined ? 0 : Math.max(0, start - performance.now())));
            }
        };
        const observer = new IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) {
                if (isIntersecting || startedSequences.has(target) || window.__lavuonReveal?.imageStarts?.has(target)) inView.add(target);
                else inView.delete(target);
            }
            sync();
        });
        const track = (image: HTMLImageElement) => {
            if (shown.has(image) || pending.has(image) || image.closest(skipSelector)) return;
            if (image.complete && image.currentSrc && !image.naturalWidth) return;
            const frame = image.closest("[data-image-reveal]") ?? image;
            image.setAttribute(pendingAttribute, "");
            const trigger = image.closest(sequenceSelector) ?? image;
            pending.set(image, { frame, trigger });
            if (window.__lavuonReveal?.imageStarts?.has(image)) inView.add(image);
            observer.observe(trigger);
        };
        const trackPrint = (host: Element) => {
            if (shown.has(host) || prints.has(host)) return;
            prints.add(host);
            host.setAttribute("data-print-pending", "");
            observer.observe(host);
        };
        const scan = (element: Element) => {
            if (element instanceof HTMLImageElement) track(element);
            element.querySelectorAll("img").forEach(track);
            if (element.matches(printSelector)) trackPrint(element);
            element.querySelectorAll(printSelector).forEach(trackPrint);
        };
        const changes = new MutationObserver(records => {
            for (const { addedNodes } of records) {
                addedNodes.forEach(node => { if (node instanceof Element && root.contains(node)) scan(node); });
            }
            for (const image of pending.keys()) {
                if (!root.contains(image)) untrack(image);
            }
            for (const host of prints) {
                if (!root.contains(host)) untrackPrint(host);
            }
        });
        const settle = (event: Event) => {
            const image = event.target;
            if (!(image instanceof HTMLImageElement)) return;
            if (event.type === "error") untrack(image);
            else {
                track(image);
                if (pending.has(image) && window.__lavuonReveal?.imageStarts?.has(image)) inView.add(image);
            }
            sync();
        };

        scan(root);
        changes.observe(root, { childList: true, subtree: true });
        root.addEventListener("lavuon:image-turn", settle);
        root.addEventListener("load", settle, true);
        root.addEventListener("error", settle, true);
        window.addEventListener("lavuon:entry-ready", sync);
        window.addEventListener("lavuon:reveal-done", sync);
        const stop = observeScroll(sync);
        return () => {
            stop();
            changes.disconnect();
            observer.disconnect();
            root.removeEventListener("lavuon:image-turn", settle);
            root.removeEventListener("load", settle, true);
            root.removeEventListener("error", settle, true);
            window.removeEventListener("lavuon:entry-ready", sync);
            window.removeEventListener("lavuon:reveal-done", sync);
            for (const image of pending.keys()) image.removeAttribute(pendingAttribute);
            for (const host of prints) host.removeAttribute("data-print-pending");
            for (const [image, animation] of active) {
                animation.cancel();
                image.removeAttribute(zoomAttribute);
            }
        };
    });
}
