# 04 · Tính nhất quán theo thành phần

| Họ thành phần | Biến thể đã thấy | Chuẩn hoá phù hợp |
|---|---|---|
| Card sản phẩm | Danh mục có một link phủ toàn card, khối lượng là tag trên ảnh, badge trên ảnh. Kệ trang chủ/câu chuyện/chi tiết có link ảnh và tiêu đề riêng, khối lượng nối vào tiêu đề và giá ngoài link. Bảng bán sỉ dùng hàng tra cứu. | Lấy hit area của danh mục làm chuẩn cho card bán lẻ. Dùng cùng thông tin giá và trạng thái; giữ kiểu dàn trang và heading cấp 2/3 theo ngữ cảnh. [UI-007](08-approval-backlog.md#ui-007) |
| Mua và giỏ | Mua trong hero, thanh mua nổi và hộp thoại; giỏ rỗng, có hàng, chọn/bỏ chọn. Giá 0 xuất hiện khi hết hàng ở nút mua disabled. | Cùng quy tắc hiển thị trạng thái hết hàng ở hero và thanh nổi. Dùng chung định dạng tiền cho các thành phần thương mại nếu duyệt chỉnh data presentation. [UI-001](08-approval-backlog.md#ui-001) |
| Điều hướng | Menu có liên kết chính và nhóm Khám phá, footer chia Khám phá/Điều hướng. Hai vị trí trong cùng menu vào Sản phẩm và hai vị trí vào FAQ. | Giữ nhóm điều hướng và hierarchy; giảm lặp đích trong drawer và dùng nhãn tiếng Việt dễ dự đoán. [UI-010](08-approval-backlog.md#ui-010) |
| Dialog/drawer | Mua và giỏ dùng `dialog`; menu tự quản lý focus. Menu → giỏ làm mất điểm quay lại; mở giỏ trực tiếp trả đúng focus. | Giữ hành vi native của giỏ. Truyền một mục tiêu focus hợp lệ khi nguồn mở là menu đang đóng. [UI-003](08-approval-backlog.md#ui-003) |
| CTA và nút | Nút nền đậm để mua/gửi, nút nền sáng để khám phá, nút viền trên hero/hàng liên kết cho hành động phụ. Có các CTA diễn giải theo từng trang. | Tái sử dụng primitive `Button` hoặc `RevealLink` khi đúng semantics. Đối chiếu trường hợp cùng vai trò trước khi hợp nhất CSS. |
| Form, picker và accordion | FAQ dùng combobox chọn chủ đề; checkout dùng picker searchable có quan hệ tỉnh/phường; accordion bán lẻ dùng lại hành vi FAQ theo kiểu inset. | Dùng chung quy ước label/focus/rộng vùng chạm. Các biến thể picker có hành vi riêng phù hợp mục đích. |
| Loading/empty/error | Page reveal, skeleton ảnh, giỏ rỗng có CTA sản phẩm, lỗi cấu hình checkout có thử lại, 404 fallback mặc định. | Giữ mẫu giỏ rỗng. Tạo trạng thái 404 cùng ngôn ngữ và khả năng phục hồi với storefront. [UI-004](08-approval-backlog.md#ui-004) |

Các file liên quan và rủi ro thay đổi được ghi theo từng mục trong [backlog](08-approval-backlog.md).
