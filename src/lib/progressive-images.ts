const backgroundLimit = 2;

/** Keep native lazy loading for the first paint and for people who scroll ahead. */
export function setupProgressiveImages(root: HTMLElement) {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    let frame = 0;
    const advance = () => {
        frame = 0;
        if (document.hidden || document.querySelector("[data-page-reveal]:not([hidden])")) return;

        const visible: HTMLImageElement[] = [];
        const pending: { image: HTMLImageElement; top: number }[] = [];
        let slots = backgroundLimit;
        for (const image of root.querySelectorAll("img")) {
            if (image.complete) continue;
            const { top, bottom, left, right, width, height } = image.getBoundingClientRect();
            if (!width || !height) continue;
            if (bottom > 0 && top < window.innerHeight && right > 0 && left < window.innerWidth) {
                visible.push(image);
            } else if (image.loading === "lazy") {
                pending.push({ image, top });
            } else {
                // Include images already started by the scroll reveal or a previous batch.
                slots--;
            }
        }

        if (visible.length) {
            for (const image of visible) {
                if (image.fetchPriority === "low") image.fetchPriority = "auto";
                if (image.loading === "lazy") image.loading = "eager";
            }
            return;
        }
        if (slots <= 0) return;

        // Recheck layout between requests. After a jump, finish below the reader first.
        pending.sort((a, b) => Number(a.top < 0) - Number(b.top < 0) || a.top - b.top);
        for (const { image } of pending.slice(0, slots)) {
            image.fetchPriority = "low";
            image.loading = "eager";
        }
    };
    const schedule = () => {
        if (!frame && !document.hidden) frame = requestAnimationFrame(advance);
    };
    const settle = (event: Event) => {
        if (event.target instanceof HTMLImageElement) schedule();
    };

    window.addEventListener("lavuon:reveal-done", schedule);
    document.addEventListener("visibilitychange", schedule);
    root.addEventListener("load", settle, true);
    root.addEventListener("error", settle, true);
    schedule(); // Hydration can finish after the initial reveal.
    return () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("lavuon:reveal-done", schedule);
        document.removeEventListener("visibilitychange", schedule);
        root.removeEventListener("load", settle, true);
        root.removeEventListener("error", settle, true);
    };
}
