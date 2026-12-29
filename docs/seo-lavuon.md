# SEO Là Vườn Coffee · Rà soát trước khi mở tìm kiếm

Ngày 27/12/2026 · [Bảng kiểm theo từng URL](seo-lavuon-url.csv) · [Đối chiếu Early Morning và hướng dẫn của Google](seo-robusta-nguon.md)

**Ưu tiên trang Robusta Lâm Đồng cho người đang tìm mua “cà phê robusta”.** Trang này đã bán được ba cỡ gói. Hiện Google nhận lệnh loại toàn bộ trang và ảnh đã kiểm tra ra khỏi chỉ mục. Nên xử lý thông tin mẫu, chọn đúng sản phẩm và chuẩn bị mở lập chỉ mục trước khi đầu tư thêm bài viết.

## 1. Những gì Google và người mua nhận được

| Kiểm tra trực tiếp trên [lavuon.cafe](https://lavuon.cafe/) | Kết quả ngày rà soát | Ý nghĩa |
|---|---|---|
| [Sitemap](https://lavuon.cafe/sitemap.xml) | 11 URL, gồm 7 trang nội dung và 4 trang sản phẩm. Tất cả trả 200 | Danh sách tồn tại nhưng 11/11 trang đều có `noindex, nofollow` ở HTTP, meta robots và googlebot |
| [robots.txt](https://lavuon.cafe/robots.txt) | Cho đọc trang, chặn /api/, không khai báo sitemap | Google có thể đọc lệnh loại khỏi chỉ mục. Chỉ thêm đường dẫn sitemap sẽ không gỡ được lệnh này |
| Liên kết | Cả 11 URL có liên kết HTML từ trang khác. Mọi đường dẫn nội bộ duy nhất tìm thấy trong thẻ a của 11 trang đều trả 200 sau khi bỏ query và fragment | Có đường đi tới cả bốn sản phẩm. Nên thêm đường dẫn trực tiếp từ câu trả lời FAQ tới đúng gói cà phê |
| HTML ban đầu | 11/11 có ngôn ngữ vi, một H1, canonical về chính URL và tiêu đề riêng. Ba trang trùng mô tả | Giữ HTML dựng sẵn, sửa mô tả trang chủ, Về chúng tôi và Câu chuyện |
| Ảnh | Kiểm tra HEAD trên 30 URL ảnh riêng biệt từ thuộc tính src. 30/30 trả 200 kèm X-Robots-Tag noindex. 104 thẻ img có alt, 35 alt rỗng | Gỡ chặn ảnh công khai khi ra mắt. Giữ alt rỗng cho hình trang trí, kiểm tra từng ảnh nội dung. Chưa đo mọi biến thể srcset |
| Dữ liệu có cấu trúc | WebSite và Organization có trên cả 11 trang. 10 trang con có WebPage và BreadcrumbList. 0/4 trang hàng có Product, ProductGroup hoặc Offer trong HTML ban đầu | Bổ sung dữ liệu sản phẩm, giá và tồn kho lấy từ WooCommerce |
| Chia sẻ | Cả 4 sản phẩm có og:image. 7 trang còn lại thiếu ảnh. Cả 11 có og:type article | Chọn ảnh chia sẻ chung, đặt loại phù hợp từng trang. Ưu tiên sau lỗi chặn lập chỉ mục |
| Ngoài sitemap | /thanh-toan/ có noindex, canonical về trang chủ. /gio-hang/ chuyển 301 đến thanh toán. /bai-viet/ và đường dẫn thử không tồn tại trả 404 | Giữ thanh toán ngoài chỉ mục, bỏ canonical kế thừa trang chủ. Chưa có blog công khai |

[Google giải thích tác dụng của noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing) và [X-Robots-Tag trên ảnh](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag). Bảng trên ghi lại chỉ thị thực tế, chưa xác minh có URL nào còn trong chỉ mục của Google.

**Bản đang chạy khác bản trong dự án.** [Bản phát hành](https://lavuon.cafe/lavuon-release.json) có mã bắt đầu bằng `4095fdb1`, [WordPress](https://lavuon.cu.ma/index.php/wp-json/lavuon/v1/site-settings) là `79ae2134`. Bản đang chạy còn lời nhắn hỏi phí cũ. Dự án đã có phí và ngưỡng đồng bộ. Kiểm tra trực tiếp cho thấy 11 trang trong sitemap và trang thanh toán đang hiện địa chỉ kiểu Lorem Ipsum hoặc email mẫu. Bản local đã ẩn thông tin mẫu trên Liên hệ nhưng [footer](../src/components/layout/SiteFooter.tsx) vẫn dùng dữ liệu chưa lọc ở 10 trang còn lại trong sitemap. Cần điền thông tin thật trong Cài đặt → Là Vườn → Liên hệ hoặc ẩn các trường thiếu dữ liệu.

## 2. Từ kết quả của Early Morning đến trang Robusta của Là Vườn

[Early Morning](https://earlymorning.vn/ca-phe-robusta-nguyen-hat-xay-bot-500g) đặt loại cà phê và khối lượng ở đầu tiêu đề, cho chọn dạng hạt hoặc cách xay, nêu SKU, tồn kho, giá, cách dùng và bảo quản. Trang có Product và Offer dạng Microdata, URL có tham số đo lường vẫn trỏ canonical về URL sạch. [Google mô tả srsltid](https://support.google.com/merchants/answer/15191080?hl=en) là tham số tự gắn để đo lượt nhấp. Không thể suy ra thứ hạng tự nhiên, chi phí quảng cáo hay loại ô tìm kiếm từ tham số này.

[Danh mục cà phê](https://earlymorning.vn/ca-phe) và [bài phân biệt Arabica với Robusta](https://earlymorning.vn/arabica-va-robusta-khac-nhau-the-nao-chon-dung-gu-ca-phe-cua-ban) gợi ý cách đáp ứng hai nhu cầu riêng. Là Vườn có thể giữ trang bán hàng gọn, dùng FAQ hoặc Câu chuyện để giúp người chưa biết chọn loại nào. Xem [cách Google đọc cấu trúc website bán hàng](https://developers.google.com/search/docs/specialty/ecommerce/help-google-understand-your-ecommerce-site-structure).

### Mẫu nội dung cho WooCommerce ID 17

| Vị trí | Đề xuất |
|---|---|
| SEO title | Cà phê Robusta Lâm Đồng rang đậm, pha phin \| Là Vườn Coffee |
| H1 | Cà phê Robusta Lâm Đồng |
| Meta description | Robusta Lâm Đồng sơ chế Natural, rang đậm, có vị chocolate và hạt rang. Hợp pha phin đen hoặc espresso. Chọn gói 200 g, 500 g hoặc 1 kg. |
| Dưới tên | Vị chocolate rõ khi uống đen, hậu vị gợi hạt rang. Hợp pha phin hoặc espresso. |
| Cạnh lựa chọn khối lượng | Giữ giá và tình trạng hàng theo gói. Nêu rõ giao nguyên hạt hay có xay theo dụng cụ sau khi xác minh dịch vụ thực tế. |
| Dưới phần mua | Thêm công thức phin đã thử với chính hạt này, thông tin đóng gói, ngày rang và cách bảo quản đã xác nhận. Dẫn sang Robusta Đắk Nông nếu người mua thích sữa đá. |

Giữ phong cách và bố cục hiện tại. Dữ liệu trên lấy từ [trang Robusta](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta/) và [danh mục đồng bộ](../src/data/products.ts). Không tự thêm chứng nhận, hạn dùng, điểm đánh giá, GTIN hay lựa chọn xay.

### Vấn đề 500 g cần giải quyết trước khi gửi dữ liệu bán hàng

Chọn gói 500 g trên trang Robusta Lâm Đồng làm giá đổi từ 119.000 ₫ sang 219.000 ₫ nhưng URL không đổi. [Trang có đuôi -500g](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta-500g/) là Robusta Di Linh sơ chế Honey, cả ba lựa chọn đang hết hàng. Gửi nhầm URL sẽ đưa khách tới sản phẩm khác.

| Phiên bản ID 17 | Giá lúc rà soát | URL gợi ý sau khi có chức năng chọn sẵn |
|---|---:|---|
| 424 · 200 g | 119.000 ₫ | `/san-pham/ca-phe-robusta-lam-dong/?variation=424` |
| 425 · 500 g | 219.000 ₫ | `/san-pham/ca-phe-robusta-lam-dong/?variation=425` |
| 426 · 1 kg | 389.000 ₫ | `/san-pham/ca-phe-robusta-lam-dong/?variation=426` |

Đây là mẫu URL, chưa triển khai. Mỗi URL phải mở đúng lựa chọn cả khi dán vào tab mới, hiện đúng giá và thêm đúng gói vào giỏ. Nếu dùng một trang với bộ chọn, dùng một canonical theo dòng cà phê, cho Google nhận diện từng biến thể qua URL riêng. Nếu thay slug cũ chứa `trung-toan-coffee`, chuyển 301 từng URL cũ sang đúng dòng tương ứng, giữ tham số và cập nhật liên kết, sitemap, canonical, dữ liệu sản phẩm cùng lúc. Có thể giữ slug hiện tại nếu chưa sẵn sàng chuyển. [Hướng dẫn biến thể](https://developers.google.com/search/docs/appearance/structured-data/product-variants) và [yêu cầu trang đích](https://support.google.com/merchants/answer/4752265?hl=en).


## 3. Mỗi trang nên trả lời câu hỏi nào?

Bảng này đề xuất phần đầu của tiêu đề SEO. Chỉ thêm tên thương hiệu một lần nếu cần. Cả bốn tiêu đề sản phẩm đang lặp “Là Vườn Coffee” hai lần. Google có thể dùng tiêu đề, H1 và văn bản liên kết để tạo [tiêu đề kết quả](https://developers.google.com/search/docs/appearance/title-link).

| Trang | Tiêu đề gợi ý | Việc có ích cho người tìm |
|---|---|---|
| [Trang chủ](https://lavuon.cafe/) | Cà phê rang mộc Robusta và Arabica | Giữ câu “Chậm một chút, đậm một ngày.” Thêm một câu ngắn chỉ ra Vườn bán gì và liên kết thẳng đến Robusta cho phin. |
| [Sản phẩm](https://lavuon.cafe/san-pham/) | Cà phê rang mộc cho phin, espresso và pha tay | Thay nhãn chung “Sản phẩm” trong tiêu đề tìm kiếm. Cho thấy vùng trồng, vị nổi bật và dụng cụ phù hợp trên từng thẻ để người mua so sánh. |
| [Robusta · ID 17](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta/) | Cà phê Robusta Lâm Đồng rang đậm, pha phin | Trang chính cho truy vấn mua Robusta. Đặt liên kết “Robusta Lâm Đồng pha phin” tại các đoạn tư vấn có liên quan. Cho mở đúng gói 500 g qua URL. |
| [Robusta Large Pack · ID 21](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta-500g/) | Cà phê Robusta Di Linh sơ chế Honey | Ghi rõ tạm hết hàng và dẫn tới sản phẩm thay thế. Nếu sẽ bán lại, giữ URL trả 200, dùng đúng trạng thái hết hàng và tránh gửi giá 0 từ dữ liệu trống. Không chuyển hướng sang sản phẩm khác chỉ vì trùng khối lượng. |
| [Robusta Grand Pack · ID 23](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta-1000g/) | Cà phê Robusta Đắk Nông 1 kg pha sữa đá | Mô tả vị cacao và công thức sữa đá đã thử. Giải thích khác biệt với túi 1 kg Lâm Đồng cùng giá để người mua dễ chọn. |
| [Arabica · ID 19](https://lavuon.cafe/san-pham/trung-toan-coffee-arabica/) | Cà phê Arabica Cầu Đất pha lọc | Đưa hương hoa, cách pha và các cỡ gói lên gần tên. Dẫn tới phần so sánh với Robusta. |
| [Cung cấp](https://lavuon.cafe/cung-cap/) | Cung cấp cà phê rang mộc cho quán | Giữ H1 hiện tại. Bổ sung lượng đặt tối thiểu, cách nhận mẫu, lịch giao nếu có thật và đường dẫn yêu cầu tư vấn cho quán. |
| [Câu chuyện](https://lavuon.cafe/cau-chuyen/) | Từ cây đến tách cà phê của Là Vườn | Dùng ảnh thật và dữ liệu từng vùng trồng ở các bước phù hợp. Liên kết Natural và Honey tới hạt tương ứng. H1 bản công khai vẫn là “Từ Cây Đến Tách”. |
| [Về chúng tôi](https://lavuon.cafe/ve-chung-toi/) | Về Là Vườn Coffee và cách chọn hạt | Giới thiệu người phụ trách, nơi rang và tiêu chí chọn hạt đã xác nhận. Dùng mô tả riêng và dẫn tới trang quy trình. |
| [FAQ](https://lavuon.cafe/faq/) | Cách chọn cà phê, đặt hàng và giao hàng | Thêm liên kết trong phần trả lời về phin, sữa đá và loại hạt. Nêu phí, ngưỡng miễn phí và quy trình xử lý đơn có vấn đề theo dữ liệu đang áp dụng. |
| [Liên hệ](https://lavuon.cafe/lien-he/) | Liên hệ Là Vườn Coffee để đặt hàng và mua sỉ | Chỉ hiển thị các kênh đã xác minh. Dẫn người mua sỉ sang Cung cấp. |

**Nội dung kế tiếp nên làm** là một phần tư vấn “Robusta hay Arabica khi pha phin đen và sữa đá?” trong FAQ. Dùng cùng dụng cụ, ghi lượng cà phê, lượng nước và cảm nhận khi thử hai loại hạt thật. Dẫn người muốn mua đến đúng sản phẩm. Nếu có đủ ảnh, công thức và trải nghiệm riêng thì phát triển thành bài độc lập. Tránh tạo hàng loạt trang gần giống nhau theo khối lượng. Đây là phân bổ theo nhu cầu dự kiến, chưa có dữ liệu lượng tìm kiếm.

## 4. Thứ tự triển khai đề xuất

### Trước khi công khai với Google

1. **Chốt dữ liệu cửa hàng.** Rà các trường `site_address_1` đến `site_address_3`, `site_email` và `contact_email_*` trong [hướng dẫn WordPress](wordpress-pages.md). Dùng cùng quy tắc lọc ở [Liên hệ](../src/data/contact.ts) và footer. Kiểm tra phí cố định và ngưỡng miễn phí từ WordPress ở FAQ, trang sản phẩm, thanh toán và Merchant Center. Giá trị lúc kiểm tra là 30.000 ₫ và 500.000 ₫. FAQ có hướng dẫn liên hệ khi gặp lỗi sản phẩm, nhưng chưa tìm thấy đầy đủ thời hạn, điều kiện, chi phí và quy trình đổi trả. Chốt chính sách thật, thời gian giao và đặt liên kết dễ thấy trước khi gửi sản phẩm. [Yêu cầu của Merchant Center](https://support.google.com/merchants/answer/12756116?hl=en).
2. **Chuẩn hóa dữ liệu mua hàng.** Dùng chung dữ liệu WooCommerce cho giao diện, JSON-LD và nguồn Merchant Center. Với các cỡ gói trên một trang, tạo `ProductGroup` theo dòng, `variesBy` theo `https://schema.org/size`, mỗi `Product` có ảnh, khối lượng, mã định danh thực và `Offer` ghi URL chọn sẵn, giá VND, trạng thái hàng. Với hàng một quy cách, dùng Product và Offer. Kiểm tra bằng [Rich Results Test](https://search.google.com/test/rich-results) và mở URL từng gói trong phiên mới. [Google hướng dẫn dữ liệu sản phẩm](https://developers.google.com/search/docs/appearance/structured-data/product).
3. **Tách cấu hình ra mắt khỏi bản thử và máy chủ CMS.** Dự án đã [chủ động hoãn mở index](seo-architecture-deferred.md). [Metadata](../src/lib/metadata.ts) đặt cả robots và googleBot thành false. [Quy tắc HTTP](../public/_headers) chặn mọi đường dẫn. WordPress đang có `seo.public=false`. [Trình xuất trang](../scripts/generate-pages.mjs) và [trình xuất sản phẩm](../scripts/generate-products.mjs) có xét cờ này khi đọc cấu hình SEO. Thiết kế một cấu hình riêng cho tên miền bán hàng, giữ khả năng loại trừ từng trang từ CMS và tránh mở đồng thời bản sao trên tên miền WordPress. Giữ noindex với bản thử và thanh toán, trả đúng mã 404 khi không có trang.
4. **Đồng bộ kiểm tra trước phát hành.** [Kiểm tra bản tĩnh](../scripts/check-static-export.mjs) và [kiểm tra CMS](../scripts/test-cms-export.mjs) hiện yêu cầu các lệnh chặn. Cần kiểm tra cả chế độ đóng và mở. Khi được duyệt ra mắt, bỏ HTTP noindex toàn cục trên trang và ảnh công khai, bỏ meta chặn ở đúng trang, khai báo [sitemap](../src/app/sitemap.ts) trong [robots.txt](../src/app/robots.ts) và chỉ đưa URL canonical đủ điều kiện vào sitemap. [Hướng dẫn sitemap của Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
5. **Kiểm tra URL chuẩn.** HTTP trang chủ chuyển 301 sang HTTPS. URL thiếu dấu gạch cuối có phản hồi 307 trong mẫu thử. Nếu đây là quy tắc cố định, cân nhắc 301 hoặc 308. Tên miền www không phân giải được trên máy đo, cần xác minh DNS bên ngoài nếu định hỗ trợ tên miền đó. Ưu tiên thống nhất [canonical và chuyển hướng](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

### Khi đã mở index và có quyền truy cập tài khoản

- **Google Search Console.** Kiểm tra trực tiếp trang chủ, danh mục, một sản phẩm còn hàng và một sản phẩm hết hàng qua URL Inspection. Kiểm tra HTML và HTTP sau CDN, ảnh truy cập được, canonical đúng, trang cho phép index. Gửi sitemap, xem lý do URL bị loại và báo cáo Merchant listings hoặc Product snippets khi có dữ liệu.
- **Merchant Center.** Xác minh hoặc kết nối tên miền, kiểm tra [danh sách miễn phí tại Việt Nam](https://support.google.com/merchants/answer/13692890?hl=en). Thử với ba gói ID 17 trước. Mỗi gói có ID ổn định, chung mã nhóm, URL, ảnh, giá và tồn kho khớp trang đích. Cập nhật theo thay đổi WooCommerce và kiểm tra lỗi khi giá hoặc tồn kho thay đổi sau lần xuất bản tĩnh. Xử lý cảnh báo trong Products → Needs attention trước khi nhân rộng. [Thông số nguồn sản phẩm](https://support.google.com/merchants/answer/13889434?hl=en).
- **Đánh giá hiệu quả.** Theo dõi [Search Console](https://support.google.com/webmasters/answer/7576553?hl=en) theo Việt Nam, thiết bị, URL và nhóm “cà phê robusta”, “robusta 500g”, “robusta pha phin”, truy vấn thương hiệu. So hai kỳ 28 ngày khi đã có dữ liệu. Xem lượt hiển thị, lượt nhấp, CTR, vị trí trung bình và URL thực sự được chọn. Đối chiếu riêng lượt nhấp miễn phí trong Merchant Center theo mã hàng và số lượt thêm giỏ, đơn hàng nếu đã đo. Nếu hiển thị đúng URL nhưng ít nhấp, xem lại tiêu đề, ảnh, giá. Nếu có nhấp mà ít mua, kiểm tra gói mở sẵn, phí giao và tồn kho.

## 5. Tốc độ và giới hạn của kết luận

Một lượt Chrome mô phỏng màn hình 390 × 844, DPR 2, không giới hạn băng thông hay CPU. LCP quan sát được lần lượt là 0,59 giây ở FAQ, 0,66 ở Cung cấp, 0,74 ở danh mục, 0,92 ở trang chủ và 1,16 ở Robusta Lâm Đồng. Không thấy tràn ngang hoặc xê dịch bố cục trong khoảng 5,2 giây sau DOMContentLoaded ở năm trang. Ảnh thu hoạch trong trang Robusta tải khoảng 461 KiB ở lần đo này, nên kiểm tra kích thước ảnh thực được chọn trên di động.

Mẫu đo nhanh chưa thể kết luận [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals) của người dùng thật, đặc biệt là INP. Phạm vi rà soát gồm sitemap công khai, đường dẫn liên kết trong HTML, trang thanh toán, một số đường dẫn kiểm tra, dữ liệu dự án và trang đối chiếu. Chưa có quyền xem Search Console, Merchant Center, dữ liệu đơn hàng, liên kết ngoài hoặc lịch sử thứ hạng của hai bên. Không thể xác định nguyên nhân xếp hạng của Early Morning hay cam kết một vị trí cụ thể.
