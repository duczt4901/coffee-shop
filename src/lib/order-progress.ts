export const steps = {
    form: "Kiểm tra thông tin và giỏ hàng",
    browser: "Xác minh trình duyệt",
    request: "Gửi và xác thực yêu cầu",
    products: "Kiểm tra giá và tồn kho",
    shipping: "Kiểm tra COD và phí giao hàng",
    store: "Kiểm tra tiền tệ và thuế",
    create: "Tạo đơn trên WooCommerce",
    receipt: "Đối chiếu biên nhận",
};

export type Step = keyof typeof steps;
type State = "running" | "done" | "failed";
export type ReportStep = (step: Step, state: State, duration?: number) => void;
export type Timeline = Partial<Record<Step, { start: number; state: State; duration?: number }>>;

export function mark(timeline: Timeline, step: Step, state: State, now: number, duration?: number): Timeline {
    const previous = timeline[step];
    const start = previous?.start ?? now;
    // A final price or shipping rejection can arrive after the parallel read finished.
    const elapsed = duration ?? previous?.duration ?? now - start;
    return { ...timeline, [step]: { state, start, duration: state === "running" ? undefined : elapsed } };
}

// Parse complete newline-delimited frames only. A lost stream cannot confirm an order.
export async function readOrderResponse(response: Response, report: ReportStep) {
    if (!response.headers.get("Content-Type")?.startsWith("application/x-ndjson")) {
        return { status: response.status, result: await response.json() };
    }
    if (!response.ok || !response.body) throw new Error("order_stream_unavailable");
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let pending = "";
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) throw new Error("order_stream_incomplete");
            const lines = (pending + value).split("\n");
            pending = lines.pop()!;
            for (const line of lines) {
                const frame = JSON.parse(line);
                if (Number.isInteger(frame.status) && frame.result) return { status: frame.status as number, result: frame.result };
                // Only the browser can finish the receipt after validating the final response.
                if (!Object.hasOwn(steps, frame.step) || ["form", "browser"].includes(frame.step) ||
                    (frame.step === "receipt" && frame.state !== "running") ||
                    !["running", "done", "failed"].includes(frame.state) ||
                    (frame.duration !== undefined && (!Number.isFinite(frame.duration) || frame.duration < 0))) {
                    throw new Error("order_stream_invalid");
                }
                report(frame.step, frame.state, frame.duration);
            }
        }
    } finally {
        reader.releaseLock();
    }
}
