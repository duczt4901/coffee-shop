import { useCallback, useEffect, useState } from "react";

// Keep one-shot actions mounted through the check-to-icon transition.
export function useButtonFeedback(initialSuccess = false) {
    const [phase, setPhase] = useState<"idle" | "complete" | "returning">(initialSuccess ? "complete" : "idle");
    const confirm = useCallback(() => setPhase("complete"), []);
    const reset = useCallback(() => setPhase("idle"), []);

    useEffect(() => {
        if (phase === "idle") return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const timer = phase === "complete"
            ? window.setTimeout(() => setPhase("returning"), (reduced ? 0 : 900) + 3000)
            : window.setTimeout(reset, reduced ? 220 : 400);
        return () => window.clearTimeout(timer);
    }, [phase, reset]);

    return { complete: phase === "complete", visible: phase !== "idle", confirm, reset };
}
