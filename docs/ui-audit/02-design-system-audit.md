# 02 · Design system

## Những gì giao diện đang dùng

| Nhóm | Quan sát trên CSS và browser | Đề xuất sau duyệt |
|---|---|---|
| Màu ngữ nghĩa | Nền kem `#f4f1ea`, chữ `#251f18`, chữ phụ `#625649`, panel `#ece6da`, viền input `#8c7d6d`, separator nâu alpha 23%. CTA tư vấn có nền `#322018`, CTA mua nền `#251f18`. Màu túi dùng làm nền “Cao nguyên”. | Giữ màu giấy, nâu chủ đạo và accent sản phẩm. Thêm quan hệ màu chữ với accent ở khối cần đọc. Hai màu nâu CTA có thể là variant khi hệ phân cấp dựa trên vai trò và có trạng thái hover/focus rõ. |
| Typography | Cormorant Upright cho display và heading, Lexend Deca cho body/controls. `--page-heading-size` 44–88px, `--section-heading-size` 32–64px, card 20–27.2px, body 15–18px, label 14px với root 16px. Trang mua dùng heading danh mục 33.73px/600 ở 390px và CTA 12.8px. | Giữ hierarchy editorial, commerce và label. Đặt các ngoại lệ theo vai trò (tiêu đề mua, số lượng, metadata, nhãn nhỏ). Chọn ngưỡng đọc theo block và đối chiếu ở 320/390px trước khi chỉnh. |
| Khoảng cách và lưới | `--page-gutter` 16px dưới 768px, 4.5vw từ 768px, giới hạn trên 88px. `--reading-width` 496px, `--section-space` 52–100px, `--section-space-large` 72–136px, `--layout-gap` 24–64px. Footer dùng 20px mobile. | Dùng cùng gutter cho phần nội dung cùng trục, cho phép media full-bleed và các mục có dụng ý riêng. Dùng thang section hiện có cho nhóm chức năng tương đương. |
| Điều khiển | `Button.module.css` dùng chiều cao cơ sở 52px. Header 44/50px, form tư vấn 52px, input checkout 54.4px, FAQ trigger mobile 55px. Viền/ góc vuông chủ đạo, outline focus có độ dày tùy control. | Giữ các kích thước cho vai trò khác nhau. Dùng chung quy ước vùng chạm cho icon, nút và hàng thao tác. Quy định ưu tiên của outline đối với nền sáng và tối. |
| Breakpoint | CSS sử dụng breakpoint chung 48rem cho gutter/header; grid sản phẩm đổi số cột quanh 56rem; chi tiết mua sticky từ 64rem. CSS riêng có breakpoint theo nội dung. | Dùng lại mốc hiện có cho cùng hành vi. Giữ mốc riêng khi layout có bằng chứng về độ rộng nội dung. |
| Motion | Header 800ms, drawer menu 400ms với easing riêng, underline menu 500ms, reveal và media theo viewport, gallery có transform ngắn. Native dialog cho mua/giỏ, menu tự quản lý focus. Nhánh reduced motion đã có. | Xử lý vòng đời focus của menu–giỏ và điều khiển video trước. Định nghĩa tốc độ theo loại chuyển động khi chạm tới cùng thành phần. |
| Border, shadow, lớp nổi | Separator/field chủ yếu viền 1px. Card và nút chủ đạo góc vuông, ít shadow. Drawer dùng backdrop tối; menu panel có z-index 4 trong stylesheet, dialog dùng top layer. | Giữ hình khối, viền và backdrop. Xử lý vị trí nút đóng bên trong drawer, ưu tiên layout scroll rõ ràng. |

Nguồn đối chiếu `src/styles/globals.css`, `src/styles/font.ts`, `Button.module.css`, `Commerce.module.css`, các module header/menu/footer và module trang. Tailwind được cấu hình bằng `@import "tailwindcss"`, `@theme inline` và custom utilities trong CSS. Quy tắc triển khai dựa trên [backlog](08-approval-backlog.md) và dữ liệu đã render trong [matrix.json](measurements/matrix.json).

## Các điểm nên giữ

- Kiểu serif thương hiệu và ảnh vườn/bao bì phân biệt đúng chất storefront.
- Màu Robusta, Arabica và các dòng gói lớn có giá trị nhận diện. Cặp foreground nên được kiểm tra riêng trên từng accent.
- Gallery tại chi tiết tách đúng vai trò với card mua, dòng bảng giá B2B và card bán lẻ.
- CSS nền đã có token phù hợp cho gutter, typography và surface. Các hạng mục đã đo có thể chỉnh từ token và variant hiện tại.
