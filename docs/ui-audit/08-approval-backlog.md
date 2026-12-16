# 08 · Backlog chờ duyệt

Cập nhật sau duyệt 13/12/2026. Mục đã sửa và kiểm tra ghi **VERIFIED LOCALLY**. UI-012 ghi kết quả xác minh môi trường. Ảnh và số đo trong mô tả từng ticket bên dưới là bằng chứng trước khi sửa. [Kết quả sau duyệt](09-implementation-plan.md#kết-quả-sau-duyệt)

| ID | Ưu tiên | Vấn đề | Phạm vi | Đề xuất | Rủi ro | Trạng thái |
|---|---|---|---|---|---|---|
| [UI-001](#ui-001) | P1 | Sản phẩm hết hàng hiện “Mua ngay · 0 ₫” | Chi tiết và thanh mua | Một trạng thái hết hàng, ẩn hành động mua kèm giá 0 | Thấp | VERIFIED LOCALLY |
| [UI-002](#ui-002) | P1 | Đoạn “Cao nguyên” thiếu tương phản trên hai màu sản phẩm | Robusta và Arabica | Đặt cặp màu chữ/nền theo accent | Thấp | PENDING APPROVAL |
| [UI-003](#ui-003) | P1 | Mất focus khi đóng giỏ được mở từ menu | Header dùng chung | Khôi phục focus về trigger hợp lệ | Vừa | PENDING APPROVAL |
| [UI-013](#ui-013) | P1 | Cả bốn ảnh bao bì chính hiện nhãn “INZA CAUCA” | Bốn SKU, gallery và card | Đối chiếu và thay packshot tại WooCommerce | Vừa | PENDING APPROVAL |
| [UI-004](#ui-004) | P2 | 404 mặc định bằng tiếng Anh thiếu đường phục hồi tại chỗ | 404 | Thông báo tiếng Việt và CTA vào storefront | Thấp | VERIFIED LOCALLY |
| [UI-005](#ui-005) | P2 | Nút đóng menu trượt khỏi viewport khi cuộn drawer | Menu, nhất là landscape | Giữ nút đóng trong vùng không cuộn | Vừa | PENDING APPROVAL |
| [UI-006](#ui-006) | P2 | Hero video tự chạy lặp thiếu nút dừng | Trang chủ | Bổ sung điều khiển dừng/phát được bằng bàn phím | Vừa | PENDING APPROVAL |
| [UI-007](#ui-007) | P2 | Hai cách đọc và thao tác cùng card bán lẻ | Danh mục và các kệ sản phẩm | Cùng hit area, thông tin và trạng thái | Vừa | VERIFIED LOCALLY |
| [UI-008](#ui-008) | P2 | Nút xóa giỏ có vùng chạm nhỏ | Giỏ có hàng | Nới vùng chạm quanh nhãn Xóa | Thấp | VERIFIED LOCALLY |
| [UI-009](#ui-009) | P3 | Lề main và footer lệch 4px trên mobile | Footer dùng chung | Dùng chung gutter ở các hàng cần thẳng trục | Thấp | VERIFIED LOCALLY |
| [UI-010](#ui-010) | P3 | Drawer lặp hai đích điều hướng | Menu toàn site | Chọn một vị trí chính cho mỗi đích | Thấp | VERIFIED LOCALLY |
| [UI-011](#ui-011) | P2 | Nội dung quy trình trang chủ cần xác nhận chủ đích | Trang chủ | Duyệt lại cách diễn giải nội dung từ ACF | Biên tập | PENDING APPROVAL |
| [UI-012](#ui-012) | P1 | Checkout bị chặn do API cấu hình lỗi trên localhost | Checkout có hàng, local | Xác minh trên preview có Worker | Thấp khi xác minh | ENVIRONMENT VERIFIED |

## Lỗi đã tái hiện

### UI-001

**Trạng thái hết hàng vẫn hiện “Mua ngay · 0 ₫”**

- Category: Trạng thái mua hàng.
- Severity: P1.
- Classification: Objective defect.
- Status: VERIFIED LOCALLY.
- Affected pages: `/san-pham/trung-toan-coffee-robusta-500g/`.
- Affected viewports: Đo trực tiếp 390px, nhãn xuất hiện trong ma trận ở các bề rộng đã chụp.
- Affected components: Cụm nút mua trong hero và renderer dùng chung cho thanh mua nổi.
- Relevant files and selectors: `ProductPurchase.tsx`, `[data-product-purchase-hero]`, `[data-product-purchase-bar]`, `src/data/products.ts`.
- Current observed behavior: Mở Large Pack. Các cỡ báo tạm hết hàng. Hai nút disabled nhưng nút chính vẫn hiển thị giá 0 ₫ và lời mời mua.
- Actual measured values: Giá hiển thị 0 ₫, hai nút disabled. Tại 320px nút mua rộng 288px và cao 52px.
- Expected behavior: Trạng thái tồn kho và lời mời mua khớp nhau. Khách nhận một thông báo hết hàng rõ ràng.
- Root cause: `renderActions` tính disabled theo khả dụng nhưng luôn dựng giá của nút Mua ngay. Dữ liệu snapshot của các biến thể này có giá 0 và unavailable.
- Proposed solution: Khi không thể mua, chỉ hiện trạng thái hết hàng hoặc hành động phù hợp đã được duyệt. Dùng cùng quy tắc tại hai vị trí.
- Alternative solution, if meaningful: Đặt CTA xem sản phẩm khác nếu chủ site duyệt điều hướng đó.
- Screenshot evidence: [Large Pack ở 390px](screenshots/evidence-large-pack-sold-out-390.jpg).
- Scope of impact: Các sản phẩm/biến thể hết hàng dùng renderer chung.
- Implementation complexity: Thấp.
- Regression risk: Thấp nếu giữ nguyên trạng thái có hàng và giá cập nhật khi đổi cỡ.
- Acceptance criteria: Large Pack và mẫu biến thể hết hàng không hiển thị lời mời kèm giá 0 ₫. Robusta có hàng vẫn mở hộp thoại và hiện đúng giá của lựa chọn tại hero/thanh nổi.
- Dependencies: Đối chiếu WooCommerce availability/price và ACF nếu có CTA mới. Chưa xác nhận inventory của môi trường triển khai.
- Confidence level: Cao với dữ liệu hiện tại.

### UI-002

**Chữ nội dung “Cao nguyên” khó đọc trên nền Robusta và Arabica**

- Category: Màu và khả năng đọc.
- Severity: P1.
- Classification: Objective defect.
- Status: PENDING APPROVAL.
- Affected pages: Chi tiết Robusta và Arabica. Kiểm tra đối chứng Large Pack và Grand Pack.
- Affected viewports: Đo tại 390px, cả hai màu dùng cho cùng section ở desktop.
- Affected components: Phần “Cao nguyên” trên chi tiết sản phẩm.
- Relevant files and selectors: `src/app/san-pham/[slug]/page.tsx`, `[aria-labelledby=product-story-title]`, `src/styles/globals.css`, `products.ts`.
- Current observed behavior: Cuộn tới “Cao nguyên”. Đoạn văn nâu đậm trên nền gạch Robusta hoặc xanh Arabica có độ tương phản thấp.
- Actual measured values: Chữ #251f18, 15px/300. Robusta #c85b3c đạt 3.90:1, Arabica #187a70 đạt 3.15:1. Large Pack đạt 7.52:1, Grand Pack 7.25:1.
- Expected behavior: Chữ thường đạt tối thiểu 4.5:1 trên nền thực tế.
- Root cause: Tất cả mẫu dùng foreground nâu và lấy nền trực tiếp từ từng accent; không có cặp foreground kiểm tra theo accent.
- Proposed solution: Thêm foreground theo vai trò cho nội dung trên accent hoặc đặt đoạn văn lên một surface đủ tương phản. Tính lại tỉ lệ cho mọi accent.
- Alternative solution, if meaningful: Giữ accent cho mảng ảnh/điểm nhấn, đọc copy trong vùng nền kem.
- Screenshot evidence: [Robusta](screenshots/evidence-story-contrast-robusta-390.jpg) · [Arabica](screenshots/evidence-story-contrast-arabica-390.jpg).
- Scope of impact: Template chi tiết và các màu accent sản phẩm hiện có hoặc dữ liệu tương lai.
- Implementation complexity: Thấp–vừa.
- Regression risk: Thấp, có tác động rõ lên visual section. Cần giữ nhận diện từng bao bì.
- Acceptance criteria: Bốn accent hiện tại đạt tỉ lệ chữ thường 4.5:1 trên nền thực tế; heading/link/focus kiểm tra theo kích thước và vai trò.
- Dependencies: Xác nhận chọn cặp màu theo sản phẩm hay theo surface.
- Confidence level: Cao.

### UI-003

**Đóng giỏ mở từ menu làm mất focus bàn phím**

- Category: Bàn phím và dialog.
- Severity: P1.
- Classification: Objective defect.
- Status: PENDING APPROVAL.
- Affected pages: Header dùng chung, tái hiện từ Trang chủ.
- Affected viewports: 320, 390, 844 × 390, 1440px; đối chứng có chờ animation tại 390.
- Affected components: Menu, liên kết Giỏ hàng trong menu, cart drawer.
- Relevant files and selectors: `SiteMenu.tsx`, `SiteHeader.tsx`, `CartDrawer.tsx`, `cart-drawer.ts`, `#site-navigation`, `#cart-drawer`.
- Current observed behavior: Dùng Tab, Enter mở menu. Chọn Giỏ hàng trong menu. Khi giỏ mở, nhấn Escape. Focus về BODY, Shift+Tab đi đến scrollbar. Mở giỏ bằng link header và nhấn Escape thì quay về đúng link.
- Actual measured values: Sau khi drawer đóng và chờ 800ms, `activeElement` là BODY ở luồng menu → giỏ. Trực tiếp thì là A với nhãn “Giỏ hàng, 0 sản phẩm”.
- Expected behavior: Focus quay về một điểm hợp lý còn hiển thị, ví dụ nút Menu hoặc Giỏ hàng của header.
- Root cause: Menu đóng làm link gốc không còn focusable. Khi menu cleanup, focus về summary có thể bị modal đang mở chặn. Chuỗi focus đã xác minh, thứ tự race là giả thuyết từ source.
- Proposed solution: Chọn đích khôi phục focus ngay lúc chuyển từ menu sang cart, focus sau khi cart đóng và đích còn khả dụng.
- Alternative solution, if meaningful: Mở giỏ sau khi hoàn tất đóng menu trước, rồi dùng nút Giỏ hàng header làm opener.
- Screenshot evidence: [Giỏ mở trong luồng mất focus](screenshots/evidence-cart-focus-open-390.jpg) · [Dòng focus trước/sau](measurements/spot-checks.json).
- Scope of impact: Điều hướng và giỏ trên tất cả trang dùng header, rõ nhất với khách dùng bàn phím.
- Implementation complexity: Vừa.
- Regression risk: Vừa với native dialog, thao tác đóng ngoài, checkout và transition. 
- Acceptance criteria: Tab/Enter → menu → giỏ → Escape hoặc nút đóng đưa focus về control hiển thị hợp lý; mở trực tiếp vẫn về link Giỏ hàng và Tab không đi vào nền khi modal mở.
- Dependencies: Kiểm thử cùng variant menu responsive và reduced motion.
- Confidence level: Cao về triệu chứng; vừa về thứ tự callback.

### UI-013

**Ảnh bao bì của bốn sản phẩm hiện nhãn “INZA CAUCA”**

- Category: Ảnh sản phẩm và nhận diện.
- Severity: P1.
- Classification: Objective defect.
- Status: PENDING APPROVAL.
- Affected pages: Bốn trang chi tiết và các vị trí dùng cùng ảnh ở danh mục và kệ bán lẻ.
- Affected viewports: Xác nhận trực tiếp qua ảnh 390px; desktop dùng cùng nguồn ảnh.
- Affected components: Ảnh chính của gallery, ảnh card và thumbnail nơi cùng đọc `product.image`.
- Relevant files and selectors: `src/data/products.ts`, `ProductGallery.tsx` với `#product-gallery-image img`, `src/app/san-pham/page.tsx`, `FeaturedProductsSection.tsx`, WooCommerce product image.
- Current observed behavior: Lần lượt mở Robusta, Arabica, Large Pack và Grand Pack. Các túi màu khác nhau nhưng đều thấy chữ “INZA CAUCA” ở mặt túi. Tên storefront hiển thị Là Vườn Coffee và từng dòng sản phẩm.
- Actual measured values: 4/4 ảnh chính có cùng dòng nhãn nhìn thấy. Bốn ảnh đầu ra có tiền tố lần lượt `wp-17-`, `wp-19-`, `wp-21-` và `wp-23-`.
- Expected behavior: Ảnh chính phải giúp khách xác định đúng bao bì sẽ nhận, với tên và nhận diện nhất quán với sản phẩm đang chọn.
- Root cause: Chữ nằm trong pixel của cả bốn ảnh nguồn được dùng làm packshot. Chưa xác minh các ảnh trong WooCommerce hiện tại là tài liệu tạm, ảnh có chủ đích hay dữ liệu local đã cũ.
- Proposed solution: Đối chiếu 4 ảnh WooCommerce với bao bì thật, thay ảnh nguồn và alt nếu cần khi duyệt. Kiểm tra các bản responsive sinh lại theo nguồn.
- Alternative solution, if meaningful: Nếu dùng ảnh minh họa có chủ đích, ghi rõ là ảnh minh họa và dùng ảnh thuộc đúng sản phẩm làm ảnh chính khi có.
- Screenshot evidence: [Bốn packshot cạnh nhau ở 390px](screenshots/evidence-packshots-comparison-390.jpg) · [Packshot cùng tên storefront Large Pack](screenshots/evidence-large-pack-sold-out-390.jpg).
- Scope of impact: Toàn bộ danh mục snapshot hiện tại, ảnh chính và các card lấy chung nguồn.
- Implementation complexity: Vừa vì cần bốn ảnh đúng và đối chiếu SKU.
- Regression risk: Vừa với tỷ lệ khung ảnh, alt, crop và kích thước responsive.
- Acceptance criteria: Bốn ảnh chính và card khớp SKU/bao bì được duyệt; màu sắc và tỷ lệ không cắt nhãn tại 320/390/1440px. Alt khớp mô tả ảnh và tên storefront.
- Dependencies: WooCommerce product image và alt do chủ nội dung xác nhận; cập nhật bản đồ nguồn hiển thị WordPress khi thay đổi được duyệt.
- Confidence level: Cao về nhãn hiển thị 4/4, chưa biết ảnh bao bì được duyệt ngoài bản test.

### UI-004

**404 dùng thông báo tiếng Anh và thiếu đường phục hồi trong phần chính**

- Category: Error state, ngôn ngữ và điều hướng.
- Severity: P2.
- Classification: Objective defect.
- Status: VERIFIED LOCALLY.
- Affected pages: URL không tồn tại.
- Affected viewports: 13 viewport trong matrix.
- Affected components: Fallback 404 ở phần chính.
- Relevant files and selectors: `src/app/layout.tsx`, không có file `src/app/not-found.tsx` trong checkout hiện tại; `main h1` và `main h2`.
- Current observed behavior: Mở `/ui-audit-page-not-found/`. Trả HTTP 404, ô nền trắng dùng “This page could not be found.” Link phục hồi khả dụng qua header/footer, thiếu trong phần thông báo.
- Actual measured values: Ở 390 × 844, dòng thông báo 14px, y≈458, vùng 152.8 × 49. 13/13 mẫu trả 404.
- Expected behavior: Lời nhắn tiếng Việt, CTA quay lại Trang chủ hoặc Sản phẩm ở trong vùng nội dung chính, vẫn là HTTP 404.
- Root cause: Fallback 404 của Next đang được dùng cho UI phần chính.
- Proposed solution: Tạo 404 tiếng Việt theo khung và CTA sẵn có, verify hành vi với static export.
- Alternative solution, if meaningful: Một CTA Trang chủ nếu muốn tập trung hành động phục hồi.
- Screenshot evidence: [404 trên mobile](screenshots/stable-ui-audit-page-not-found-390x844.jpg).
- Scope of impact: Khách vào từ liên kết cũ, gõ sai URL hoặc sản phẩm bị gỡ.
- Implementation complexity: Thấp.
- Regression risk: Thấp, cần kiểm tra status của static export và Worker.
- Acceptance criteria: URL sai trả 404, thông báo tiếng Việt và CTA thấy được ở 320 × 720, bấm/Tab tới trang đích thành công.
- Dependencies: Xác định nguồn copy/CTA được duyệt và kiểm tra deploy preview.
- Confidence level: Cao trên local.

### UI-005

**Nút đóng menu biến khỏi màn hình khi cuộn**

- Category: Responsive, overlay và vùng chạm.
- Severity: P2.
- Classification: Objective defect.
- Status: PENDING APPROVAL.
- Affected pages: Drawer header dùng chung, tái hiện ở FAQ.
- Affected viewports: 844 × 390, menu 320 × 720 cũng có nội dung chạm đáy và cần cuộn.
- Affected components: Nút đóng và vùng cuộn menu.
- Relevant files and selectors: `SiteMenu.tsx`, `SiteMenu.module.css`, `#site-navigation`, `[data-menu-close]`, `.drawer`.
- Current observed behavior: Mở menu ở 844 × 390 và cuộn tới “Liên hệ Zalo”. Nút đóng rời viewport. Escape hoặc backdrop vẫn là đường đóng khả dụng trong case ngang.
- Actual measured values: Nút 50 × 50px dịch từ y=25 tới y=−434; Zalo sau cuộn ở y=339.1.
- Expected behavior: Một nút đóng nhìn thấy và bấm được trong toàn bộ hành trình cuộn menu.
- Root cause: Nút đóng absolute nằm trong cùng drawer `overflow-y:auto`; drawer ẩn scrollbar.
- Proposed solution: Giữ nút ở chrome riêng ngoài vùng danh sách cuộn hoặc dùng vị trí sticky có nền và khoảng trống riêng theo safe area.
- Alternative solution, if meaningful: Giảm spacing khi chiều cao thấp nếu vẫn đủ vùng chạm. Đây là phần hỗ trợ bố cục.
- Screenshot evidence: [Trước khi cuộn](screenshots/evidence-menu-landscape-top.jpg) · [Khi đã cuộn](screenshots/evidence-menu-landscape-bottom.jpg).
- Scope of impact: Menu dài, thiết bị ngang và các viewport thấp.
- Implementation complexity: Vừa.
- Regression risk: Vừa với trap focus, động tác cuộn, reduced motion và lớp nền.
- Acceptance criteria: Nút đóng 44–50px còn bấm được lúc đầu, giữa và cuối drawer, không che link; focus quay về Menu khi đóng.
- Dependencies: Kiểm tra cùng UI-003.
- Confidence level: Cao tại 844 × 390.

### UI-006

**Video hero tự chạy lặp mà thiếu điều khiển dừng**

- Category: Chuyển động và khả năng sử dụng.
- Severity: P2.
- Classification: Objective defect.
- Status: PENDING APPROVAL.
- Affected pages: Trang chủ.
- Affected viewports: 390 × 844 đo hai chế độ chuyển động.
- Affected components: Video hero và vùng hero.
- Relevant files and selectors: `HeroVideo.tsx`, `[data-hero-video]`, `[data-hero]`.
- Current observed behavior: Mở Trang chủ ở cấu hình chuyển động mặc định, video tự chạy vòng lặp. Hero không có điều khiển dừng/phát nhìn thấy. Khi reduced motion bật, video dừng ở poster.
- Actual measured values: Trạng thái mặc định currentTime tăng khoảng 2.27 → 3.38 giây trong một mẫu. Reduced motion giữ currentTime=0. Thuộc tính loop bật.
- Expected behavior: Khách có thể dừng/phát từ giao diện trong chế độ mặc định. Reduced motion vẫn dùng poster.
- Root cause: Video nền được điều khiển bằng observer và không render nút pause/play.
- Proposed solution: Một điều khiển nhỏ, tên truy cập và trạng thái rõ; lưu ý không phát lại trái với lựa chọn dừng trong cùng lượt xem.
- Alternative solution, if meaningful: Dùng poster mặc định và phát theo yêu cầu nếu chủ site ưu tiên giảm chuyển động.
- Screenshot evidence: [Hero 390px](screenshots/trang-chu-390x844.jpg) · [Dữ liệu video](measurements/interactions.json).
- Scope of impact: Khách thấy hero video, nhất là người cần tự kiểm soát chuyển động.
- Implementation complexity: Vừa.
- Regression risk: Vừa đối với observer, poster, preload và media mobile.
- Acceptance criteria: Dừng được bằng chạm/bàn phím và trạng thái được công bố. Cuộn ra/vào không tự bật lại sau khi khách đã dừng. Kiểm tra lại reduced motion.
- Dependencies: Vị trí nút, label tiếng Việt và nguồn nội dung được duyệt.
- Confidence level: Cao trên Chromium.

## Cải thiện tính nhất quán

### UI-007

**Cùng sản phẩm có hai mô hình card bán lẻ**

- Category: Card, phân cấp thông tin, tương tác.
- Severity: P2.
- Classification: Design inconsistency.
- Status: VERIFIED LOCALLY.
- Affected pages: Danh mục, Trang chủ, Câu chuyện và kệ đề xuất ở bốn chi tiết.
- Affected viewports: 390px đo cỡ card, đối chiếu 320, 820 và 1440px.
- Affected components: Card danh mục và `FeaturedProducts`.
- Relevant files and selectors: `src/app/san-pham/page.tsx`, `.productCard` trong stylesheet danh mục, `FeaturedProductsSection.tsx`, `.productCard` và `.productName` trong stylesheet kệ.
- Current observed behavior: Giá/khối lượng/badge đặt khác nhau, card danh mục click được toàn bộ còn kệ có hai link cùng đích cho ảnh và tên; vùng giá không click.
- Actual measured values: Link danh mục Robusta 173 × 301.8px ở 390px. Link tiêu đề kệ 113.6 × 49px. Tên dài 75px cao sau khi nối khối lượng. Badge kệ đặt góc dưới, badge danh mục góc trên.
- Expected behavior: Cùng ngữ nghĩa và hành vi cho cùng một sản phẩm bán lẻ, vẫn có biến thể trình bày theo ngữ cảnh.
- Root cause: Hai render tree và CSS độc lập, chia sẻ dữ liệu sản phẩm nhưng tự định nghĩa vùng click và hierarchy nội dung.
- Proposed solution: Chuẩn hóa một link phủ card, tương quan giữa tên/khối lượng/giá/badge, và trạng thái hết hàng. Chỉ trích shared component nếu giảm lặp hữu ích.
- Alternative solution, if meaningful: Đồng bộ cách mark up ở hai call site và dùng CSS chung cho vùng click trước.
- Screenshot evidence: [Danh mục](screenshots/stable-san-pham-390x844.jpg) · [Sản phẩm trong Câu chuyện](screenshots/stable-cau-chuyen-390x844.jpg).
- Scope of impact: Hai họ card bán lẻ. Bảng B2B có layout đặc thù.
- Implementation complexity: Vừa.
- Regression risk: Vừa với heading level, badge overlay, ảnh/tên dài, focus và click analytics nếu có.
- Acceptance criteria: Mỗi card một tab stop và vùng click nhất quán; cùng sản phẩm báo khối lượng, giá hoặc hết hàng giống nhau; 320/390/896/1440px không che chữ.
- Dependencies: Chốt cách trình bày availability của UI-001 và đối chiếu nguồn WooCommerce.
- Confidence level: Cao về khác biệt; quy chuẩn thị giác cần duyệt.

### UI-008

**Nút Xóa trong giỏ có vùng chạm nhỏ**

- Category: Vùng chạm và mật độ.
- Severity: P2.
- Classification: Design inconsistency.
- Status: VERIFIED LOCALLY.
- Affected pages: Giỏ có hàng; kiểu nút nằm trong renderer CartItems.
- Affected viewports: 320, 390, 844 × 390 và 1440.
- Affected components: Nút Xóa, cụm thay số lượng liền kề.
- Relevant files and selectors: `CartItems.tsx`, `Commerce.module.css` `.remove`, `#cart-drawer button[aria-label^="Xóa"]`.
- Current observed behavior: Nút Xóa là chữ nhỏ; hàng nút số lượng có diện tích lớn hơn đáng kể.
- Actual measured values: 23.7 × 19.2px cho Xóa, 40 × 42.8px cho tăng/giảm. Đây là kích thước phần tử đo được; ngoại lệ khoảng cách mục tiêu chưa được đánh giá như kiểm tra tuân thủ WCAG.
- Expected behavior: Hành động giỏ có vùng chạm ổn định, ít bấm hụt ở 320px.
- Root cause: `.remove` dùng kiểu text link và không đặt minimum hit area.
- Proposed solution: Nới hit area tối thiểu 24 × 24px và kiểm tra vùng 40–44px nếu vừa hàng, giữ chữ và mức nhấn thị giác hiện có.
- Alternative solution, if meaningful: Dùng padding trong ô lưới riêng, cùng chiều cao với ô quantity.
- Screenshot evidence: [Giỏ có hàng tại 320px](screenshots/state-cart-filled-320.jpg) · [Bounds](measurements/interactions.json).
- Scope of impact: Hàng giỏ hiện trong các viewport đã đo; cần kiểm tra lại nếu dùng cùng renderer trong trạng thái khác.
- Implementation complexity: Thấp.
- Regression risk: Thấp–vừa với bố cục giỏ hẹp và vùng click chọn checkbox.
- Acceptance criteria: Nút có vùng hit tối thiểu 24 × 24 và không chồng mục tiêu lân cận. Số lượng, checkbox, xóa và trạng thái giỏ rỗng vẫn hoạt động.
- Dependencies: Bộ target size nhất quán khi triển khai.
- Confidence level: Cao về số đo; chưa kết luận tuân thủ.

### UI-010

**Hai đích điều hướng xuất hiện hai lần trong cùng drawer**

- Category: Kiến trúc thông tin của menu.
- Severity: P3.
- Classification: Design inconsistency.
- Status: VERIFIED LOCALLY.
- Affected pages: Header toàn trang.
- Affected viewports: 320, 390, 844 × 390, 1440px.
- Affected components: Menu chính và nhóm Khám phá.
- Relevant files and selectors: `SiteMenu.tsx`, `SiteHeader.tsx`, `#site-navigation nav`.
- Current observed behavior: “Sản phẩm” và “Tất cả sản phẩm” cùng trỏ đến `/san-pham/`. “FAQ” và “Câu hỏi thường gặp” cùng trỏ đến `/faq/`. Chuỗi Tab đi qua các link trùng.
- Actual measured values: Hai đường dẫn được lặp trong tổng số 11 link của drawer được đo, thêm hai tab stop so với mỗi đích một mục.
- Expected behavior: Đích lặp chỉ nên giữ khi nhóm phụ có nhiệm vụ khác rõ ràng và nhãn phản ánh nhiệm vụ đó.
- Root cause: Mảng link chính được ghép từ điều hướng site, các link phụ được khai báo riêng.
- Proposed solution: Chọn một vị trí chính cho từng đích, ưu tiên label nhất quán tiếng Việt với footer.
- Alternative solution, if meaningful: Giữ mục phụ khi chuyển đến đích có tác vụ khác như anchor bộ sưu tập đã được duyệt.
- Screenshot evidence: [Menu 390px](screenshots/state-menu-390.jpg) · [Cây và thứ tự Tab](measurements/interactions.json).
- Scope of impact: Menu toàn trang, giảm mật độ nội dung.
- Implementation complexity: Thấp.
- Regression risk: Thấp kỹ thuật, cần duyệt mức độ dễ tìm của liên kết.
- Acceptance criteria: Bốn nhóm điều hướng chính vẫn dễ tới; các đích lặp giảm theo quyết định nội dung, kiểm tra lại số tab stop và aria-current.
- Dependencies: Xác nhận source ACF/site settings của nhãn và href.
- Confidence level: Cao về đích lặp; ưu tiên vị trí cần duyệt.

## Đề xuất thị giác tùy chọn

### UI-009

**Căn lề footer theo nội dung chính trên mobile**

- Category: Căn lề.
- Severity: P3.
- Classification: Subjective improvement.
- Status: VERIFIED LOCALLY.
- Affected pages: Footer dùng chung; rõ ở Liên hệ, FAQ, checkout.
- Affected viewports: 390px; đối chứng 1440px.
- Affected components: Khám phá, Điều hướng, tư vấn ở footer.
- Relevant files and selectors: `SiteFooter.module.css`, `globals.css`, `--page-gutter`, `[data-site-footer]`.
- Current observed behavior: Lề trái khối chính và footer lệch nhẹ qua đường phân cách trong cùng một trang.
- Actual measured values: x=16 và x=20 ở 390px, x=64.8 ở cả hai trên desktop. Điều chỉnh đề xuất 4px mỗi phía cho block phù hợp.
- Expected behavior: Khi hai khối chung frame thì căn một trục dọc; biến thể có chủ đích được giữ nhất quán.
- Root cause: Footer áp lề mobile riêng cho bố cục nhóm link đã có.
- Proposed solution: Đưa các nhóm cần căn về `--page-gutter`, xem lại độ rộng form và đường viền chân trang.
- Alternative solution, if meaningful: Giữ 20px nếu phần footer cần inset có chủ đích.
- Screenshot evidence: [Liên hệ 390px](screenshots/stable-lien-he-390x844.jpg).
- Scope of impact: Tất cả trang dùng footer.
- Implementation complexity: Thấp.
- Regression risk: Thấp, cần xem form và nền landscape.
- Acceptance criteria: Khối chính và footer căn chung tại 320/390px hoặc giữ lệch có lý do bố cục đã duyệt. Desktop không đổi trục.
- Dependencies: Chốt phạm vi variant container với nhóm thiết kế.
- Confidence level: Cao về số đo; thay đổi tùy chọn.

## Cần xác minh thêm

### UI-011

**Nhóm nội dung quy trình trang chủ cần xác nhận chủ đích**

- Category: Phân cấp nội dung và độ rõ CTA.
- Severity: P2.
- Classification: Subjective improvement.
- Status: PENDING APPROVAL.
- Affected pages: Trang chủ.
- Affected viewports: 390px đọc đoạn thực tế và đối chiếu desktop baseline.
- Affected components: `ProcessGallerySection`; đối chiếu tiếp text hero cảnh bao bì trong duyệt nội dung.
- Relevant files and selectors: `ProcessGallerySection.tsx`, `src/data/page-content.ts` với `process_p_1`, `process_h2_1`, `process_p_3`, `process_blockquote_1`, `process_reveallink_1`, `process_em_3`; `wordpress/acf-page-fields.json` nhóm Trang chủ. Vị trí là sau hành trình bốn ảnh.
- Current observed behavior: Sau ảnh nguyên liệu, đoạn lớn dùng câu hát và đồng dao; một đoạn trích về vịt được gắn “Đội ngũ Là Vườn Coffee”. CTA nói “Xem thêm quy trình chế biến”.
- Actual measured values: Heading “CÁI ĐANH…” 43.75px/500 ở 390px, hai dòng. Đoạn đồng dao/lời hát và CTA cùng section.
- Expected behavior: Khách hiểu tại chỗ đây là một câu chuyện về cách làm cà phê hoặc là một đoạn biên tập có ngữ cảnh.
- Root cause: Các trường ACF đầu ra đang chứa các đoạn kể khác chủ đề với nhãn CTA. Chủ đích biên tập hiện chưa xác minh.
- Proposed solution: Duyệt copy từ nguồn WordPress. Nếu là nội dung chủ đích, cung cấp ngữ cảnh hoặc đổi nhãn CTA cho khớp. Nếu là nội dung tạm, chủ nội dung duyệt văn bản thay thế.
- Alternative solution, if meaningful: Giữ đoạn biên tập và tạo một đường dẫn riêng mô tả quy trình.
- Screenshot evidence: [Heading quy trình đang hiển thị](screenshots/evidence-home-coffee-process-copy-390.jpg).
- Scope of impact: Trang chủ, các field và vị trí render đã liệt kê.
- Implementation complexity: Thấp–vừa tùy nội dung.
- Regression risk: Thấp kỹ thuật, cần duyệt giọng thương hiệu và quyền sử dụng nội dung.
- Acceptance criteria: Chủ nội dung xác nhận từng đoạn; heading, ảnh, đoạn mô tả và CTA dẫn đến nội dung mà khách dự đoán được. Kiểm tra lại cắt dòng tại 320/390px.
- Dependencies: Nội dung WordPress/ACF trang chủ, cập nhật bản đồ key và vị trí trong `docs/wordpress-pages.md` khi triển khai được duyệt.
- Confidence level: Cao về nội dung render; chưa kết luận ý đồ.

### UI-012

**Checkout có hàng bị chặn trên localhost do thiếu cấu hình giao hàng**

- Category: Trạng thái lỗi môi trường checkout.
- Severity: P1 tại môi trường đã thử, chưa đánh giá môi trường triển khai.
- Classification: Objective defect trên local, cần xác minh phạm vi.
- Status: ENVIRONMENT VERIFIED.
- Affected pages: `/thanh-toan/` có một sản phẩm.
- Affected viewports: 320, 390, 844 × 390, 1440px; mạng đo riêng ở 390.
- Affected components: OrderForm, CTA COD, trạng thái thử lại.
- Relevant files and selectors: `OrderForm.tsx`, `checkout-config.ts`, `next.config.ts`, `worker/index.ts`, `/api/checkout-config`.
- Current observed behavior: Thêm Robusta 200 g qua UI, vào checkout. Thấy “Chưa tải được thông tin giao hàng”, nút “Đặt hàng COD” bị vô hiệu hóa. Phục hồi với fixture trình duyệt và nút Thử lại.
- Actual measured values: GET điều hướng 308 rồi 500 trên localhost. Khi trả fixture HTTP 200, giá giỏ giữ 119.000 ₫, tìm “lam dong” thấy Tỉnh Lâm Đồng và danh sách có 124 đơn vị cấp dưới.
- Expected behavior: Preview có Worker hợp lệ tải được cấu hình. Khi cấu hình lỗi, khách thấy tác vụ tiếp theo và có thể thử lại.
- Root cause: Cấu hình checkout không tới được frontend local. Rewrite dev trỏ vào port 8787, không thấy listener khi bắt đầu. Thiếu Worker local là giả thuyết mạnh; nguyên nhân và tác động trên preview/production chưa xác minh.
- Proposed solution: Xác minh preview có Worker/config. Đối chiếu response, tình trạng nút và retry trước khi quyết định có cần sửa UI hoặc cấu hình.
- Alternative solution, if meaningful: Tiếp tục fixture truy vấn GET khi cần chụp các state trước khi có preview.
- Screenshot evidence: [Local lỗi](screenshots/evidence-checkout-unavailable-390.jpg) · [Picker qua fixture](screenshots/fixture-address-list-390.jpg) · [Network](measurements/spot-checks.json).
- Scope of impact: Điều kiện áp dụng trên local đã đo; ảnh hưởng phát hành chưa biết.
- Implementation complexity: Thấp để xác minh, chưa ước lượng sửa môi trường chưa quan sát.
- Regression risk: Thấp cho audit lại. Mọi thay đổi backend cần đánh giá riêng dựa trên evidence.
- Acceptance criteria: Preview có cấu hình kiểm thử tải được GET, hiển thị phí phù hợp và UI phục hồi sau lần GET thất bại kế tiếp. Dừng trước gửi đơn thật.
- Dependencies: URL preview có Worker và thiết lập checkout thử.
- Confidence level: Cao cho hành vi local, chưa biết ở deploy.
