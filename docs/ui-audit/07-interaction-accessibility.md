# 07 · Tương tác, chuyển động và accessibility

| Kiểm tra | Kết quả đã thấy |
|---|---|
| Tab qua header và CTA Trang chủ | Thứ tự Menu → logo → Giỏ hàng → ba quyền lợi → CTA khám phá. Header/CTA có outline focus, các quyền lợi có outline đậm vừa. |
| Menu mở bằng Enter, vòng Tab, Escape | Focus vào nút đóng; tab qua các link và quay lại đóng. Escape khi chỉ mở menu trả focus về Menu sau animation. Khi chuyển tiếp menu → giỏ, Escape làm focus về BODY. [UI-003](08-approval-backlog.md#ui-003) |
| Menu thấp | Có thể cuộn đến Zalo ở 844 × 390, nút X thoát viewport khi cuộn. [UI-005](08-approval-backlog.md#ui-005) |
| Giỏ hàng | Quan sát giỏ trống, thêm Robusta 200 g, giỏ có hàng, hover/focus có kiểu hiển thị trên control mẫu. Bỏ chọn tất cả làm nút checkout disabled, chọn lại dẫn đến checkout. Nút Xóa có vùng 23.7 × 19.2px. [UI-008](08-approval-backlog.md#ui-008) |
| Gallery và lựa chọn mua | Thử thumbnail ảnh thứ hai ở bốn viewport, `aria-pressed=true` sau chọn. Với Robusta 500 g, giá CTA đổi 219.000 ₫, cỡ được giữ khi mở hộp thoại, chọn 2 gói hiện 438.000 ₫ tại 1440px. Large Pack có mâu thuẫn label và trạng thái hết hàng. [UI-001](08-approval-backlog.md#ui-001) |
| FAQ | Enter mở câu đầu ở bốn viewport. Với 320px, ArrowDown và Enter chọn “Bảo quản”, heading đích xuất hiện dưới picker ở y=127.6px. |
| Địa chỉ checkout | Thử bằng dữ liệu danh mục hiện tại với riêng GET checkout-config được giả lập. Tìm không trùng hiện empty state, gõ không dấu “lam dong” thấy Tỉnh Lâm Đồng, chọn tỉnh mở được danh sách phường/xã, Escape về trigger phường. |
| Form tư vấn | Click gửi khi trống chỉ kích hoạt validation built-in. Hai input có label rõ. Browser automation dùng UI Chrome tiếng Anh nên validation native ghi “Please fill out this field.” Cần kiểm tra trình duyệt tiếng Việt thật trước khi xếp lỗi bản địa hóa form. |
| Màu và khả năng đọc | Chữ thường “Cao nguyên” 15px/300 trên hai nền đạt 3.90:1 và 3.15:1; hai màu còn lại từ 7.25:1. [UI-002](08-approval-backlog.md#ui-002) |
| Reduced motion và hero | Phần hero giữ poster, timestamp 0 khi giảm chuyển động. Chế độ mặc định tự phát và lặp, thiếu điều khiển dừng tại hero. [UI-006](08-approval-backlog.md#ui-006) |

Kiểm tra bằng cây accessibility Chrome DevTools/Playwright, thao tác bàn phím, quan sát và computed CSS. Bản dữ liệu bán sỉ không hiện tablist tại 1440px nên chưa thử chuyển tab bán sỉ với catalogue nhiều nhóm. Phạm vi này chưa gồm trình đọc màn hình thật, đo tương phản trên tất cả frame video/ảnh, forced-colors, zoom giao diện trình duyệt, touch/safe area trên thiết bị thật, form gửi thành công, Turnstile hoặc đơn hàng thật. Mọi request không phải GET/HEAD/OPTIONS bị chặn trong kịch bản tương tác.

Nguồn kịch bản và số đo [interactions.mjs](measurements/interactions.mjs) · [interactions.json](measurements/interactions.json) · [spot-checks.json](measurements/spot-checks.json).
