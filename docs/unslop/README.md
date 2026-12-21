# Là Vườn Coffee · Audit giao diện và trải nghiệm

[Thư viện 56 ảnh desktop và mobile](anh.html) · [Các trang đã xem](#phạm-vi) · [Nguồn nội dung](../wordpress-pages.md)

**Kết luận — nên giữ giao diện hiện tại và chỉnh có trọng tâm.** Nền giấy ấm, chữ nâu, góc vuông, ảnh thu hoạch và biểu tượng mặt trời đã tạo được một phong cách riêng. Hai chỗ làm giảm độ tin cậy nhất là nội dung mẫu đặt ở cỡ chữ lớn và nhãn trên túi cà phê mâu thuẫn với xuất xứ. Nếu bản sắp phát hành dùng cùng dữ liệu, nên xử lý hai điểm này trước khi phát hành.

Đánh giá theo [Unslop của Damir Sokolovsky](https://github.com/heydamir/unslop/tree/7b01aa91a3f0074dadc00d6d4b3d098ab12dcbfd/skills/unslop) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mức **light slop** cho phần thiết kế. Mức ưu tiên bên dưới phản ánh tác động với khách mua. Đây là đề xuất, chưa áp dụng lên site.

## Hướng thiết kế

- **Sản phẩm** giúp người pha tại nhà và chủ quán chọn hạt theo vị, cách pha và lượng dùng.
- **Tính cách** mộc mạc, ấm, cụ thể.
- **Chất liệu** lấy từ quả chín, giàn phơi, mẻ rang và bao bì thật của Là Vườn.
- **Hai điểm nhấn** là cảnh thu hái mở đầu và ảnh đúng gói cà phê khách sắp nhận.
- **Dấu hiệu riêng** là mặt trời trên đường phân cách giữa các phần kể chuyện. Giữ góc vuông, nền thoáng và các đường phân cách trong bảng thông tin hạt.

## Ưu tiên trước khi phát hành

### 01 · Nội dung mẫu chiếm vị trí kể chuyện quan trọng

[Quy trình trên trang chủ](images/process-d.jpg) · [Trích dẫn và cảnh túi](images/quotehome-d.jpg) · [Cuối trang Câu chuyện](images/storyend-d.jpg)

Sau “Hương vị bắt đầu ở vườn”, tiêu đề 112 px chuyển sang đồng dao “Chi chi chành chành”. Đoạn sau kể về voi con. Lời bài “Một con vịt” xuất hiện như trích dẫn của đội ngũ Là Vườn. Cảnh túi và phần dẫn vào kệ sản phẩm của trang Câu chuyện tiếp tục dùng thơ, ca dao. Cỡ chữ và vị trí khiến chúng trở thành thông điệp chính.

**Xử lý tại Trang chủ (24)** trong ACF. Rà `process_*` ở phần Quy trình, đặc biệt `process_blockquote_1` và phần ghi nguồn. Rà `bag_span_1…3`, `bag_h2_1`, `bag_p_1` ở cảnh túi. Rà `featured_p_1`, `featured_em_1…2`, `featured_h2_1…2` vì trang Câu chuyện đọc chung. Giữ CTA đang đúng. Có thể dùng “Từ quả chín đến mẻ rang” làm tiêu đề và “Chọn hạt theo cách pha” để dẫn vào kệ. Chỉ dùng trích dẫn đã được đội ngũ xác nhận.

[Nội dung đã xuất](../../src/data/page-content.ts) · [Kệ sản phẩm dùng chung](../../src/components/sections/home-page/FeaturedProductsSection.tsx)

### 02 · Nhãn túi và thông tin hạt chỉ hai nơi khác nhau

![Trang Robusta hiển thị nhãn INZA CAUCA trên túi](images/regular-d.jpg)

Trên Robusta, nhãn túi ghi “INZA CAUCA” và “Cauca, Colombia”. [Bảng thông tin hạt](images/info-m.jpg) ghi “Lâm Đồng, Việt Nam”. Cả bốn ảnh chính đều mang tên INZA CAUCA dù Arabica ghi Cầu Đất, Large Pack ghi Di Linh và Grand Pack ghi Đắk Nông. Khi nhìn lưới, khách hầu như chỉ phân biệt được các túi bằng màu.

**Xử lý tại WooCommerce** cho sản phẩm 17, 19, 21, 23. Đối chiếu ảnh thực tế với thuộc tính xuất xứ và khối lượng rồi cập nhật `images[].src` và `images[].alt`. Ưu tiên ảnh có tên dòng hạt dễ đọc ở kích thước thẻ. Kiểm tra cả ảnh nhóm túi `home_image_scene_products` và `wholesale_image_benefit_4`. Không suy ra xuất xứ từ ảnh mẫu.

[Danh mục](images/shop-d.jpg) · [Dữ liệu bốn sản phẩm](../../src/data/products.ts)

## Ưu tiên cho luồng mua hàng

### 03 · Large Pack dễ bị hiểu nhầm là gói 200 g

[Thẻ ở 320 px](images/compactshop-m.jpg) · [Trang hết hàng](images/soldout-m.jpg)

WooCommerce 21 có slug kết thúc bằng `500g`. Thẻ ghi “200 g”, “BEST SELLER” và “Hết hàng”. Trang chi tiết tô đậm 200 g như lựa chọn hiện hành, đồng thời báo tạm hết cho cả ba khối lượng và lặp lại thông báo bên dưới. Trong khi đó, Robusta 17 bán được gói 500 g. Hai sản phẩm có cách sơ chế khác nhau.

[Trình đồng bộ](../../scripts/generate-products.mjs) chọn biến thể đầu tiên khi mọi biến thể đều ngừng bán. Xác nhận lại thuộc tính `Khối lượng`, `Nhãn` và biến thể của mã 21. Khi cả dòng hết hàng, ưu tiên một trạng thái “Tạm hết hàng”, bỏ màu chọn chủ động và ẩn nhãn quảng bá. Có thể dùng “Robusta · Honey” để phân biệt nếu đúng tên thương mại. Không tự đổi thành 500 g chỉ dựa vào URL.

### 04 · Thanh mua che nội dung bán sỉ trên màn hình hẹp

[Màn hình đầu](images/regular-m.jpg) · [Sau khi cuộn 100 px](images/mid-m.jpg) · [Khi cuộn tiếp](images/scroll-m.jpg) · [Tablet](images/tablet-t.jpg)

Ở 390 × 844, header cao 60 px. Thanh mua bám đáy chiếm từ y = 646 đến 844. Hai liên kết bán sỉ lần lượt ở y = 677–794 và 806–923. Sau khi cuộn 100 px, mô tả báo giá bị cắt giữa dòng. Ở 768 × 844, phần đầu thẻ trắng lộ ra dưới tiêu đề. Cuộn tiếp vẫn truy cập được cả hai liên kết.

**Đề xuất** cho thanh mua một vùng riêng dưới phần nội dung có thể cuộn, hoặc để thanh nằm trong luồng ở kích thước không đủ chỗ. Chỉ chừa chỗ cho phản hồi khi có nội dung. Giữ thứ tự thông báo giao hàng, số lượng, thêm vào giỏ và mua ngay. Mục tiêu là đọc trọn từng thẻ khi đến khu vực bán sỉ và vẫn thao tác mua ngay trên trang.

[Commerce.module.css](../../src/components/commerce/Commerce.module.css) · `.purchaseFooter`, `.purchaseActions`, `.purchaseFeedback`

### 05 · Giá thay đổi theo số lượng nhưng thiếu nhãn nhìn thấy được

[Chọn hai gói](images/qty-m.jpg) · [Đã thêm](images/added-m.jpg) · [Giỏ hàng](images/cart-m.jpg) · [Khi giá đã cuộn khỏi màn hình](images/increased-m.jpg)

Hai gói 500 g hiển thị 438.000 ₫ phía trên khối lượng. Sau khi thêm, số lượng về 1, giá trở lại 219.000 ₫ ngay bên cạnh xác nhận đã thêm 2 gói. Giỏ vẫn đúng 438.000 ₫. Chữ “Tạm tính” hiện chỉ dành cho trình đọc màn hình.

Khi số lượng lớn hơn 1, giữ giá ở vị trí đã chốt và hiển thị dòng nhỏ “2 gói × 219.000 ₫”. Sau thao tác, xác nhận “Đã thêm 2 gói · 438.000 ₫” ngay trên thanh mua. Cách này cũng giúp khi giá đã khuất khỏi màn hình. [ProductPurchase.tsx](../../src/components/commerce/ProductPurchase.tsx)

### 06 · Chữ quan trọng quá nhạt trên cả nền kem và nền trắng

[Mô tả và liên kết bán sỉ](images/scroll-m.jpg) · [Thông tin hạt](images/info-m.jpg)

| Vị trí | Kiểu hiện tại | Tương phản ước tính | Đề xuất |
|---|---|---|---|
| Mô tả ngắn và giá trị thông số | 14–16 px, màu #0f0f0f ở 50% trên #f4f1ea | 3,50∶1 | 65% cho khoảng 5,74∶1 |
| Mô tả báo giá và thử hạt | 14 px, opacity 0,5 trên trắng | 3,59∶1 | 65% cho khoảng 6,01∶1 |

Tỷ lệ tính từ màu CSS sau khi pha với nền phẳng, ở trạng thái nghỉ. Mốc chữ thường là 4,5∶1 theo [W3C, WCAG 2.2 mục 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Chữ 12–14 px còn bị siết khoảng cách 0,24–0,28 px. Đưa tracking về 0 ở cỡ nhỏ. Vẫn giữ phân cấp đậm nhạt giữa giá, tiêu đề và mô tả.

[CSS trang sản phẩm](../../src/app/san-pham/%5Bslug%5D/page.module.css) · `--product-subtle`, `.wholesaleDescription` · [CSS mua hàng](../../src/components/commerce/Commerce.module.css)

### 07 · Lưới sản phẩm khó so sánh nhanh

[Danh mục desktop](images/shop-d.jpg) · [Danh mục mobile](images/shop-m.jpg) · [Giá trong giỏ](images/cart-m.jpg)

Trên desktop, thẻ dành tối thiểu hai dòng cho tên dù hai sản phẩm đầu chỉ có một dòng. Giá cách xa tên và phần trống chưa cho biết vị hay cách pha. Giá ghi “119.000 vnđ” trên thẻ rồi đổi thành “119.000 ₫” khi mở sản phẩm. Đơn vị trên thẻ là “200 g”, nút lại thành “200 G”.

Dùng chung `formatPrice`, giữ chữ g thường và số thẳng cột. Thử một dòng vị hoặc cách pha từ dữ liệu có sẵn, ví dụ “Rang đậm · Phin”, trước khi quyết định tăng chiều cao thẻ. Ưu tiên Lexend cho thông tin mua hàng. Giữ khoảng cách đều giữa các thẻ và giữ tên thẻ không gạch chân.

[ProductCard](../../src/components/commerce/ProductCard.tsx) · [CSS của thẻ](../../src/components/commerce/ProductCard.module.css) · [Định dạng giá](../../src/lib/commerce.ts)

### 08 · Kệ gợi ý đưa khách trở lại đúng sản phẩm vừa xem

[Kệ cuối trang Robusta](images/related-m.jpg)

Cả bốn trang chi tiết đều gọi cùng danh sách bốn sản phẩm theo thứ tự cố định. Khi đang ở Robusta, thẻ đầu dẫn về chính trang đó. Một trong ba thẻ còn lại đang hết hàng.

Giữ [FeaturedProducts](../../src/components/sections/home-page/FeaturedProductsSection.tsx) dùng chung. Riêng [trang chi tiết](../../src/app/san-pham/%5Bslug%5D/page.tsx) truyền slug cần loại và ưu tiên sản phẩm còn bán. Khi còn hai lựa chọn, dùng hai thẻ đồng cỡ với danh mục và giữ lối vào toàn bộ sản phẩm. Giữ nguyên kệ ở Trang chủ và Câu chuyện.

### 09 · Yêu cầu báo giá làm mất quy cách khách đang xem

[Robusta](images/quote-m.jpg) · [Grand Pack](images/quoteGrand-m.jpg) · [Tab Arabica](images/wholesale-m.jpg) · [Nội dung nháp thử hạt](images/draft-m.jpg)

Hai sản phẩm Robusta khác vùng trồng và quy cách đều mở cùng biểu mẫu với dòng “Nhận báo giá sỉ · Robusta”. Nhánh thử hạt giữ đúng ý định và giống hạt. Tab Arabica chỉ liệt kê gói mặc định 200 g mặc dù trang chi tiết còn hai lựa chọn. Nút “Nhận báo giá” đầu trang bán sỉ dẫn đến một khu vực có nút báo giá thứ hai, rồi mới tới liên hệ.

Chuyển tiếp mã sản phẩm và khối lượng đã chọn vào câu mở đầu của bản nháp. Hiển thị đủ quy cách mà cửa hàng thực sự bán sỉ sau khi xác nhận với đội bán hàng. Cho CTA báo giá đầu trang đến thẳng biểu mẫu nếu khách đã chọn dòng hạt. Tiếp tục để khách chủ động gửi qua Zalo.

[WholesaleCatalogue](../../src/app/cung-cap/WholesaleCatalogue.tsx) · [Liên kết sản phẩm](../../src/app/san-pham/%5Bslug%5D/page.tsx) · [ContactForm](../../src/components/ui/ContactForm.tsx)

## Tinh chỉnh nội dung và điều hướng

### 10 · Ảnh được dùng lại cho nhiều câu chuyện khác nhau

[Trang chủ](images/home-d.jpg) · [Về chúng tôi](images/about-d.jpg) · [Câu chuyện](images/story-d.jpg) · [Bán sỉ](images/supply-d.jpg) · [Danh mục](images/shop-d.jpg)

Cùng ảnh đồ uống `wp-442` có mặt trên năm trang. Ở “Về chúng tôi”, ảnh ly cà phê chiếm toàn bộ màn hình mở đầu, trong khi phần chữ nói về người làm vườn. Bốn mô tả sản phẩm cùng dùng ảnh phơi `wp-453`. Phần mở Câu chuyện và chương Gieo trồng đặt liên tiếp hai ảnh góc rộng của vườn.

- Ưu tiên ảnh thật của người làm và nơi làm việc ở `about_image_coffee_drinks_assortment`. Giữ ảnh đồ uống cho chương “Trong Tách”.
- Nếu có tư liệu, dùng ảnh cây giống hoặc bàn tay trồng ở chương đầu và ảnh riêng trong `description` của từng sản phẩm. Đổi alt cùng ảnh.
- Giữ ba thẻ điều hướng dùng chung trong “Khám phá Là Vườn”. Đây là sự lặp lại có ích. Trên desktop, tiêu đề khối này 70,56 px còn tên sản phẩm 46 px và “Thông tin hạt cà phê” 16 px. Có thể thử 48–56 px cho tiêu đề khám phá và 20 px Lexend cho tiêu đề thông số để người đọc dễ tìm lại dữ liệu mua hàng.

[Nguồn ảnh](../../src/data/page-images.ts) · [Cấu hình ảnh và nội dung](../wordpress-pages.md)

### 11 · Chữ điều hướng lặp ở FAQ, menu và liên hệ

[Menu](images/menu-m.jpg) · [Liên hệ](images/contact-m.jpg) · [Chủ đề FAQ](images/topics-m.jpg) · [404](images/error-m.jpg)

- Ở FAQ, nhãn “FAQs” từ `faq_p_1` đứng cạnh tiêu đề tiếng Việt. Trên mobile bộ chọn còn đứng trước tiêu đề. Có thể bỏ nhãn tiếng Anh và đặt bộ chọn ngay dưới tiêu đề khi mở trang, sau đó giữ bám khi cuộn.
- Menu di động có nhóm “Khám phá” chỉ chứa Giỏ hàng. Đổi thành nhãn trực tiếp hoặc bỏ tiêu đề nhóm, vẫn giữ liên kết giỏ.
- Ở Liên hệ, số Zalo xuất hiện lần nữa ngay dưới phần liên hệ chính. Với các trang ngắn như Liên hệ, 404 và giỏ trống, footer chiếm phần lớn chiều dài. Ưu tiên giữ CTA trở về hoặc xem sản phẩm, rút gọn thông tin trùng trên đúng trang Liên hệ. Khi khách đến từ báo giá, giữ nguyên điểm đến biểu mẫu.

### 12 · Trạng thái chưa tải được phí có thể được hiểu là giao miễn phí

[Giỏ có hai gói](images/cart-m.jpg) · [Thanh toán có hàng](images/checkoutFull-m.jpg) · [Giỏ trống](images/checkout-m.jpg)

Trong bản local, dòng giao hàng ghi “Chưa có phí”, sau đó mới có lỗi tải cùng nút “Thử lại” nằm dưới nút đặt hàng bị vô hiệu hóa. Ở trạng thái này, nên ghi “Chưa xác định phí” và đặt “Thử lại” ngay cạnh dòng giao hàng. Chỉ dùng “Miễn phí” khi hệ thống trả về 0 ₫. [OrderForm.tsx](../../src/components/commerce/OrderForm.tsx)

**Giới hạn** của quan sát này là bản tĩnh không có dịch vụ giao hàng đang hoạt động trong phiên kiểm tra. Đây là nhận xét về cách trình bày trạng thái lỗi. Chưa có kết luận về dịch vụ thật.

## Những phần nên giữ

- Khung nội dung của danh mục và đầu trang sản phẩm cùng bắt đầu ở khoảng 65 px trên desktop và 16 px trên mobile. Header tương ứng cao 72 px và 60 px. Không thấy tràn ngang ở hai kích thước chính.
- Màu nền #f4f1ea và nâu #251f18, biểu tượng mặt trời và đường kẻ mảnh đã đủ nhận diện. Không cần thêm icon vào nút mua hay đổi sang góc bo. [Focus thẻ bằng bàn phím](images/focus-d.jpg) và [focus liên kết báo giá](images/focus5-m.jpg) đều nhìn thấy được.
- [Hover nút mua](images/hover-d.jpg) đổi màu trong bảng màu thương hiệu. Giữ hiệu ứng ảnh trong thẻ, giữ stagger 150 ms theo nhóm và giữ phần Khám phá không reveal. Ưu tiên chỉnh lớp che trên mobile trước khi cân nhắc thay timing. [Logic reveal](../../public/scripts/page-reveal.js)
- Dòng giao hàng trên nút mua, phản hồi thêm hàng tại chỗ và [giỏ hàng](images/cart-m.jpg) hiển thị đúng phép tính 2 × 219.000 ₫ = 438.000 ₫, còn 62.000 ₫ để đạt mốc 500.000 ₫. [Mua ngay](images/now-m.jpg) chuyển thẳng sang thanh toán cho lựa chọn đang mua.

## Phạm vi

Chrome trên bản xuất tĩnh local, dùng [snapshot WordPress và WooCommerce](../../wordpress/storefront-snapshot.json.gz) ngày 13/12/2026 lúc 06:34 UTC. 11 URL trong sitemap cùng thanh toán và 404. Ảnh toàn trang dùng chế độ giảm chuyển động để thấy nội dung ổn định. Các khối bám màn hình được đối chiếu riêng bằng ảnh theo vùng nhìn. Đã xem thêm chế độ chuyển động thường trên Trang chủ, danh mục và luồng mua, cùng một số trạng thái tại chiều rộng 320 và 768 px.

| Trang | Đường dẫn | 1440 × 900 | 390 × 844 | Mục liên quan |
|---|---|---|---|---|
| Trang chủ | `/` | [Desktop](images/home-d.jpg) | [Mobile](images/home-m.jpg) | 01 · 10 |
| Sản phẩm | `/san-pham/` | [Desktop](images/shop-d.jpg) | [Mobile](images/shop-m.jpg) | 02 · 03 · 07 |
| Robusta | `/san-pham/trung-toan-coffee-robusta/` | [Desktop](images/robusta-d.jpg) | [Mobile](images/robusta-m.jpg) | 02 · 04 · 05 · 06 · 08 |
| Arabica | `/san-pham/trung-toan-coffee-arabica/` | [Desktop](images/arabica-d.jpg) | [Mobile](images/arabica-m.jpg) | 02 · 04 · 05 · 06 · 08 |
| Robusta Large Pack | `/san-pham/trung-toan-coffee-robusta-500g/` | [Desktop](images/r500-d.jpg) | [Mobile](images/r500-m.jpg) | 02 · 03 · 04 · 06 · 08 |
| Robusta Grand Pack | `/san-pham/trung-toan-coffee-robusta-1000g/` | [Desktop](images/r1000-d.jpg) | [Mobile](images/r1000-m.jpg) | 02 · 04 · 05 · 06 · 08 · 09 |
| Hợp tác bán sỉ | `/cung-cap/` | [Desktop](images/supply-d.jpg) | [Mobile](images/supply-m.jpg) | 09 · 10 |
| Liên hệ | `/lien-he/` | [Desktop](images/contact-d.jpg) | [Mobile](images/contact-m.jpg) | 09 · 11 |
| Về chúng tôi | `/ve-chung-toi/` | [Desktop](images/about-d.jpg) | [Mobile](images/about-m.jpg) | 10 |
| Câu chuyện | `/cau-chuyen/` | [Desktop](images/story-d.jpg) | [Mobile](images/story-m.jpg) | 01 · 10 |
| Câu hỏi thường gặp | `/faq/` | [Desktop](images/faq-d.jpg) | [Mobile](images/faq-m.jpg) | 11 |
| Thanh toán khi giỏ trống | `/thanh-toan/` | [Desktop](images/checkout-d.jpg) | [Mobile](images/checkout-m.jpg) | 12 |
| Không tìm thấy trang | `/404/` | [Desktop](images/error-d.jpg) | [Mobile](images/error-m.jpg) | 11 |

Đã mở menu, dùng bàn phím, đổi chủ đề hiển thị của danh mục bán sỉ, [mở câu hỏi phí giao hàng](images/faq-open-m.jpg), chọn khối lượng, đổi số lượng, thêm vào giỏ, mở thanh toán, kiểm tra luồng báo giá và tạo nháp Zalo cục bộ bằng dữ liệu minh họa. Không gửi tin nhắn, đơn hàng hoặc dữ liệu biểu mẫu ra ngoài.

Bản xuất này không có trang bài viết hoặc chuyên mục để quan sát. Giỏ hàng là ngăn kéo dùng chung. Không kiểm tra production, thiết bị thật, xác nhận đơn, phí giao hàng thực tế hoặc chạy bộ test tự động. Không sửa giao diện, schema ACF, nội dung WordPress hay WooCommerce.
