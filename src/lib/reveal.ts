// Shared by image and text reveals.
export const REVEAL = {
    duration: 1600,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    enter: 0.9,
    exit: 0.1,
    wordStagger: 40,
    lineStagger: 80,
    elementStagger: 150,
} as const;

export function isRevealVisible(bounds: { top: number; height: number }, viewport: number, atPageEnd = false) {
    if (bounds.height <= 0) return false;
    const bottom = bounds.top + bounds.height;
    return (bounds.top < viewport * REVEAL.enter && bottom > viewport * REVEAL.exit) || (atPageEnd && bounds.top < viewport && bottom > 0);
}
