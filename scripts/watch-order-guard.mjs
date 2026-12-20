// Run manually from the project root. No credentials, redirects or order writes.
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export async function checkGuard(send = fetch) {
    const reference = randomUUID();
    const response = await send("https://lavuon.cu.ma/wp-json/wc/v3/lavuon-requests/" + reference, {
        method: "GET", redirect: "error", headers: { Accept: "application/json", "Cache-Control": "no-cache" },
        signal: AbortSignal.timeout(7000),
    });
    if (response.status === 429) return "limited";
    if (![200, 401, 403, 404].includes(response.status)) return "waiting";
    const data = await response.json();
    if (response.status === 404 && data?.code === "rest_no_route") return "online";
    if ([401, 403].includes(response.status) && data?.code === "rest_forbidden") return "protected";
    if (response.status === 200 && data?.reference === reference) return "exposed";
    return "waiting";
}

async function watch() {
    const file = fileURLToPath(new URL("../wordpress/lavuon-order-guard.php", import.meta.url));
    console.log("File cần upload:", file);
    console.log("Đang chờ WordPress, tối đa 60 phút. Ctrl+C để dừng.");
    const end = Date.now() + 3600000;
    let last;
    while (Date.now() < end) {
        const state = await checkGuard().catch(() => "waiting");
        if (state !== last) {
            console.log(new Date().toLocaleTimeString(), {
                waiting: "Chưa xác định được trạng thái WordPress.",
                online: "\x07ONLINE — WordPress phản hồi, chưa thấy API mới. Có thể kiểm tra và upload qua DirectAdmin.",
                protected: "\x07PROTECTED — API từ chối truy cập ẩn danh. Kiểm tra phiên bản plugin và quyền Woo riêng.",
                exposed: "\x07DỪNG — API trả thông tin khi chưa xác thực. Không deploy Worker.",
                limited: "HTTP 429 — Dừng kiểm tra để tránh tăng tải cho host.",
            }[state]);
        }
        if (state === "protected") return;
        if (state === "limited" || state === "exposed") {
            process.exitCode = 1;
            return;
        }
        last = state;
        await sleep(60000);
    }
    console.log("Hết thời gian chờ. Chưa xác minh được API mới.");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await watch();
