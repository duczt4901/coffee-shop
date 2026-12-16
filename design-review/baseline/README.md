# Baseline render 14/12/2026

Chrome headless 158.0.8127.109, DPR 1, locale vi-VN, Chromium viewport emulation. Tất cả route matrix được chụp với `prefers-reduced-motion: reduce` trên bản Next.js dev local và dùng dữ liệu đã sinh trong working tree. Chỉ báo Next.js xuất hiện trên ảnh dev. Các file `state-home-motion-*` dùng `no-preference`. Ảnh `a11y-*` là ảnh trạng thái tương tác của auditor, ngoài ma trận.

| Đường dẫn | File tên gốc | HTTP |
|---|---|---|
| `/` | `home` | 200 |
| `/faq/` | `faq` | 200 |
| `/ve-chung-toi/` | `ve-chung-toi` | 200 |
| `/cau-chuyen/` | `cau-chuyen` | 200 |
| `/lien-he/` | `lien-he` | 200 |
| `/san-pham/` | `san-pham` | 200 |
| `/cung-cap/` | `cung-cap` | 200 |
| `/san-pham/trung-toan-coffee-robusta/` | `san-pham--trung-toan-coffee-robusta` | 200 |
| `/san-pham/trung-toan-coffee-arabica/` | `san-pham--trung-toan-coffee-arabica` | 200 |
| `/san-pham/trung-toan-coffee-robusta-500g/` | `san-pham--trung-toan-coffee-robusta-500g` | 200 |
| `/san-pham/trung-toan-coffee-robusta-1000g/` | `san-pham--trung-toan-coffee-robusta-1000g` | 200 |
| `/thanh-toan/` | `thanh-toan` | 200 |
| `/bai-viet/` | `bai-viet` | 404 do blog chưa bật |
| `/design-review-404/` | `design-review-404` | 404 chủ động |

Chọn ảnh theo `<tên>-<width>.jpg` với width 1920, 1440, 1280, 1024, 768, 390 hoặc 360. Route HTTP 200 có thêm `-full.jpg` ở 1440 và 390. Tổng 98 ảnh đầu viewport và 24 ảnh toàn trang.

- [matrix.json](matrix.json) bao gồm status, nguồn ảnh, heading, control, typography, color, layout và các thông tin hình học.
- [axe.json](axe.json) gồm 13 lượt chạy ở width 390. Các mục `incomplete` cần kiểm thủ công.
- [states.json](states.json) gồm hai lượt checkout điều chỉnh giỏ, FAQ bằng bàn phím, hộp Quyền lợi và video tự phát. Dữ liệu nhập trong ảnh checkout là chuỗi giả.
- Ảnh theo từng phát hiện được liên kết trong [báo cáo hợp nhất](../AUDIT-REPORT.md).
