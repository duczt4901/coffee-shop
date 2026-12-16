# 01 · Danh mục giao diện đã kiểm tra

Ngày kiểm tra 13/12/2026. Bản chạy tại `http://localhost:3000`, Chrome/Chromium trên Windows. Khởi đầu bằng điều hướng thực tế và sitemap, sau đó đối chiếu cấu trúc `src/app`, `src/components`, `src/styles` và `src/providers` để tìm mẫu trang và trạng thái còn thiếu.

| Trang hoặc mẫu | URL | Thành phần và trạng thái đã xem |
|---|---|---|
| Trang chủ | `/` | Hero video, ba mục quyền lợi, giới thiệu, hành trình bốn ảnh, gallery quy trình, cảnh túi cà phê, kệ bốn sản phẩm, footer. |
| Về chúng tôi | `/ve-chung-toi/` | Hero ảnh, typography biên tập, ảnh toàn chiều rộng, ảnh theo lưới, phân đoạn nội dung và CTA. |
| Câu chuyện | `/cau-chuyen/` | Mở bài, ảnh vườn, năm chương, bố cục ảnh và văn bản, kệ sản phẩm. |
| Sản phẩm | `/san-pham/` | Lưới và bốn card, giá, khối lượng, badge, trạng thái hết hàng, section hình ảnh/CTA. |
| Chi tiết sản phẩm | `/san-pham/trung-toan-coffee-{robusta,arabica,robusta-500g,robusta-1000g}/` | Đủ bốn URL, biến thể có hàng, hết hàng và một cỡ. Gallery, thumbnail đang chọn, breadcrumb, lựa chọn khối lượng, thanh mua nổi, chính sách, thông tin và accordion, kệ sản phẩm, section Cao nguyên. |
| Điều hướng mua | Header, menu, chi tiết sản phẩm | Menu mở/đóng và focus, giỏ trống/có hàng, chọn/bỏ chọn toàn bộ, nút checkout disabled, toast sau thêm, hộp thoại mua và lựa chọn khối lượng. |
| Checkout | `/thanh-toan/` | Phiên trống ở cả ma trận, phiên có 1 gói Robusta 200 g ở 4 viewport tương tác, địa chỉ và COD, lỗi cấu hình giao hàng thật trên local, retry và picker địa chỉ qua fixture phản hồi cấp trình duyệt. |
| Hợp tác bán sỉ | `/cung-cap/` | Hero hai CTA, catalogue và bảng giá, ảnh, lợi ích, quy trình, thông tin dòng hạt, FAQ, khối liên hệ. |
| FAQ | `/faq/` | Menu chủ đề ngang/dọc theo breakpoint, chọn chủ đề bằng bàn phím ở mobile, cuộn tới đích, câu trả lời mở và đóng. |
| Liên hệ | `/lien-he/` | Số điện thoại, hàng liên kết Zalo, form tư vấn dùng chung và trạng thái bỏ trống. |
| Không tìm thấy | `/ui-audit-page-not-found/` | URL thăm dò duy nhất, HTTP 404, thông điệp và khả năng phục hồi. |
| Bài viết | `/bai-viet/` | Mẫu danh sách, chuyên mục và bài chi tiết thấy trong route optional catch-all. Route gốc trả HTTP 404 và không xuất hiện trong sitemap hay liên kết nội bộ của mẫu dữ liệu đang chạy. Chưa có bài hoặc chuyên mục render được để kiểm tra. |

## Thành phần dùng chung

- `SiteHeader`, `SiteMenu`, `SiteFooter`, `PageReveal`, `PageScrollbar`, route transition và `ImmersivePage`.
- `Button`, `RevealLink`, `LinkMarker`, `ContactForm`, `Dropdown`, accordion dựa trên details/summary, `Toast`, `SkeletonImage` và `SkeletonHtml`.
- `ProductGallery`, `ProductPurchase`, `PurchaseDialog`, `CartDrawer`, `CartItems`, `Quantity`, `OrderForm` và `ShippingAddressSelect`.
- Card bán lẻ trong danh sách và kệ editorial là hai cách triển khai. Bảng/các hàng catalogue B2B phục vụ mục đích tra cứu riêng.

Điều hướng phát hiện 12 URL đang hiển thị nội dung. Một URL 404 được thêm để thử trạng thái lỗi. Số đo, ảnh và giới hạn kiểm tra nằm trong [baseline](10-visual-baseline.md).
