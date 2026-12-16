# Fix plan chờ phê duyệt

Tất cả hạng mục ở trạng thái đề xuất. S = đến nửa ngày, M ≈ 1–2 ngày, L = phụ thuộc xác minh/hình ảnh hoặc tích hợp cần ước lượng lại. Các ước lượng là công triển khai và kiểm tại chỗ, chưa tính thời gian chờ CMS/chủ sản phẩm.

| Gói | Hạng mục | Triển khai đề xuất | Kiểm trước khi bàn giao |
|---|---|---|---|
| 1 · Chặn duyệt | UX-01 · M | Đưa draft shipping, tên, điện thoại, địa chỉ, ghi chú ra ngoài biên remount đổi giỏ. Thống nhất vị trí trả focus. Reset theo vòng đời checkout hợp lý. | Tại 390 và 1440, thêm/chỉnh 1→2, giảm 2→1, bỏ chọn, chuyển trở lại. Dữ liệu điền vẫn còn khi chỉnh giỏ và các dòng, tổng tiền đúng. API phí và COD giữ contract. Kiểm với API fixture ở vòng sau. |
| 1 · Chặn duyệt | VD-01 · M–L | Đối chiếu ảnh thật, tên và nguồn gốc theo WooCommerce. Thay ảnh tại nguồn sau khi xác nhận quyền chỉnh dữ liệu/nơi triển khai. | 4/4 SKU có ảnh đúng trong lưới, gallery, cart và preview chỗ dùng chung. Alt đúng với mặt bao bì, dữ liệu khối lượng và xuất xứ khớp. |
| 1 · Chặn duyệt | RA-01/02/04 · S–M mỗi mục | Sửa dialog Quyền lợi, focus nhóm FAQ, video autoplay. | Bàn phím vào modal, focus được nhìn thấy, Escape và focus return đúng. FAQ desktop/mobile có deep link đúng. Video có cơ chế dừng, kiểm pause khi cuộn ra/vào và reduced motion. |
| 1 · Chặn duyệt | RA-03, DS-01/VD-04 · S–M | Token chữ theo nền accent cho PDP và scrim/crop cục bộ hero. | Chữ thường ≥4,5:1 và chữ lớn ≥3:1 ở hero/PDP bị ảnh hưởng. Ghi lại màu và ảnh kiểm trước/sau, đo cả nút viền và caption. |
| 2 · Sửa nhanh | DS-02/03, RA-05/06 · S–M | Dùng viền semantic đã có, sửa sticky inset, focus fallback cho giỏ mở từ Menu, thử native scrollbar trên mobile. | Kiểm gallery ở 1023/1024/1440 sau cuộn, nền kem/surface, focus dọc vòng Giỏ hàng, geometry scrollbar và accordion. |
| 2 · Đường mua | VD-03/05, UX-04 · S–M | Thử một lối mua lẻ trong hero, đưa giá Grand Pack cạnh khối lượng, dùng vị trí CTA cho sticky bar. | So ảnh đầu trang 360/390/1440, kiểm zoom 200%, header, footer và safe area. Hiện một CTA theo vai trò ở mọi đoạn cuộn thích hợp. |
| 2 · Hỗ trợ | UX-03/05 · S–M | Chốt tên catalogue và đích nhận báo giá. Đồng bộ CTA/hướng dẫn nháp Zalo theo cấu hình. | Nhãn dẫn đến đúng nội dung. Đường liên hệ có focus khả dụng, step soạn và step gửi phân biệt rõ. |
| 3 · Bố cục và legibility | VD-02, DS-04/05/06, UX-06 · S–M mỗi mục | Thu gọn chuyển cảnh ở reduce, dùng font đúng role, chỉnh metadata thẻ, khoảng trống giỏ rỗng và thông tin dòng Robusta. | Cuộn thực tế ở hai chế độ motion, chữ không bị che. Kiểm thẻ và giỏ trống ở 390/1440. Đối chiếu cách hiển thị các cỡ từ WooCommerce. |

## Nguồn nội dung

| Hạng mục | Nguồn và key | Vị trí và nội dung dự kiến |
|---|---|---|
| VD-01, UX-06 | WooCommerce → Sản phẩm → `images[].src`, `images[].alt`, `name`, thuộc tính `Xuất xứ`/`Khối lượng`, `variations`, `is_in_stock`, `is_purchasable` | Lưới trang chủ, danh mục, gallery, thẻ ở PDP và giỏ. Ảnh chính riêng theo SKU, xử lý metadata khối lượng theo mô hình biến thể được xác nhận. Đối chiếu cảnh túi trang chủ với nguồn asset hiện tại. [WooCommerce](../docs/wordpress-catalog.md) |
| VD-03 | Page 28 Về chúng tôi → `about_cta_2` hiện dùng ở nội dung mở đầu trang chủ. Cài đặt Là Vườn → `site_nav_products` là nhãn điều hướng danh mục. | Thử đưa hành động đến `/san-pham/` trong hero trang chủ. Chốt reuse hoặc vị trí mới theo hướng dẫn WordPress trước khi thay. |
| VD-05 | WooCommerce Store API → `prices.price` và giá từng variation | Dùng giá hiện hành ở PDP cạnh khối lượng. Giữ đồng bộ giá checkout với biến thể. |
| UX-03 | Page 296 Bán sỉ → `wholesale_catalogue_cta`, `wholesale_catalogue_title`, `wholesale_catalogue_quote`, `wholesale_contact_cta` | Hero, tiêu đề catalogue và vùng báo giá cuối trang. Copy cụ thể phụ thuộc bán theo báo giá riêng hay có bậc giá công khai. |
| UX-05 | Cài đặt Là Vườn / Page 293 cũ → `site_contact_submit`, `site_contact_draft_hint`, `site_contact_zalo` | Form dùng chung ở `/lien-he/` và footer. Nếu cần tách nhãn theo chế độ, kiểm cấu hình hiện tại và mapping field trước khi đề xuất schema. |
| RA-04 | Page 24 Trang chủ → `home_video_hero` / `home_image_coffee_cherry_sorting_hero_poster`. Nhãn play/pause thuộc UI. | Video hero và điều khiển mới nếu được duyệt. Banner chữ cần giữ khả năng nhìn và focus. |

Khi duyệt nội dung, cập nhật [hướng dẫn WordPress](../docs/wordpress-pages.md) với vị trí, key, đích và thay đổi đã chốt. Nếu được duyệt thay schema, cập nhật manifest, xuất ACF JSON và thử với dữ liệu cũ. Chỉnh WordPress đang chạy cần nằm trong phạm vi phê duyệt đó.

## Vòng triển khai sau phê duyệt

Frontend Implementation Specialist chỉ nhận các mã được duyệt. Trước khi sửa, khóa baseline của cùng working tree và ghi nguồn dữ liệu. Sau mỗi vòng, chụp cùng viewport/state, thử các luồng liên quan và gửi ảnh mới, ảnh cũ, số đo cho bốn critic. Design Director ra verdict và ghi phần còn tồn tại. Dừng sau tối đa ba vòng triển khai/kiểm.
