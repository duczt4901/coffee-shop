# Đề xuất design system Là Vườn Coffee

**Trạng thái** · Đề xuất, chờ phê duyệt. Nguồn suy ra từ CSS hiện tại, DOM render và [audit](AUDIT-REPORT.md).

## Hướng thiết kế

Dùng ảnh thật của vườn, quy trình, tách cà phê và bao bì đã đối chiếu làm dấu hiệu nhận diện. Giữ nền kem, chữ nâu đậm, Cormorant Upright và Lexend Deca. Phần kể chuyện có thể dùng ảnh toàn màn và khoảng trắng rộng. Phần mua hàng ưu tiên tên, giá, khối lượng, tình trạng và hành động chính theo một thứ tự rõ ràng. Chỉ thay đổi cách dùng yếu tố thị giác và tương tác có finding tương ứng.

## Hierarchy và kiểu chữ

| Vai trò | Quy tắc đề xuất và giá trị tham chiếu |
|---|---|
| Display editorial | Cormorant Upright với `--page-heading-size` 44–88 px và `--display-heading-size` 36–112 px. Chừa vùng đọc trên ảnh, tránh overlap che dấu tiếng Việt. |
| Tiêu đề section | `--section-heading-size` 32–64 px, một tiêu đề làm mốc cho từng đoạn. |
| Tên sản phẩm/thẻ | `--card-heading-size` 20–27,2 px. Cùng tier trên danh mục, gợi ý và trang chủ. |
| Đoạn văn | Lexend Deca 300, theo `--body-size` 15–18 px, line-height 1,7, dòng đọc tối đa 31rem cho đoạn nội dung. |
| Label/CTA/giá | Lexend Deca 14/19,6 px tham chiếu, rất rõ ở CTA, giá và thông báo có thể quét. Dùng trọng lượng đã nạp và tabular numbers khi giúp căn giá/số lượng. |
| Metadata | Đề xuất tier 12/16,8 px 500 cho khối lượng và chú thích thương mại. Kiểm tương phản 4,5:1 và 200% zoom. |

## Màu có vai trò

| Token | Giá trị và cách dùng |
|---|---|
| `--background` / `--surface` | `#f4f1ea` nền trang và `#ece6da` bề mặt nhẹ. Dành contrast mạnh cho nút chính. |
| `--foreground` / `--muted-foreground` | `#251f18` chữ chính và `#625649` chữ phụ trên nền sáng. |
| `--line` / `--control-border` | `rgb(76 57 41 / 23%)` cho đường kẻ trang trí và `#8c7d6d` khi viền giúp nhận diện control. |
| `text-on-accent` | Token đề xuất theo bề mặt của SKU, thử `#000` trên đỏ Robusta và `#f4f1ea` hoặc `#fff` trên xanh Arabica như RA-03. Xác nhận trên hover, focus, caption và các màu SKU còn lại. |
| `text-on-image` | Dùng `#f4f1ea` với scrim/crop đã đo. Thử scrim đen bổ sung 30% phủ vùng chữ như DS-01. Kiểm vùng sáng nhất dưới từng cụm chữ. |
| Focus và trạng thái | Focus rõ trên nền sáng/tối và không bị lớp phủ chặn. Lỗi, hết hàng, đang tải và thành công cần chữ hoặc trạng thái programmatic cùng màu hỗ trợ. |

## Space, layout và hình khối

- Dùng `--heading-gap` 16–32 px theo viewport, `--layout-gap` 24–64 px, `--grid-gap` 12–24 px, `--section-space` 52–100 px. 24 px là gap đề xuất giữa các thành phần trong cụm giỏ trống. Dùng token của section ở cấp section để tránh cộng nhiều lớp.
- Giữ gutter 16 px ở mobile và `clamp(.75rem, 4.5vw, 5.5rem)` từ 48rem, danh mục 2 cột và lên 4 cột ở 56rem. Gallery chuyển sticky ở 64rem cùng cạnh trên với thông tin sản phẩm, sau khi xác minh ngay hai bên breakpoint.
- CTA chính tham chiếu cao 52 px. Mục tiêu nội bộ 44 px cho điều khiển chạm chính, kiểm tiêu chí WCAG 2.5.8 và ngoại lệ cho control khác. Header 44–50 px, thumbnail 52–72 px, dropdown FAQ 55 px theo baseline. Cho phép nội dung dài nở chiều cao.
- Thang radius hiện tại là 0 cho thẻ, button và khung vuông. Giữ góc tròn nơi hình dạng có vai trò nội tại như biểu tượng tròn. Chỉ dùng bóng nhẹ cho lớp nổi cần phân biệt độ sâu, ví dụ dropdown. Dùng border để nhận biết trong dense UI.
- Icon vận hành dùng cùng stroke và căn quang học. Kích thước hiện có 16 px chevron, 18 px chính sách, 23×25 px biểu tượng giỏ. Icon-only phải có accessible name, icon trang trí có `aria-hidden` phù hợp.

## Responsive và trạng thái

- Hero giữ typography legible qua crop, CTA mua lẻ có thể được thử trong màn đầu sau khi xác nhận nguồn nội dung. Kiểm 360/390, 768, 1024 và desktop rộng, cả cuộn thực tế lẫn reduce. Video có điều khiển nếu tự phát kéo dài.
- Desktop và mobile đi đến cùng nhóm FAQ. Focus tiếp tục trong nhóm đích. Modal giữ focus trong hộp, Escape đóng, có đích trả focus hữu hình. Sticky bar xuất hiện theo quan sát CTA chính và chừa safe area/footer.
- Giỏ trống có đường về sản phẩm. Loading, hết hàng và lỗi phải đọc được. Checkout giữ dữ liệu khi đổi lựa chọn giỏ. Khi confirmation thực chỉ có sau bước API, copy phải phản ánh đúng trạng thái hiện tại. Đo lại với bàn phím và thông báo trong cây trợ năng.
- Tránh thêm badge chỉ để lấp khoảng trắng, nhiều nút ngang vai trò, cùng nhãn bao bì mô phỏng cho nhiều SKU, chữ dài nằm trên ảnh sáng và spacer chồng giữa các khối.

## Design acceptance

- Mọi finding được duyệt có ảnh cùng viewport/state trước và sau, cùng một tiêu chí test độc lập.
- Chữ thường đạt ≥4,5:1, chữ lớn ≥3:1 và dấu hiệu control cần thiết ≥3:1. Kiểm focus, tab order, ESC, overlay, touch và reflow. Ghi rõ giới hạn browser/thiết bị thử.
- Gallery, lưới và price/CTA kiểm ở 1920/1440/1280/1024/768/390/360 và ngay hai bên breakpoint bị sửa. Thử 320 CSS px và text zoom.
- Mọi thay đổi nội dung, media, alt hoặc đích CTA có mapping WordPress/WooCommerce và xác nhận source theo [AGENTS.md](../AGENTS.md).
- Design Director xem xét sau kiểm độc lập. Frontend Implementation Specialist áp dụng đúng các hạng mục được phê duyệt.
