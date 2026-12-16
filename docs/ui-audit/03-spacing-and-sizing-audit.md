# 03 · Khoảng cách, kích thước và căn chỉnh

Các kích thước tính bằng CSS px. Toạ độ y của ma trận tính theo tài liệu; số đo tương tác là theo viewport. Giá trị lẻ có thể xuất phát từ đơn vị fluid, font và transform.

| Khu vực | Đang hiển thị | Mục tiêu hoặc kết luận |
|---|---|---|
| Menu ngang 844 × 390 | Nút đóng có vùng 50 × 50, y=25 lúc mở. Sau khi cuộn tới Zalo, y=−434 và cạnh dưới −384. Zalo xuất hiện ở y=339.1. | Vùng đóng 44–50px giữ được trong viewport ở mọi mức cuộn. [UI-005](08-approval-backlog.md#ui-005) |
| Giỏ có hàng | Nút xóa 23.7 × 19.2. Nút tăng/giảm 40 × 42.8. | Nút xóa tối thiểu 24 × 24 và kiểm tra khoảng trống quanh mục tiêu; ưu tiên hit area 44px cho thao tác quan trọng khi đủ chỗ. [UI-008](08-approval-backlog.md#ui-008) |
| Footer và thân trang | 390px, lề nội dung chính x=16, footer x=20. Tại 1440px cả hai x=64.8 ở các trang đối chiếu. | Dùng chung x=16 khi cùng nội dung dạng container; đối chiếu x=20 nếu cần biến thể tập trung form. [UI-009](08-approval-backlog.md#ui-009) |
| Card bán lẻ tại 390px | Card danh mục Robusta 173 × 301.8. Kệ editorial có hai link cùng đích với vùng tiêu đề Robusta 113.6 × 49; giá nằm ngoài link. Hai tên dài kệ editorial dùng đến 75px chiều cao so với 50px của hai card ngắn. | Một vùng click nhận diện được, baseline giá nhất quán trên cùng hàng, tên dài có thể xuống dòng. Đồng bộ trật tự khối lượng, badge và tồn kho. [UI-007](08-approval-backlog.md#ui-007) |
| Trạng thái form | Input văn bản checkout 54.4px, textarea 112px; form tư vấn 52px cho nút gửi; FAQ trigger 55px ở 320px. | Các kích thước phù hợp vai trò. Giữ label hiển thị, kiểm tra font input 15.2px trên iOS thật trước khi gán nguyên nhân zoom. |
| Màu sản phẩm | Copy “Cao nguyên” 15px, weight 300 ở 390px. Accent thay theo sản phẩm. | Độ tương phản đoạn văn tối thiểu 4.5:1 với màu chữ và nền tính được tương ứng. [UI-002](08-approval-backlog.md#ui-002) |
| Xếp khối ở 404 | Hàng “404” và câu tiếng Anh ở y≈458 tại 390 × 844; phần chính nền trắng kéo hết màn đầu và thiếu CTA phục hồi tại chỗ. | Nội dung và CTA phục hồi đọc được ngay ở 320 × 720; căn theo frame storefront. [UI-004](08-approval-backlog.md#ui-004) |

Trang chủ có hero và những đoạn kể chuyện nhịp chậm. Có các vùng trắng trong ảnh full-page do reveal phụ thuộc viewport. Khi cuộn thực đến phần “Một tách quen, một ngày mới”, tiêu đề, đoạn văn và CTA xuất hiện. Ảnh trong viewport và số đo JS được ưu tiên khi nhận định về khoảng trống tại các vùng này. [Bằng chứng ở 390px](screenshots/evidence-home-intro-in-view-390.jpg)
