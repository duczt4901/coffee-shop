# Hội đồng thiết kế Là Vườn Coffee

Bắt đầu với [phê bình trực diện](DESIGN-ROAST.md), [báo cáo hợp nhất](AUDIT-REPORT.md) và [fix plan chờ phê duyệt](FIX-PLAN.md). Xem [đề xuất design system](DESIGN-PROPOSAL.md) và [trạng thái cài đặt](REVIEW-STATUS.md).

Kết quả sau khi ba gói được phê duyệt nằm trong [báo cáo tái kiểm và ảnh trước/sau](review-cycle/REPORT.md).

## Quy trình tái sử dụng

1. Mở Codex ở thư mục gốc dự án. Chọn **Design Director** theo tên `design_director` trong [cấu hình agent dự án](../.codex/agents).
2. Ghi ngày, commit, nguồn dữ liệu và các thay đổi có sẵn. Khởi động/reuse môi trường local. Tạo ma trận ảnh và trạng thái trước khi sửa.
3. Mở context mới cho từng critic. Chỉ cấp ảnh, brief và route cho Visual Design Critic trong lượt đầu. Các agent khác nhận đúng thứ họ cần để tái hiện và truy vết. Giữ mỗi báo cáo kín cho đến khi lượt đầu hoàn tất.
4. Design Director hợp nhất cùng nguyên nhân gốc, ghi bất đồng và ra verdict. Frontend Implementation Specialist chờ duyệt mã cụ thể từ người dùng.
5. Sau phê duyệt, kiểm before/after theo đúng viewport/state. Critic kiểm độc lập, Design Director xét lại. Tối đa ba vòng triển khai/kiểm trong chu kỳ đầu.

Hồ sơ native gồm `design_director`, `visual_design_critic`, `design_system_auditor`, `ux_interaction_critic`, `responsive_accessibility_auditor` và `frontend_implementation_specialist`. Bốn critic hoạt động chỉ đọc theo hồ sơ. Ở runtime có giới hạn 4 context tính cả người điều phối, chạy ba reviewer rồi người thứ tư khi có slot. Xem [cách Codex nạp custom agent](https://learn.chatgpt.com/docs/agent-configuration/subagents).

Báo cáo phải có mã, critic, Critical/Major/Moderate/Minor, độ tin cậy, route, viewport, ảnh/bước tái hiện, thành phần, vấn đề, tác động, đề xuất có thể kiểm tra, trị CSS/token khi đo được, công sức và nguyên tắc/tiêu chí. Phán đoán thị giác cần ghi là chủ quan. Hành vi đã quan sát và suy luận heuristic cần phân biệt. Kiểm tự động chỉ là một phần của xác minh accessibility.

## Chụp lại baseline

`tools/capture.mjs` đọc sitemap local và các route bổ sung, ghi ảnh đầu viewport, ảnh toàn trang 390/1440, inventory computed CSS và kết quả axe. `tools/states.mjs` ghi các flow mẫu. Cả hai chỉ truy cập loopback, chặn route API và đích ngoài origin. Dùng checkout dữ liệu giả, browser context mới. Ảnh a11y với tiền tố `a11y-` do lượt kiểm bàn phím độc lập chụp bổ sung.

Tái chạy bằng Node từ repo root, với các biến `AUDIT_PLAYWRIGHT` trỏ đến module Playwright đã cài, `AUDIT_CHROME` trỏ đến Chrome hoặc bỏ nếu có Chromium Playwright, `AUDIT_AXE` trỏ tới `axe.min.js` nếu dùng axe, `AUDIT_ORIGIN` mặc định là `http://127.0.0.1:3100`. Lệnh dùng cho baseline đợt đầu khởi động trực tiếp Next trên snapshot local để tránh re-sync nội dung và ghi các file sinh sẵn.

```powershell
node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3100
# Terminal khác, sau khi đã đặt các biến audit nếu cần
node design-review/tools/capture.mjs
node design-review/tools/states.mjs
```

Đợt đầu lưu trong [baseline](baseline/). Khi chụp để so sánh sau sửa, đặt `AUDIT_OUTPUT` sang thư mục mới trước khi chạy `capture.mjs`, `approved-flows.mjs`, `approved-checkout.mjs` và `hero-contrast.mjs`. Hai script kiểm checkout và tương phản yêu cầu `AUDIT_OUTPUT`. `hero-contrast.mjs` cũng nhận `AUDIT_SHARP` nếu Sharp nằm ngoài module resolution của repo. Dùng `AUDIT_RETRY=1` với `capture.mjs` hoặc `approved-flows.mjs` để chụp lại các mục lỗi từ lần chạy trước trong cùng thư mục.
