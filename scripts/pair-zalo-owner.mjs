// Run only on the owner's computer with a new, private bot. No token files or logs.
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { stdin, stdout } from "node:process";

async function pair() {
    if (!stdin.isTTY || !stdout.isTTY) throw new Error("Hãy chạy lệnh trực tiếp trong Terminal.");
    let hidden = true;
    const output = new Writable({
        write(chunk, _encoding, done) {
            if (!hidden) stdout.write(chunk);
            done();
        },
    });
    const rl = createInterface({ input: stdin, output, terminal: true, historySize: 0 });
    rl.on("SIGINT", () => process.exit(1));
    try {
        stdout.write("Dán Bot Token vào đây (ẩn ký tự), nhấn Enter: ");
        const token = (await rl.question("")).trim();
        hidden = false;
        stdout.write("\n");
        if (!/^[a-zA-Z0-9._:-]+$/.test(token)) throw new Error("Kiểm tra lại định dạng Bot Token.");

        const call = async (method, body = {}) => {
            let res;
            try {
                res = await fetch(`https://bot-api.zaloplatforms.com/bot${token}/${method}`, {
                    method: "POST", redirect: "error", signal: AbortSignal.timeout(35000),
                    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
                });
                const data = await res.json();
                if (res.ok && data.ok === true) return data.result;
                if (method === "getUpdates" && (res.status === 408 || data.error_code === 408)) return;
            } catch { /* Do not surface errors containing the token-bearing URL. */ }
            throw new Error(`Zalo chưa xác nhận ${method}. Kiểm tra kết nối, Token và webhook. Không tự gửi lại tin.`);
        };

        const bot = await call("getMe");
        if (!bot?.id) throw new Error("Không xác định được Bot.");
        console.log("Bot:", bot.account_name || bot.id);
        const code = "LV-" + randomBytes(6).toString("hex").toUpperCase();
        console.log("Trong 3 phút tới, dùng Zalo của bạn nhắn riêng cho Bot đúng mã này:", code);
        console.log("Chỉ dùng Bot mới chưa cài webhook. Không chuyển mã cho người khác.");
        const deadline = Date.now() + 180000;
        while (Date.now() < deadline) {
            const event = await call("getUpdates", { timeout: "25" });
            const message = event?.message;
            if (event?.event_name !== "message.text.received" || message?.from?.is_bot !== false ||
                message.chat?.chat_type !== "PRIVATE" || typeof message.chat.id !== "string" ||
                !message.chat.id || typeof message.text !== "string" || message.text.trim() !== code) continue;
            const id = message.chat.id;
            const confirm = await rl.question("Đã nhận đúng mã. Gửi một tin thử vào chat này? (gõ CO để gửi, Enter để bỏ qua) ");
            if (confirm.trim().toUpperCase() === "CO") {
                const sent = await call("sendMessage", { chat_id: id, text: "☕ Là Vườn Coffee · Thử kết nối báo đơn. Không có đơn hàng thật." });
                if (!sent?.message_id) throw new Error("Chưa xác nhận được kết quả gửi. Kiểm tra Zalo trước khi thử lại.");
                console.log("Zalo đã nhận yêu cầu. Kiểm tra tin trên đúng điện thoại của bạn.");
            }
            console.log("Chỉ sao chép giá trị này vào Cloudflare Worker Secrets, không gửi vào chat:");
            console.log("ZALO_CHAT_ID =", id);
            console.log("Lưu Bot Token ban đầu vào ZALO_BOT_TOKEN. Lệnh này không sửa Cloudflare.");
            return;
        }
        throw new Error("Mã đã hết hạn. Chạy lại lệnh và gửi mã mới.");
    } finally {
        rl.close();
    }
}

pair().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
