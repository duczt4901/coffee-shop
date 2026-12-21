export type PageRevealRuntime = {
    attach(overlay: HTMLElement, firstLoad: boolean, home: boolean, onReady: () => void): () => void;
    lockScroll(): () => void;
    ownsEntry?(element: Element): boolean;
    textRuns?: typeof textRuns;
    takeTextDelay?: typeof takeTextDelay;
    prepareContent?(scope: HTMLElement): HTMLElement[];
    revealMode?(element: HTMLElement): string;
    contentGroups?: typeof contentGroups;
    wrapBounds?: typeof wrapBounds;
    scheduleImages?: typeof scheduleImages;
    imageStarts?: WeakMap<Element, number>;
};

declare global {
    interface Window {
        __lavuonReveal?: PageRevealRuntime;
        __lavuonScrollLocks?: { count: number; restore?: () => void };
    }
}

const MODEL_FALLBACK_AFTER_MS = 5000;
const ENTRY_DURATION = 1600;
const COVER_DURATION = 800;
const ENTRY_DELAY = 200;
// The pre-hydration script runs without imports. Match REVEAL.elementStagger.
const ENTRY_STAGGER = 150;
const enteredContent = new WeakSet<Element>();
const ownsEntry = (element: Element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
        if (enteredContent.has(node)) return true;
    }
    return false;
};
function revealMode(element: HTMLElement) {
    if (/^H[1-6]$/.test(element.tagName)) return "words";
    if (element.tagName === "P") return "lines";
    return element.dataset.reveal ?? (element.tagName === "HR" ? "border" : "lines");
}

function isRevealText(element: HTMLElement) {
    return /^(H[1-6]|P)$/.test(element.tagName) || element.dataset.reveal === "lines";
}

// Measure before writing any spans. A line can cross several text nodes (links,
// emphasis, etc.), so keep those nodes in place and share the same line index.
function textRuns(root: HTMLElement, words = false) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    type Run = { start: number; end: number; line: number };
    const runs = new Map<Text, Run[]>();
    let line = -1;
    let lineMiddle = -Infinity;
    while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        const fragments: Run[] = [];
        const add = (start: number, end: number, rect: DOMRect) => {
            if (!rect?.height) return;
            const middle = rect.top + rect.height / 2;
            if (words || Math.abs(middle - lineMiddle) > rect.height / 2) {
                line++;
                lineMiddle = middle;
            }
            const previous = fragments.at(-1);
            if (previous?.line === line) previous.end = end;
            else fragments.push({ start, end, line });
        };
        for (const match of node.data.matchAll(/[^\t\n\f\r ]+/gu)) {
            const start = match.index;
            const end = start + match[0].length;
            range.setStart(node, start);
            range.setEnd(node, end);
            const rects = range.getClientRects();
            if (words || rects.length === 1) add(start, end, rects[0]);
            else if (rects.length > 1) {
                // The browser can break inside a token, e.g. 900–1.100 or a URL.
                let cursor = start;
                for (const char of match[0]) {
                    range.setStart(node, cursor);
                    range.setEnd(node, cursor + char.length);
                    add(cursor, cursor + char.length, range.getBoundingClientRect());
                    cursor += char.length;
                }
            }
        }
        if (fragments.length) runs.set(node, fragments);
    }

    return runs;
}

// Give mounted scopes first choice. Before hydration, paint the same text in
// an inert layer so React finds every original text node exactly where it was.
const entryText = new Map<HTMLElement, number>();
function takeTextDelay(element: HTMLElement) {
    const delay = entryText.get(element);
    entryText.delete(element);
    return delay;
}

function paintEarlyText(target: HTMLElement, delay: number, active: Set<Animation>) {
    const host = document.querySelector<HTMLElement>("[data-reveal-layer]");
    if (!host || !target.isConnected) return;
    const words = revealMode(target) === "words";
    const range = document.createRange();
    const parts: { mask: HTMLElement; part: HTMLElement; rect: DOMRect; index: number }[] = [];
    const layer = document.createElement("div");
    const origin = target.getBoundingClientRect();
    for (const [node, runs] of textRuns(target, words)) {
        const style = getComputedStyle(node.parentElement!);
        for (const { start, end, line } of runs) {
            range.setStart(node, start);
            range.setEnd(node, end);
            const rect = range.getBoundingClientRect();
            const mask = document.createElement("span");
            for (const prop of ["font-family", "font-size", "font-weight", "font-style", "font-variant-numeric", "letter-spacing", "line-height", "text-transform", "color"]) {
                mask.style.setProperty(prop, style.getPropertyValue(prop));
            }
            const part = document.createElement("span");
            if (words) part.dataset.revealWord = "";
            else part.dataset.revealLine = String(line);
            part.textContent = node.data.slice(start, end);
            mask.append(part);
            layer.append(mask);
            parts.push({ mask, part, rect, index: line });
        }
    }
    if (!parts.length) return;
    host.append(layer);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const control = target.closest("a, button, summary") ?? target;
    const animations: Animation[] = [];
    const clear = () => {
        layer.remove();
        for (const animation of animations) {
            active.delete(animation);
            animation.cancel();
        }
        window.removeEventListener("scroll", align);
        window.removeEventListener("resize", clear);
        control.removeEventListener("focusin", clear);
        motion.removeEventListener("change", clear);
    };
    const align = () => {
        if (!target.isConnected) return clear();
        const box = target.getBoundingClientRect();
        layer.style.transform = `translate(${box.left - origin.left}px, ${box.top - origin.top}px)`;
    };
    try {
        // Align the actual glyph boxes, including italic spans and Vietnamese accents.
        const offsets = parts.map(({ part, rect }) => {
            range.selectNodeContents(part);
            const box = range.getBoundingClientRect();
            return `translate(${rect.left - box.left}px, ${rect.top - box.top}px)`;
        });
        const stagger = words ? 40 : 80;
        parts.forEach(({ mask, part, index }, i) => {
            mask.style.transform = offsets[i];
            animations.push(part.animate([{ transform: "translateY(160%)" }, { transform: "translateY(0)" }], {
                duration: ENTRY_DURATION, delay: delay + index * stagger,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both",
            }));
        });
        const hide = target.animate([{ opacity: 0 }, { opacity: 0 }], {
            duration: delay + parts[parts.length - 1].index * stagger + ENTRY_DURATION, fill: "both",
        });
        animations.push(hide);
        active.add(hide);
        void hide.finished.then(clear, clear);
        control.addEventListener("focusin", clear);
        motion.addEventListener("change", clear);
        window.addEventListener("resize", clear);
        window.addEventListener("scroll", align, { passive: true });
    } catch {
        clear();
    }
}

function flushText(active: Set<Animation>) {
    window.dispatchEvent(new Event("lavuon:entry-ready"));
    try {
        for (const [element, delay] of entryText) paintEarlyText(element, delay, active);
    } finally {
        entryText.clear();
    }
}

// Images keep their own mask/zoom effect. An image inside a block joins that
// block's turn. A standalone image inside an explicit wrap takes its own turn.
const imageStarts = new WeakMap<Element, number>();
function scheduleImages(target: HTMLElement, delay: number) {
    const images = target.tagName === "IMG" ? [target as HTMLImageElement] : target.querySelectorAll?.("img");
    if (!images?.length) return;
    for (const image of images) {
        if (image.closest("[data-image-reveal-skip], [data-image-reveal-sequence]")) continue;
        imageStarts.set(image, performance.now() + delay);
        if (image.loading === "lazy") image.loading = "eager";
        image.dispatchEvent(new Event("lavuon:image-turn", { bubbles: true }));
    }
}

// Discover static copy once, never on scroll or when a live value changes.
function prepareContent(scope: HTMLElement) {
    const candidates = "[data-reveal], h1, h2, h3, h4, h5, h6, p, dt, dd, label, address, figcaption, button, summary, a, li, span, hr, [data-reveal-wrap] img";
    const selected = new Set<HTMLElement>();
    return Array.from(scope.querySelectorAll<HTMLElement>(candidates)).filter(target => {
        if (target.tagName === "H1" && target.hasAttribute("data-brand-text") && !target.hasAttribute("data-reveal-skip")) return true;
        const decoration = target.dataset.reveal === "border" || target.dataset.reveal === "marker" || target.tagName === "HR";
        if (target.closest("[data-reveal-skip], [data-hero-brand], [data-display-copy], [data-coffee-origin], [data-site-header], [data-site-menu], [aria-live], [role='status'], [role='alert'], [hidden], noscript, svg *, [role='listbox'], [role='option']")) return false;
        const image = target.tagName === "IMG";
        if (image && target.closest("[data-image-reveal-skip], [data-image-reveal-sequence]")) return false;
        if (!image && !decoration && (target.closest("[aria-hidden='true'], .sr-only") || (!target.dataset.reveal && !target.textContent?.trim()))) return false;
        if (target.parentElement?.closest("[data-reveal]")) return false;
        for (let parent = target.parentElement; parent && parent !== scope; parent = parent.parentElement) {
            if (selected.has(parent)) return false;
        }
        const details = target.closest("details");
        if (details && !details.open && !target.closest("summary")) return false;
        if (!target.dataset.reveal) {
            // Containers with their own paragraphs/headings leave those children independent.
            if (target.querySelector("h1, h2, h3, h4, h5, h6, p, dt, dd, [data-reveal], [data-editorial-reveal], input, select, textarea")) return false;
        }
        selected.add(target);
        return true;
    });
}

// Both initial entry and scroll use the same DOM order and group boundaries.
// The layout root discovers unmarked copy, but must never trigger a whole page.
function contentGroups(targets: HTMLElement[]) {
    const groups = new Map<HTMLElement, HTMLElement[]>();
    for (const target of targets) {
        const wrap = target.closest<HTMLElement>("[data-reveal-wrap]")
            ?? target.closest<HTMLElement>("[data-editorial-reveal]:not([data-reveal-root])")
            ?? target.parentElement ?? target;
        const group = groups.get(wrap);
        if (group) group.push(target);
        else groups.set(wrap, [target]);
    }
    return groups;
}

function wrapBounds(wrap: HTMLElement) {
    const rect = wrap.getBoundingClientRect();
    if (rect.height || !wrap.hasAttribute("data-editorial-reveal")) return rect;
    // display:contents has no rect. Measure the outer edges of its layout boxes.
    let top = Infinity, bottom = -Infinity;
    for (const child of Array.from(wrap.children)) {
        const box = child.getBoundingClientRect();
        if (!box.height) continue;
        top = Math.min(top, box.top);
        bottom = Math.max(bottom, box.bottom);
    }
    return bottom > top ? { top, bottom, height: bottom - top } : rect;
}

function visibleEntryGroups(main: HTMLElement) {
    const groups = contentGroups(prepareContent(main));
    for (const [wrap] of groups) {
        const bounds = wrapBounds(wrap);
        if (!bounds.height || bounds.top >= window.innerHeight || bounds.bottom <= 0) groups.delete(wrap);
    }
    return groups;
}

// Visitors can scroll after the cover opens, even while the app is downloading.
// Hand off when React attaches. Its scopes skip text that already started.
function watchEarlyScroll(main: HTMLElement, active: Set<Animation>) {
    const pending = contentGroups(prepareContent(main));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
        window.removeEventListener("scroll", sync);
        motion.removeEventListener("change", stop);
        pending.clear();
    };
    const sync = () => {
        const height = window.innerHeight;
        const end = window.scrollY + height >= document.documentElement.scrollHeight - 1;
        for (const [wrap, elements] of pending) {
            const rect = wrapBounds(wrap);
            if (!rect.height || rect.top >= height * (end ? 1 : 0.9) || rect.bottom <= height * (end ? 0 : 0.1)) continue;
            pending.delete(wrap);
            elements.forEach((element, index) => {
                if (ownsEntry(element) || !isRevealText(element)) return;
                enteredContent.add(element);
                paintEarlyText(element, index * ENTRY_STAGGER, active);
            });
        }
        if (!pending.size) stop();
    };
    motion.addEventListener("change", stop);
    window.addEventListener("scroll", sync, { passive: true });
    sync();
    return stop;
}

function lockScroll() {
    const root = document.documentElement;
    const state = window.__lavuonScrollLocks ??= { count: 0 };
    if (state.count === 0) {
        const overflow = root.style.overflow;
        const lenis = window.__lavuonLenis;
        const stoppedHere = lenis && !lenis.isStopped;
        const restore = () => {
            root.style.overflow = overflow;
            if (stoppedHere && window.__lavuonLenis === lenis) lenis.start();
        };
        try {
            root.style.overflow = "hidden";
            if (stoppedHere) lenis.stop();
            state.restore = restore;
        } catch (error) {
            restore();
            throw error;
        }
    }
    state.count++;
    let released = false;
    return () => {
        if (released) return;
        released = true;
        if (--state.count === 0) { state.restore?.(); state.restore = undefined; }
    };
}

function startReveal(overlay: HTMLElement, firstLoad: boolean, home: boolean) {
    const curtain = overlay.querySelector<HTMLElement>("[data-reveal-curtain]");
    let opened = false;
    const callbacks = new Set<() => void>();
    const notify = () => { opened = true; callbacks.forEach(callback => callback()); };
    let disposed = false;
    let finished = false;
    let frame = 0;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let mediaDeadline: ReturnType<typeof setTimeout> | undefined;
    let loadingDeadline: ReturnType<typeof setTimeout> | undefined;
    let modelDeadline: ReturnType<typeof setTimeout> | undefined;
    const animations: Animation[] = [];
    const entryAnimations = new Set<Animation>();
    let attached = false;
    let stopEarlyScroll: (() => void) | undefined;
    let keepEntryAnimations = false;
    const cancelEntries = () => entryAnimations.forEach(animation => animation.cancel());
    const root = document.documentElement;
    const content = Array.from(document.querySelectorAll<HTMLElement>("[data-site-content]"));
    const previousInert = content.map(element => element.inert);
    let locked = false;
    let releaseScroll: (() => void) | undefined;
    const cancelAnimations = () => animations.forEach(animation => {
        void animation.finished.catch(() => {});
        animation.cancel();
    });
    const unlock = () => {
        if (locked) {
            locked = false;
            releaseScroll?.();
            content.forEach((element, index) => { element.inert = previousInert[index]; });
        }
    };
    const finish = () => {
        if (disposed || finished) return;
        finished = true;
        clearTimeout(deadline);
        clearTimeout(mediaDeadline);
        clearTimeout(loadingDeadline);
        clearTimeout(modelDeadline);
        if (firstLoad && performance.now() >= MODEL_FALLBACK_AFTER_MS) root.dataset.coffeeFallback = "true";
        cancelAnimationFrame(frame);
        // Hide before cancelling fill animations so the cover cannot flash back.
        overlay.hidden = true;
        root.dataset.revealActive = "false";
        if (firstLoad) root.dataset.initialReveal = "done";
        cancelAnimations();
        if (!keepEntryAnimations) cancelEntries();
        releaseInput();
        unlock();
        notify();
        overlay.dataset.revealState = "done";
        window.dispatchEvent(new Event("lavuon:reveal-done"));
        if (firstLoad && keepEntryAnimations && !attached && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            const main = document.querySelector<HTMLElement>("main");
            if (main) stopEarlyScroll = watchEarlyScroll(main, entryAnimations);
        }
    };
    const open = () => {
        if (disposed || finished) return;
        overlay.dataset.revealState = "opening";
        notify();
        try {
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (!home) {
                // Prepare visible copy and media; never transform main or a scroll owner.
                if (!reduced) {
                    const main = document.querySelector<HTMLElement>("main");
                    const groups = main ? visibleEntryGroups(main) : [];
                    for (const [, elements] of groups) {
                        for (const [index, element] of elements.entries()) {
                            const delay = ENTRY_DELAY + index * ENTRY_STAGGER;
                            enteredContent.add(element);
                            scheduleImages(element, delay);
                            if (element.tagName === "IMG") continue;
                            const decoration = revealMode(element) === "border";
                            if (isRevealText(element)) {
                                entryText.set(element, delay);
                                continue;
                            }
                            const animation = element.animate(decoration ? [
                                { transform: "scaleX(0)", transformOrigin: "left" },
                                { transform: "scaleX(1)", transformOrigin: "left" },
                            ] : [
                                { opacity: 0, transform: "translateY(1rem) scale(0.975)" },
                                { opacity: 1, transform: "translateY(0) scale(1)" },
                            ], { duration: ENTRY_DURATION, delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" });
                            entryAnimations.add(animation);
                            const control = element.closest("a, button, summary") ?? element;
                            const show = () => animation.cancel();
                            control.addEventListener("focusin", show, { once: true });
                            const release = () => control.removeEventListener("focusin", show);
                            void animation.finished.then(show, () => {}).then(release);
                        }
                    }
                    // Release editorial masks before fading the cover, including early hydration.
                    flushText(entryAnimations);
                    const header = document.querySelector<HTMLElement>("[data-site-header]");
                    if (header) animations.push(header.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 100, easing: "ease-out", fill: "both" }));
                }
                const cover = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
                    duration: reduced ? 100 : COVER_DURATION, easing: "cubic-bezier(0.3, 0, 0.3, 1)", fill: "both",
                });
                animations.push(cover);
                // Input returns when the cover leaves; content finishes without extending the lock.
                void cover.finished.then(() => { keepEntryAnimations = true; finish(); }, finish);
                return;
            }
            // Reveal the entire viewport with one surface, including restored scroll positions.
            if (home && !reduced && curtain) animations.push(curtain.animate([
                { clipPath: "inset(0 0 0% 0)" },
                { clipPath: "inset(0 0 100% 0)" },
            ], { duration: 900, easing: "cubic-bezier(0.76, 0, 0.24, 1)", fill: "both" }));
            else animations.push(overlay.animate(reduced ? [{ opacity: 1 }, { opacity: 0 }] : [
                { transform: "translateY(0%)" },
                { transform: "translateY(-100%)" },
            ], {
                duration: reduced ? 100 : 600, easing: "cubic-bezier(0.3, 0, 0.3, 1)", fill: "both",
            }));
            const brand = overlay.querySelector<HTMLElement>("[data-reveal-brand]");
            const heroBrand = document.querySelector<HTMLElement>("[data-hero-brand]");
            const logo = heroBrand?.querySelector<SVGSVGElement>("[data-brand-mark]");
            const from = brand?.getBoundingClientRect();
            const to = logo?.getBoundingClientRect();
            const handoff = home && !reduced && brand && logo && from?.width && to?.width && to.top + to.height > 0 && to.top < window.innerHeight;
            if (handoff) {
                const x = to.left + to.width / 2 - from.left - from.width / 2;
                const y = to.top + to.height / 2 - from.top - from.height / 2;
                animations.push(brand.animate([
                    { transform: "translate(-50%, -50%) scale(1)" },
                    { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${to.width / from.width})` },
                ], { duration: 900, easing: "cubic-bezier(0.76, 0, 0.24, 1)", fill: "both" }));
                animations.push(logo.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 900, fill: "both" }));
            } else if (brand && !reduced) animations.push(brand.animate([
                { opacity: 1 }, { opacity: 0 },
            ], { duration: 450, easing: "ease-in", fill: "both" }));
            const header = document.querySelector<HTMLElement>("[data-site-header]");
            if (header && !reduced) animations.push(header.animate(home ? [
                { opacity: 0, filter: "blur(4px)" },
                { opacity: 1, filter: "blur(0px)" },
            ] : [
                { opacity: 0 },
                { opacity: 1 },
            ], { duration: 500, delay: home ? 300 : 100, easing: "ease-out", fill: "both" }));
            if (heroBrand && !reduced && to && to.top + to.height > 0 && to.top < window.innerHeight) {
                if (logo && !handoff) animations.push(logo.animate([
                    { opacity: 0, transform: "translateY(1rem)" },
                    { opacity: 1, transform: "translateY(0)" },
                ], { duration: 700, delay: 450, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "both" }));
                // Start text after the curtain has uncovered the hero, including on the first visit.
                heroBrand.querySelectorAll<HTMLElement>("[data-brand-text]").forEach((line, index) => {
                    if (line.hasAttribute("data-reveal-skip")) return;
                    const delay = 550 + index * 80;
                    enteredContent.add(line);
                    entryText.set(line, delay);
                    // Preserve the original hero lock duration independently of the glyphs.
                    animations.push(line.animate([], { duration: 700, delay }));
                });
                flushText(entryAnimations);
                keepEntryAnimations = true;
            }
            void Promise.all(animations.map(animation => animation.finished)).then(finish, finish);
        } catch {
            finish();
        }
    };

    const blockScroll = (event: Event) => { event.preventDefault(); };
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") finish();
        else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) event.preventDefault();
    };
    const releaseInput = () => {
        for (const event of ["wheel", "touchmove"]) window.removeEventListener(event, blockScroll);
        window.removeEventListener("keydown", onKeyDown);
    };

    try {
        locked = true;
        overlay.hidden = false;
        overlay.dataset.revealState = "waiting";
        overlay.dataset.revealManaged = "true";
        root.dataset.revealActive = "true";
        if (firstLoad) root.dataset.initialReveal = "waiting";
        releaseScroll = lockScroll();
        content.forEach(element => { element.inert = true; });
        deadline = setTimeout(finish, 6000);
        for (const event of ["wheel", "touchmove"]) window.addEventListener(event, blockScroll, { passive: false });
        window.addEventListener("keydown", onKeyDown);
        if (firstLoad && root.dataset.coffeeFallback !== "true") {
            // Count from navigation, including time spent waiting for hydration on a slow CPU.
            const remaining = MODEL_FALLBACK_AFTER_MS - performance.now();
            if (remaining <= 0) root.dataset.coffeeFallback = "true";
            else modelDeadline = setTimeout(() => {
                if (!disposed && !finished) root.dataset.coffeeFallback = "true";
            }, remaining);
        }
        // Only fonts and the first image/poster are essential; 3D and video playback can finish later.
        let ready: Promise<unknown> = Promise.resolve();
        if (firstLoad) {
            const main = document.querySelector("main");
            const video = main?.querySelector<HTMLVideoElement>("[data-hero-video]");
            const image = video?.poster ? new Image() : main?.querySelector<HTMLImageElement>("img");
            if (video?.poster && image) image.src = video.poster;
            ready = Promise.allSettled([document.fonts?.ready, image?.decode?.()]);
        }
        const mediaReady = Promise.race([ready, new Promise(resolve => { mediaDeadline = setTimeout(resolve, 1200); })]);
        // Keep the loading state readable even when fonts and poster are already cached.
        const loadingReady = firstLoad && home ? new Promise(resolve => { loadingDeadline = setTimeout(resolve, 450); }) : Promise.resolve();
        void Promise.all([mediaReady, loadingReady]).then(() => {
            clearTimeout(mediaDeadline);
            if (disposed || finished) return;
            frame = requestAnimationFrame(() => { frame = requestAnimationFrame(open); });
        }, finish);
    } catch {
        finish();
    }
    return {
        subscribe(callback: () => void) {
            attached = true;
            stopEarlyScroll?.();
            if (opened || finished) { callback(); return () => {}; }
            callbacks.add(callback);
            return () => { callbacks.delete(callback); };
        },
        cancel() {
            stopEarlyScroll?.();
            cancelEntries();
            finish();
            disposed = true;
        },
    };
}

export function installPageRevealRuntime() {
    if (window.__lavuonReveal) return;
    const overlay = document.querySelector<HTMLElement>("[data-page-reveal][data-reveal-initial='true']");
    const expired = !!overlay && getComputedStyle(overlay).visibility === "hidden";
    const initial = overlay && !overlay.hidden && !expired ? startReveal(overlay, true, overlay.dataset.revealHome === "true") : undefined;
    if (!initial) {
        if (overlay) overlay.hidden = true;
        document.documentElement.dataset.initialReveal = "done";
        if (expired) {
            document.documentElement.dataset.coffeeFallback = "true";
            // The CSS escape already exposed this copy; late hydration must not hide it again.
            const main = document.querySelector<HTMLElement>("main");
            if (main) for (const [, elements] of visibleEntryGroups(main)) {
                elements.forEach(element => enteredContent.add(element));
            }
        }
    }
    window.__lavuonReveal = {
        lockScroll,
        ownsEntry,
        textRuns,
        takeTextDelay,
        prepareContent,
        contentGroups,
        wrapBounds,
        scheduleImages,
        imageStarts,
        revealMode,
        attach(element, firstLoad, home, onReady) {
            if (firstLoad && element === overlay) {
                if (!initial) { onReady(); return () => {}; }
                const unsubscribe = initial.subscribe(onReady);
                return () => { unsubscribe(); if (!element.isConnected) initial.cancel(); };
            }
            const reveal = startReveal(element, firstLoad, home);
            const unsubscribe = reveal.subscribe(onReady);
            return () => { unsubscribe(); reveal.cancel(); };
        },
    };
    window.dispatchEvent(new Event("lavuon:reveal-runtime"));
}

if (typeof window !== "undefined") installPageRevealRuntime();
