export const steps = {
    form: "Kiểm tra thông tin và giỏ hàng",
    browser: "Xác minh trình duyệt",
    request: "Gửi và xác thực yêu cầu",
    receipt: "Kiểm tra mã tiếp nhận",
};

export type Step = keyof typeof steps;
type State = "running" | "done" | "failed";
export type ReportStep = (step: Step, state: State, duration?: number) => void;
export type Timeline = Partial<Record<Step, { start: number; state: State; duration?: number }>>;

export function mark(timeline: Timeline, step: Step, state: State, now: number, duration?: number): Timeline {
    const start = timeline[step]?.start ?? now;
    return { ...timeline, [step]: { state, start, duration: state === "running" ? undefined : duration ?? now - start } };
}
