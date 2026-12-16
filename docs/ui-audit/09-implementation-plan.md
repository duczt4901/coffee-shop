# 09 · Đợt triển khai đề xuất

Thứ tự ban đầu dựa trên ảnh hưởng khách hàng và phụ thuộc giữa các hạng mục. Có thể duyệt theo ID hoặc theo đợt. Trạng thái hiện hành theo từng mục nằm trong [backlog](08-approval-backlog.md).

| Đợt | ID | Thay đổi dự kiến và nơi chỉnh | Rủi ro và tiêu chí chấp nhận |
|---|---|---|---|
| A · Hiển thị mua và khả năng đọc | UI-001, UI-002 | Chỉnh trạng thái mua dùng chung trong `ProductPurchase.tsx` và màu foreground section Cao nguyên ở route chi tiết. Đối chiếu 4 SKU snapshot. | Giữ đúng biến thể và ảnh thương hiệu; hết hàng không mời mua 0 ₫; body trên 4 nền đạt 4.5:1. |
| B · Menu và giỏ | UI-003, UI-005, UI-008 | Phối hợp `SiteHeader`, `SiteMenu`, cart opener/drawer, CSS vùng cuộn và hàng giỏ. | Regression ưu tiên keyboard, reduced motion, chạm và backdrop. Kiểm tra focus khi mở từ hai đường, nút đóng mọi mức cuộn và vùng Xóa. |
| C · Các card và container | UI-007, UI-009, UI-010 | Chuẩn hóa hành vi card bán lẻ ở danh mục/kệ, gutter footer với frame, và nhãn/đích menu nếu được duyệt. | Hạn chế ảnh hưởng B2B, heading level, badge và link CMS. Kiểm tra card ở 320/390/895/896/1440px, edge x=16 của footer nếu chọn căn. |
| D · Trạng thái hệ thống và motion | UI-004, UI-006 | Xây 404 cùng ngôn ngữ và visual hiện tại; thêm khả năng dừng/phát cho video hero ở `HeroVideo.tsx`. | 404 giữ status qua static export và Worker. Poster/reduced motion được giữ; điều khiển không tải mới asset, bấm và Tab được. |
| E · Nguồn ảnh, nội dung và môi trường | UI-013, UI-011, UI-012 | Đối chiếu packshot theo SKU WooCommerce, chủ đích nội dung quy trình với WordPress/ACF và checkout trên preview có Worker. | Ưu tiên xác nhận ảnh, nội dung và phạm vi trước khi sửa. Ghi nguồn, key, vị trí hiển thị và thay đổi WordPress khi được duyệt. Dùng checkout thử và dừng trước gửi đơn. |
| F · Kiểm tra lại sau sửa | Các ID đã duyệt | Chạy lại matrix, tương tác focus và so ảnh ở độ rộng bị ảnh hưởng. | Kiểm tra static export và preview Cloudflare; kiểm tra lại nội dung nguồn và ảnh; đo performance bản build tĩnh thay vì suy từ dev. |

UI-003 và UI-005 chạm vòng đời cùng overlay. Nên kiểm tra cùng đợt dù có thể duyệt độc lập. UI-007 đọc trạng thái tồn kho, vì vậy cần dùng cùng quy tắc hiển thị với UI-001.

Giữ Next.js static export, route đang dùng, dữ liệu WordPress/WooCommerce, SEO, validate, Worker và Turnstile. Ưu tiên thay đổi CSS hoặc component hiện có. Khi bằng chứng đòi hỏi thay đổi dữ liệu hiển thị, cập nhật hướng dẫn WordPress ở bước triển khai, không suy từ ảnh để sửa dữ liệu nguồn.

## Kết quả sau duyệt

| ID | Kết quả trên bản static export qua Worker local |
|---|---|
| UI-001 | Hết hàng hiện cùng trạng thái tại khối mua và thanh mua cố định. Khi chọn Robusta 500 g còn hàng, nút vẫn hiện 219.000 ₫ và mở được hộp thoại mua. [Ảnh sau sửa](screenshots/post-approval-sold-out-390.jpg) |
| UI-004 | URL sai trả HTTP 404. CTA Trang chủ bằng tiếng Việt có cạnh dưới tại y≈364px ở viewport 320 × 844, và Enter đưa về trang chủ. [Ảnh](screenshots/post-approval-404-320.jpg) |
| UI-007 | Danh mục và kệ trên Trang chủ, Câu chuyện, chi tiết dùng cùng card. Card có một liên kết phủ cả ảnh, tên và giá, giữ `h2` ở danh mục, `h3` ở kệ. Giá cùng hàng thẳng nhau qua 320, 390, 896 và 1440px; bấm giá dẫn tới sản phẩm. [Ảnh](screenshots/post-approval-product-cards-320.jpg) |
| UI-008 | Nút Xóa có vùng 44 × 44px với cảm ứng ở 320px. Nút xóa đúng món trong giỏ của phiên thử và trả về trạng thái trống. [Ảnh](screenshots/post-approval-cart-remove-320.jpg) |
| UI-009 | Lề footer và nội dung Liên hệ cùng x=16px tại 320 và 390px. |
| UI-010 | Drawer có một đường dẫn Sản phẩm và một đường dẫn “Câu hỏi thường gặp”. Test xác nhận link danh mục dự phòng hoạt động khi cấu hình menu chính bỏ Sản phẩm. [Ảnh](screenshots/post-approval-menu-390.jpg) |
| UI-012 | GET trên domain công khai trả 200. Next local trả 500 khi Worker chưa chạy và 200 khi Worker local có cấu hình thử. Trên Worker local, trình duyệt giả lập lần GET đầu trả 503; “Thử lại” nhận 200 từ Worker, hiện phí thử 30.000 ₫ và mở khoá COD. Dừng trước gửi đơn. [Ảnh](screenshots/post-approval-checkout-recovered-320.jpg) |

Chi tiết môi trường và số đo trong [post-approval.json](measurements/post-approval.json). Worker local dùng WooCommerce fixture chỉ đọc và compatibility date 2026-08-06 của runtime local hiện có. Cấu hình repo và địa chỉ triển khai không đổi. Khi cần thử checkout trong phiên dev khác, chạy `pnpm dev:api` cùng cấu hình WooCommerce thử trong `.dev.vars`. Xác minh production giới hạn ở GET cấu hình giao hàng.
