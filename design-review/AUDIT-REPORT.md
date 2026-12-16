# Báo cáo Design Director

**Verdict · REJECT.** Bản storefront local ngày 14/12/2026 có lỗi làm mất dữ liệu checkout, hình bao bì mâu thuẫn với thông tin nguồn gốc và các luồng bàn phím sai thứ tự. Ảnh hero và palette hiện tại có bản sắc đủ rõ để giữ. Vòng đầu nên sửa các lỗi gây gián đoạn mua và đọc trước khi chỉnh nhịp trang chủ.

Xem [phê bình trực diện](DESIGN-ROAST.md) trước bảng phát hiện. Bốn lượt rà soát chạy trong bốn ngữ cảnh độc lập, tối đa ba chuyên gia đồng thời. Visual Design Critic xem ảnh trước mã nguồn. Design Director tổng hợp sau khi nhận các báo cáo. Không có thay đổi UI thuộc đợt audit.

## Phạm vi quan sát

Storefront dùng Next App Router 16, React 19, Tailwind CSS 4, CSS Modules và token trong `src/styles/globals.css`. Root Layout dùng chung header, menu, footer, drawer và scroll/transition providers. Lenis điều phối cuộn và Three.js phục vụ cảnh sản phẩm. Build ứng dụng dùng static export cho Cloudflare. Nội dung public đến từ WordPress/ACF và snapshot WooCommerce; các route storefront được thử không yêu cầu đăng nhập.

| Phạm vi | Đã kiểm |
|---|---|
| Trang public | Trang chủ, FAQ, Giới thiệu, Câu chuyện, Liên hệ, Bán sỉ, danh mục, 4 trang chi tiết, checkout, URL blog chưa cấu hình và URL sai chủ động. [Ma trận 98 bản render](baseline/matrix.json) |
| Responsive | 1920×1080, 1440×900, 1280×900, 1024×900, 768×1024, 390×844, 360×800. Kiểm riêng ở 1023/1024 và 320 CSS px với giãn chữ. |
| Thương mại | Sản phẩm bán được/hết hàng, chọn khối lượng, mua ngay, thêm giỏ, giỏ trống/đầy, chỉnh số lượng từ checkout và focus. [Trace tương tác](baseline/states.json) |
| Hỗ trợ và editorial | Menu, giỏ từ menu, FAQ, quyền lợi mua trực tiếp, video hero, CTA bán sỉ, xác thực form và bước nháp Zalo. |
| Accessibility | Tự động axe 4.12.1 trên 13 URL ở 390, bàn phím và DOM geometry ở các state ghi bên dưới, tương phản màu và ảnh. [Raw axe](baseline/axe.json) |

Bản chạy dùng Next dev với dữ liệu đã sinh trong working tree và asset local. Badge “1 Issue”/logo dev nằm trên ảnh, được loại khỏi đánh giá. Baseline mặc định giảm chuyển động để ổn định ảnh. Autoplay được chụp riêng ở chế độ mặc định. Rà soát dùng browser context cô lập và route guard chặn API cùng đích ngoài loopback.

**Ngoài độ phủ xác minh** · Bài viết và category có dữ liệu, do route blog hiện trả 404. Chưa xác minh luồng backend giao hàng và COD, Turnstile, gửi tư vấn/Zalo, trạng thái thành công và lỗi backend thật, auth/admin, trình đọc màn hình thật, Safari/Firefox, thiết bị iOS/Android thật. Repo không có chế độ giao diện tối riêng trong các route đã xem. Có màn hình màu tối theo page. Kết quả axe không xác nhận tuân thủ toàn bộ WCAG.

## Phát hiện và thứ tự ưu tiên

23 mã từ 4 chuyên gia, gộp 2 cặp trùng thành **21 nhóm**. Bảng sau nêu quyết định, dấu vết đo và tiêu chí trước/sau. Chi tiết về người phụ trách, mức, tin cậy, route, viewport, ảnh, công sức và nguyên tắc nằm ở [Visual](findings/visual-design.md), [Design system](findings/design-system.md), [UX](findings/ux-interaction.md) và [Responsive/A11y](findings/responsive-accessibility.md).

| Mức | Mã | Trước → yêu cầu nghiệm thu |
|---|---|---|
| Major | UX-01 | Tăng số lượng làm mất tên, ghi chú và focus ở 390/1440 → giữ draft và focus có đích sau khi cập nhật, chỉ số lượng và tổng tiền thay đổi. [Trước](baseline/state-checkout-before-390.jpg) · [Sau khi tái hiện lỗi](baseline/state-checkout-after-390.jpg) |
| Major | VD-01 | Ảnh Grand Pack nhắc Colombia, thông số ghi Đắk Nông → xác nhận dữ liệu và ảnh thực tế, sau đó đồng bộ 4/4 SKU. [Ảnh](baseline/san-pham--trung-toan-coffee-robusta-1000g-1440.jpg) |
| Major | RA-03 | Chữ 12–15 px đạt 3,89:1 và 3,14:1 trên hai nền SKU → đạt ≥4,5:1 và kiểm tất cả màu SKU. [Robusta](baseline/a11y-pdp-robusta-story-390.jpg) · [Arabica](baseline/a11y-pdp-arabica-story-390.jpg) |
| Major | VD-04 / DS-01 | H1 có điểm 1,75:1, chữ nhỏ/nút Bán sỉ 2,68–2,72:1 → ≥3:1 chữ lớn và ≥4,5:1 chữ thường trên toàn vùng chữ. [Giới thiệu](baseline/ve-chung-toi-390.jpg) · [Bán sỉ](baseline/cung-cap-1440.jpg) |
| Major | RA-01 | Focus đi sau lớp phủ Quyền lợi → focus trong modal, Escape đóng và trả đúng nút đã mở. [Ảnh trạng thái](baseline/a11y-home-benefits-focus-behind-390.jpg) |
| Major | RA-02 / UX-02 | Chọn chủ đề rồi Tab nhảy về đầu ở mobile và desktop → giữ vị trí và fragment, Tab tới câu đầu nhóm đã chọn. [Sau chọn](baseline/a11y-faq-after-select-390.jpg) · [Tab kế](baseline/a11y-faq-next-tab-390.jpg) |
| Major | RA-04 | Video tự chạy 32,39 giây, lặp liên tục, thiếu điều khiển dừng → điều khiển tạm dừng/phát bằng bàn phím và click, hoặc phát theo thao tác. [Video](baseline/state-home-motion-autoplay-390.jpg) |
| Moderate | DS-02 | Viền biến thể 1,49:1 và bề mặt nút phụ 1,10:1 so với nền → sửa dấu hiệu nhận diện cho control cần viền với token 3,53:1 trên nền kem. [Ảnh](baseline/san-pham--trung-toan-coffee-robusta-1440.jpg) |
| Moderate | DS-03 | Gallery lệch 160 px ở 1024 → gallery và breadcrumb có cùng mốc y=104 ở đầu trang test, giữ sticky. [Ảnh](baseline/san-pham--trung-toan-coffee-robusta-1024.jpg) |
| Moderate | VD-02 | Khoảng trống tĩnh xấp xỉ 410/1.025 px và chữ bị túi che → giảm khoảng cách và đọc trọn tiêu đề, xác nhận cuộn mặc định lẫn reduce. [Ảnh](baseline/home-1440-full.jpg) |
| Moderate | VD-03 | Màn đầu trang chủ thiếu lối vào danh mục trực tiếp → thử một CTA giữ hierarchy và lộ trong màn đầu. [Ảnh](baseline/home-390.jpg) |
| Moderate | VD-05 | Giá Grand Pack dưới đáy tại 360×800 → thấy giá cạnh quy cách, kiểm nút chính cùng khung trước khi chốt ảnh. [Ảnh](baseline/san-pham--trung-toan-coffee-robusta-1000g-360.jpg) |
| Moderate | UX-03 | “Xem bảng giá sỉ” dẫn đến catalogue báo giá theo yêu cầu → lời hứa/copy và đích đến thống nhất với mô hình giá đã xác nhận. [Ảnh](baseline/cung-cap-390-full.jpg) |
| Moderate | UX-04 | Khoảng cuộn mà cả hai CTA mua đều ngoài tầm nhìn → thanh bám theo vị trí CTA chính và không che focus. [Ảnh](baseline/san-pham--trung-toan-coffee-robusta-390.jpg) |
| Moderate | UX-05 | Nút Nhận tư vấn thực tế soạn nháp Zalo → nêu trước bước soạn/gửi và đưa focus vào bản nháp. [Ảnh khu vực form](baseline/lien-he-390-full.jpg) |
| Moderate | RA-05 | Escape từ giỏ mở qua Menu về BODY → focus về control header còn hiển thị. [Giỏ trạng thái](baseline/a11y-catalog-cart-from-menu-390.jpg) |
| Moderate | RA-06 | Hit area scrollbar custom 11 px và sát accordion → dùng native hoặc vùng ≥24 px có gutter riêng. [Ảnh](baseline/faq-390.jpg) |
| Minor | DS-04/05/06, UX-06 | Chuẩn hóa font và weight thực tế, nâng tier chữ quy cách, bỏ padding cộng dồn giỏ trống, làm rõ khác biệt giữa các dòng Robusta sau đối chiếu WooCommerce. [Số đo](findings/design-system.md) · [Danh mục](findings/ux-interaction.md) |

## Quyết định về các đề xuất khác nhau

- **Hero trên ảnh** · Visual Critic đề xuất dời chữ/chỉnh crop hoặc làm tối vùng chữ. System Auditor mô phỏng scrim cục bộ 30%. Bắt đầu từ scrim để giữ ảnh, đo đủ crop. Dùng dời chữ ở ảnh mà lớp phủ cần quá tối hoặc làm mất nội dung ảnh.
- **FAQ** · UX nhấn mạnh fragment và focus mobile. Accessibility chứng minh cùng lỗi ở desktop. Gộp thành một nguyên tắc điều hướng sau chọn, giữ cơ chế deep link và focus đúng heading ở cả hai layout.
- **Thương mại** · Visual Critic muốn giá dễ thấy ngay. UX muốn thanh mua không mất đoạn giữa khi cuộn. Sửa cả hai mục độc lập, theo thứ tự giá gần quy cách rồi thanh bám theo CTA. Đo lại vùng hiển thị với zoom và header.
- **Bán sỉ** · UX đưa hai phương án phụ thuộc chính sách. Ưu tiên copy danh mục với cấu hình báo giá theo sản lượng hiện tại. Chỉ thiết kế bậc giá khi có dữ liệu được xác nhận.
- **Trang chủ** · Thử đúng một lối vào danh mục trong hero. Giữ ảnh lá và khẩu hiệu, không thêm một cluster CTA. Kiểm reduced-motion trước khi điều chỉnh scene bằng CSS/WebGL rộng hơn.

## Sửa nhanh và rủi ro

RA-03, RA-02, DS-02 và DS-03 có thay đổi cục bộ với mục tiêu đo được. UX-01 cần kiểm query, nhiều dòng hàng, lỗi validation và chuyển route để tránh giữ nhầm draft. VD-01 phụ thuộc ảnh bao bì thật và nguồn WooCommerce. RA-01 và RA-04 chạm vào focus, modal và motion. Việc chỉnh CSS shared có thể ảnh hưởng các hero khác, các kích thước thử và các state hover/focus.

Xem [đề xuất design system](DESIGN-PROPOSAL.md) và [fix plan có điều kiện nghiệm thu](FIX-PLAN.md). Hạng mục chưa phê duyệt giữ ở trạng thái đề xuất.
