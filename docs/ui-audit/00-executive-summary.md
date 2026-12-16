# 00 · Kết quả kiểm tra UI

Tài liệu này giữ các kết quả của lượt audit ban đầu. [Kết quả sau duyệt](09-implementation-plan.md#kết-quả-sau-duyệt) ghi các hạng mục đã triển khai và xác minh.

Ngày 13/12/2026, kiểm tra từ storefront local `http://localhost:3000`. Đã mở 12 URL truy cập được và 1 URL lỗi, chụp 169 ảnh toàn trang qua 12 bề rộng cùng một kích thước ngang, thêm 26 ảnh reduced motion và bằng chứng tương tác. [Baseline](10-visual-baseline.md)

**13 mục chờ duyệt.** Có 4 lỗi P1 tái hiện được trong UI, 1 mục P1 về môi trường checkout local cần xác minh, 6 mục P2 và 2 mục P3. Chưa thấy lỗi P0 trên các UI và trạng thái đã chạy. [Backlog phê duyệt](08-approval-backlog.md)

| Ưu tiên | Phát hiện chính | Tác động |
|---|---|---|
| UI-001 | Robusta Large Pack hết hàng nhưng vẫn hiện “Mua ngay · 0 ₫”. | Thông tin giá và tồn kho mâu thuẫn ngay ở cụm mua. [Ảnh](screenshots/evidence-large-pack-sold-out-390.jpg) |
| UI-002 | Đoạn “Cao nguyên” trên Robusta và Arabica đạt 3.90:1 và 3.15:1, dưới mục tiêu 4.5:1 cho đoạn chữ 15px. | Nội dung khó đọc trên các accent đặc trưng. [Ảnh Arabica](screenshots/evidence-story-contrast-arabica-390.jpg) |
| UI-003 | Đóng giỏ mở từ menu đưa keyboard focus về BODY. | Khách dùng bàn phím mất vị trí điều hướng. [Số đo focus](measurements/spot-checks.json) |
| UI-013 | Cả bốn ảnh bao bì chính đều hiện “INZA CAUCA”. | Packshot không giúp xác nhận tên Là Vườn Coffee và từng dòng đang bán. [Bốn ảnh cạnh nhau](screenshots/evidence-packshots-comparison-390.jpg) |
| UI-012 | Checkout local có hàng hiển thị lỗi tải cấu hình, CTA COD disabled. GET gặp 308 rồi 500. | Chưa xác nhận trên preview có Worker; picker địa chỉ đã kiểm tra với fixture riêng. [Ảnh](screenshots/evidence-checkout-unavailable-390.jpg) |

Đề xuất giữ nền kem, chữ serif, ảnh cà phê và accent bao bì. Ưu tiên chuẩn hóa cặp chữ/nền, trạng thái mua, vùng thao tác card bán lẻ và cách focus chuyển giữa hai overlay. [Design system](02-design-system-audit.md) · [Các đợt sửa đề xuất](09-implementation-plan.md)

## Phần đã kiểm tra mà không thấy lỗi đáng kể trong mẫu

- Không ghi nhận document overflow ngang hoặc ảnh visible lỗi tải trong 169 snapshot. Hai lưới bán lẻ chuyển cột tại 896px khi kiểm tra sát mốc.
- Gallery đổi ảnh và cập nhật `aria-pressed`; giỏ trống hiển thị đường quay lại sản phẩm; chọn/bỏ chọn hàng cập nhật trạng thái đi checkout.
- FAQ mở câu trả lời và điều hướng tới đúng phần bằng bàn phím trên mobile. Menu riêng lẻ trả focus đúng khi dùng Escape. Video hero không phát khi reduced motion bật.
- Form có label hiển thị; picker địa chỉ có thể tìm không dấu và xử lý không kết quả trong kịch bản fixture.

Chưa xác nhận kết quả trên production, browser khác, thiết bị thật và trạng thái hoàn tất thanh toán/gửi lead. Phạm vi này dừng trước triển khai, thay đổi ứng dụng, cập nhật WordPress/WooCommerce và gửi dữ liệu nghiệp vụ. Các mục có thể duyệt theo ID, theo đợt, hoặc theo nhóm lỗi khách quan.
