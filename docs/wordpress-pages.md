# Nội dung trang và Yoast

WordPress quản lý chữ và ảnh. React giữ bố cục, liên kết, hiệu ứng và thứ bậc heading. Bản build xuất HTML và ảnh tĩnh từ snapshot đã đồng bộ. Khách truy cập tải các tệp trực tiếp từ Cloudflare.

ACF quản lý nội dung của 7 Pages. **Cài đặt → Là Vườn** quản lý nội dung dùng chung và ảnh giao diện. Yoast quản lý SEO, WooCommerce quản lý từng sản phẩm và WordPress Posts quản lý bài viết. Các nhãn thao tác, trạng thái lỗi và quy tắc thanh toán thuộc giao diện hoặc cấu hình ứng dụng.

Tại `/thanh-toan/`, giỏ và tổng tiền dùng giá lúc build từ WooCommerce → Sản phẩm. “Giao hàng dự kiến” và “Tổng tiền dự kiến” dùng mốc 500.000 ₫ từ `freeShippingThreshold`. Dòng `shipping_lines[].method_title` trong Woo ghi “Dự kiến miễn phí giao hàng” từ mốc này, dưới ngưỡng ghi “Cửa hàng sẽ gọi xác nhận phí giao hàng. Tổng tiền bên dưới chưa gồm phí giao hàng.” Phí tạm ghi bằng 0. Người bán kiểm tra và xác nhận số tiền thực tế trước khi giao. Nếu khách bỏ trống email, Worker bỏ `billing.email`. Không đổi ACF.

Tại `/thanh-toan/`, Turnstile bắt đầu xác minh khi giỏ có hàng và cấu hình cho phép đặt COD. Nếu cần thao tác, ô xác minh có thể hiện dưới nút “Đặt hàng COD” ngay khi khách đang điền thông tin. Bước `browser` chỉ đo thời gian còn phải chờ sau khi bấm. Trạng thái “Đang gửi đơn…” và hướng dẫn thử lại thuộc giao diện checkout. Không đổi WordPress, ACF hay WooCommerce. Phần nhận thư đơn mới lấy từ “Recipient(s)” của email “New order” trong WooCommerce. Số gọi và Zalo công khai lấy từ Cài đặt → Là Vườn, qua `site_phone` và `site_zalo_url`.

Tại `/thanh-toan/`, “Tiến độ đặt hàng” nằm dưới nút “Đặt hàng COD” và tự mở khi gửi. Danh sách còn bốn bước. Bỏ ba dòng `products`, `shipping`, `store` vì cửa hàng sẽ kiểm tra sau khi nhận đơn. Khi Turnstile cần người dùng thao tác, ô xác minh hiện giữa nút và danh sách. “Thời gian đặt hàng” trong biên nhận cho phép xem lại sau khi trang cuộn về đầu. Nhãn và trạng thái thuộc giao diện `OrderProgress`, dùng các key trong [order-progress.ts](../src/lib/order-progress.ts). Không thêm trường ACF, không cần nhập liệu trong WordPress.

| Key | Nguồn trạng thái |
| --- | --- |
| `form`, `browser` | Thông tin khách, giỏ hàng và Turnstile tại trình duyệt |
| `request` | Worker xác thực yêu cầu `POST /api/orders` |
| `receipt` | Tại `/thanh-toan/`, bỏ bước `create` (chờ Woo). “Kiểm tra mã tiếp nhận” dùng `accepted` và `reference` từ HTTP 202 sau khi Worker lưu D1. Hiển thị “Mã yêu cầu”, tổng tạm tính theo giá Woo đã hiển thị, hướng dẫn chờ gọi xác nhận. Mã này sẽ nằm trong metadata Woo `lavuon_reference`, không phải số đơn Woo. Không đổi ACF. |

Tại `/san-pham/[slug]/`, tên và giá trong modal mua lấy từ WooCommerce. Danh sách khối lượng trên trang và trong modal dùng `variations[].id`, `sizeLabel`, `priceVnd` và `available` từ snapshot catalog. Tình trạng mua được do biến thể WooCommerce cung cấp lúc build. Biến thể hết hàng được làm mờ, khóa chọn và có nhãn “Tạm hết hàng”. Hai CTA ở nội dung chính và thanh mua cố định mở cùng một modal khi lựa chọn còn hàng. Khi lựa chọn không thể mua, cả hai vị trí hiện “Tạm hết hàng”. Các nhãn thao tác, số lượng, tạm tính, phản hồi giới hạn và lỗi trong modal thuộc giao diện. Phản hồi thêm thành công chuyển từ dòng dưới CTA sang toast toàn site kèm nút mở giỏ hàng.

Trang 404 dùng tiêu đề “Không tìm thấy trang” và giải thích do giao diện cung cấp. CTA trong phần nội dung lấy nhãn `site_nav_home` từ **Cài đặt → Là Vườn** và dẫn về `/`. Tên website trong tiêu đề trình duyệt lấy từ `site_name`.

| Vị trí | WordPress Page ID | Chữ và thiết lập | Ảnh/video |
| --- | --- | ---: | ---: |
| `/` | 24 — Trang chủ | 50 | 19 ảnh, 1 video |
| `/ve-chung-toi/` và khối giới thiệu ở Trang chủ | 28 — Về chúng tôi | 17 | 8 |
| `/cau-chuyen/` | 31 — Câu chuyện | 36 | 7 |
| `/san-pham/` và nội dung chung trên `/san-pham/[slug]/` | 34 — Sản phẩm | 14 | 4 |
| `/lien-he/` | 37 — Liên hệ | 14 | 2 |
| `/faq/` | 40 — Câu hỏi thường gặp | 45 | 2 |
| `/cung-cap/` | 296 — Hợp tác bán sỉ | 33 | 7 |
| Toàn site | Cài đặt → Là Vườn và Yoast SEO | Các key `site_*` | Ảnh footer và wordmark ở Cài đặt → Là Vườn, ảnh chia sẻ mặc định ở Yoast |

## Chuyển thiết lập chung sang WordPress Settings

1. Chạy `pnpm export:fields`, đóng ZIP thư mục `wordpress/lavuon-site-settings` rồi cài qua **Plugins → Add Plugin → Upload Plugin**. Khi kích hoạt, plugin sao chép các thiết lập dùng chung và ID ảnh từ Page 293. CMS khác có thể chỉ định ID cũ qua filter `lavuon_legacy_site_page_id`.
2. Kiểm tra **Cài đặt → Là Vườn**, gồm các key `site_nav_*`, `site_drawer_*`, `site_footer_*`, `site_contact_*`, `site_phone`, `site_zalo_url`, `site_email`, `site_address_*`, `site_image_logo` và `site_image_footer`. Plugin giữ nguyên giá trị đã nhập sau những lần kích hoạt lại.
3. Trong **Yoast SEO → Settings**, chọn **Site basics** để chỉnh tên và tên ngắn (`site_name`, `site_short_name`) cùng ảnh chia sẻ mặc định (`site_image_share`), **Site representation** để chỉnh tên và logo doanh nghiệp. Mô tả mặc định lấy từ tagline WordPress. Tiêu đề và mô tả của từng Page, bài viết và sản phẩm lấy từ Yoast, với tiêu đề và trích đoạn gốc làm dữ liệu dự phòng trên Pages và Posts.
4. Trong **Yoast SEO → Settings → Advanced → Breadcrumbs**, chỉnh tên các mục, dấu phân cách và bật/tắt breadcrumb. Next chỉ xuất liên kết có đường dẫn tương ứng trên `lavuon.cafe`. Breadcrumb sản phẩm dùng tuyến danh mục của storefront và tên lấy từ Yoast khi có.
5. **Yoast SEO → Settings → Site features → XML sitemaps** điều khiển việc xuất `https://lavuon.cafe/sitemap.xml`. Khi WordPress cho index, các mục `noindex` từ Yoast được bỏ khỏi sitemap. Next lấy các URL có trang tĩnh thật từ storefront. Bản xuất hiện có quy tắc `noindex` toàn site ở frontend, độc lập với thao tác lưu Yoast.
6. Kiểm tra JSON `GET /wp-json/lavuon/v1/site-settings`, rồi chạy `pnpm sync:cms` với `WORDPRESS_SITE_SETTINGS=true` để yêu cầu dữ liệu từ plugin. Build và kiểm tra ảnh footer, menu, liên hệ, Yoast metadata, breadcrumb và sitemap trên bản preview Cloudflare. Sau khi xác minh production, có thể chuyển Page 293 về bản nháp để lưu lịch sử.

## Cài đặt lại nhóm field trên CMS khác

Khi dùng CMS khác hoặc cần cài lại, dùng các bước sau.

1. Tạo hoặc dùng lại Page công khai **Hợp tác bán sỉ**. Lấy ID từ `post=…` trong URL màn hình Edit.
2. Đặt `WORDPRESS_WHOLESALE_PAGE_ID` trong `.env.local` nếu CMS dùng ID khác, sau đó chạy `pnpm export:fields`. Là Vườn dùng mặc định 296. Với URL CMS khác và ID để trống, lệnh chỉ xuất các nhóm cho sáu trang chính.
3. Nhập cả `wordpress/acf-page-fields.json` và `wordpress/acf-page-images.json` qua **ACF → Tools → Import Field Groups**. Khóa của các field hiện có được giữ lại. Kiểm tra **Show in REST API** cho các nhóm mới.
4. Mở Page Hợp tác bán sỉ và lưu. Điền số điện thoại, Zalo, địa chỉ, email công khai và chọn các mục menu tại **Cài đặt → Là Vườn**. Xóa một giá trị địa chỉ hoặc email công khai ở màn hình này sẽ ẩn thông tin tương ứng ở cả footer và Liên hệ.
5. Chạy `pnpm sync:cms` để xác minh dữ liệu và cập nhật snapshot, rồi build/deploy. Nếu đổi ID, dùng cùng cấu hình khi đồng bộ và build.

## Sửa nội dung

1. Vào **Pages → chọn trang → Edit**.
2. Tìm nhóm **Coffee-shop · tên trang** ở phần Meta Boxes phía dưới editor. Sửa các field text/textarea. Nhãn có đoạn chữ hiện tại giúp tìm đúng vị trí; `h1`, `h2`, `em` chỉ vị trí hoặc phần chữ nghiêng trong giao diện.
3. Trong Yoast, sửa **SEO title**, **Meta description**, và tiêu đề/mô tả chia sẻ mạng xã hội nếu cần.
4. Bấm **Save**, rồi chạy build/deploy coffee-shop. Save ở WordPress chưa tự kích hoạt deploy.

Các phần heading có chữ nghiêng hoặc xuống dòng được chia thành nhiều field để giữ nguyên thiết kế. Field chữ chỉ nhận văn bản. Field tùy chọn cho phép để trống. Các field mới dùng giá trị mặc định khi nhóm cũ chưa trả về key. Build sẽ báo lỗi nếu thiếu field cũ, email có định dạng sai, nhóm ACF của một Page đã cấu hình chưa có dữ liệu, hoặc API lỗi.

**Trang chủ** có các field cho thanh Quyền lợi, phần Hành trình, ảnh và video hero. Nút “Hành trình của hạt” dùng `home_journey_cta` và dẫn tới trang Câu chuyện. Khối giới thiệu đầu trang đọc từ **Về chúng tôi**. Tiêu đề và mô tả `featured_*` trên WordPress hiện phục vụ trang **Câu chuyện**, còn nút sản phẩm dùng chung.

Thanh Quyền lợi cao hơn và vẫn dùng các field `home_benefit_*` ngay dưới hero. Ảnh ba túi dùng `home_image_scene_products`. Khung cảnh ngắn dần dưới 1280 px. Trên điện thoại, khung có chiều cao tối thiểu đủ chỗ cho ảnh ở kích thước cũ và câu mở đầu. Lớp chuyển sắc nối ảnh với đoạn `bag_h2_1` và `bag_p_1`, sau đó là khoảng nghỉ trước danh sách bốn sản phẩm WooCommerce.

| Trang nguồn | Key | Vị trí và cấu trúc trên `/` |
| --- | --- | --- |
| Trang chủ (24) | `hero_slogan`, `home_benefits_details`, `home_benefit_*` | Slogan là heading chính `home-title` và đặt tên cho vùng hero. Ngay dưới hero, nhãn Quyền lợi đặt trên danh sách nút và giữ tiêu đề tương ứng trong hộp chi tiết. Các dấu nhận diện khối nằm trong [quy ước DOM](component-naming.md). |
| Về chúng tôi (28) | `about_h2_7`, `about_h2_8`, `about_p_5`, `about_p_6`, `about_image_ripe_coffee_cherries` | Khối giới thiệu sau Quyền lợi đặt ảnh dọc bên trái và căn giữa cột chữ theo chiều cao ảnh. Trên màn hình hẹp, ảnh đứng trước đoạn giới thiệu. |
| Về chúng tôi (28) | `about_cta_2` | Nút “Khám phá cà phê” ở hero Trang chủ, dưới slogan, dẫn tới `/san-pham/`. Cùng key vẫn phục vụ CTA trên trang Về chúng tôi. |
| Trang chủ (24) và giao diện | `home_video_hero`, `home_image_coffee_cherry_sorting_hero_poster` | Video và poster ở hero Trang chủ. Nút góc dưới hero có tên trợ năng “Phát video” hoặc “Tạm dừng video” do giao diện quản lý. Chế độ giảm chuyển động dùng poster và chỉ phát khi khách bấm nút. |
| Trang chủ (24) | `home_journey_*`, `home_image_lam_dong_coffee_farm_panorama`, `home_image_coffee_cherry_harvest`, `home_image_sun_dried_coffee_cherries`, `home_image_journey_drinks` | Tiêu đề, lời dẫn, nút sang Câu chuyện và bốn ảnh có chú thích thuộc cùng khối Hành trình. |
| Trang chủ (24), WooCommerce | `process_*`, `bag_h2_1`, `bag_p_1`, `featured_reveallink_1`, `featured_em_3` và Store API `name`, `images`, `prices.price`, `is_in_stock`, `is_purchasable` | Sau Hành trình là Quy trình. Tiêu đề dưới cảnh ba túi dẫn vào lưới bốn sản phẩm và nút xem danh mục. Tên sản phẩm dùng Cormorant, giá dùng màu chữ phụ của hệ giao diện. Các thẻ ở lưới giới thiệu và danh mục hiện nhãn giao diện “Hết hàng” khi snapshot WooCommerce đánh dấu sản phẩm không thể đặt. |
| Trang chủ (24) | `process_p_1`, `process_p_2`, `process_h3_1`, `process_h3_2` | Hai nhãn và tiêu đề phụ trong khối Quy trình dùng Cormorant. |
| Trang chủ (24) | `bag_span_1`, `bag_span_2`, `bag_span_3`, `home_image_scene_products` | Chữ và ảnh thuộc cảnh ba túi. Bố cục giảm chuyển động đặt chữ và ảnh theo thứ tự đọc để tiêu đề không bị ảnh che. Bố cục mặc định giữ cảnh chuyển động theo cuộn. |
| Trang chủ (24) | `home_image_coffee_parchment_drying`, `home_image_coffee_harvest_bucket`, `home_image_raised_coffee_drying_beds`, `home_image_coffee_processing_stages`, `home_image_coffee_beans_winnowing`, `home_image_coffee_drying_raking` | Sáu ảnh trong khối Quy trình, gồm ảnh lớn, hai cặp ảnh và ảnh mẫu. Ảnh hiển thị khi tải xong, với chuyển động parallax theo cuộn trang. |

Các đoạn nội dung dài trên web dùng kiểu chữ của lời dẫn Hành trình, với chữ căn trái và khoảng cách dòng `1.7`. Các key và vị trí biên tập vẫn theo bảng dưới đây.

| Trang nguồn | Key | Vị trí dàn chữ |
| --- | --- | --- |
| Trang chủ (24) | `home_journey_intro`, `process_p_3`, `process_blockquote_1`, `bag_p_1`, `home_benefit_1_description`–`home_benefit_3_description` | Lời dẫn Hành trình, đoạn văn và trích dẫn trong Quy trình, đoạn dưới cảnh ba túi, nội dung hộp Quyền lợi và mô tả dưới nút mua. |
| Về chúng tôi (28), Câu chuyện (31) | `about_p_*`, `story_p_*`, `story_lede_1`, `story_lede_5` | Đoạn giới thiệu trên Trang chủ và Về chúng tôi, lời dẫn và thân bài Câu chuyện. `story_p_1` cũng dùng ở khối Cao nguyên trên trang chi tiết sản phẩm. |
| Về chúng tôi (28), Câu chuyện (31) | `about_p_1`, `about_p_3`, `about_p_4`, `story_lede_1`, `story_lede_5` | Căn giữa ba đoạn ở các khối Chậm một chút, Vị của đất lành và Mộc mạc từ hạt trên `/ve-chung-toi/`, cùng lời dẫn mở trang và lời dẫn chặng Trong Tách trên `/cau-chuyen/`. |
| Sản phẩm (34), WooCommerce | `products_p_1`, Store API `description` | Đoạn dẫn danh mục, đoạn văn và danh sách trong mô tả sản phẩm. |
| FAQ (40), Liên hệ (37) | Các key câu trả lời `faq_question_answer_*`, `contact_intro_1` | Câu trả lời trong FAQ và các accordion dùng chung, đoạn mở trang Liên hệ. |
| Hợp tác bán sỉ (296) | `wholesale_benefit_*_description`, `wholesale_step_*_description`, `wholesale_standards_intro`, `wholesale_contact_intro` | Mô tả lợi ích và quy trình, giới thiệu thông số và lời mời liên hệ. |
| Bài viết WordPress | REST API `excerpt.rendered`, `content.rendered` | Mô tả trong danh sách và nội dung bài viết. |

**Hợp tác bán sỉ** có field riêng cho hero, catalogue, bốn bước và phần liên hệ. Chọn các câu muốn hiển thị từ FAQ trong field **Hỏi đáp**. Bỏ chọn toàn bộ để ẩn phần này. Đổi câu hỏi và câu trả lời tại trang FAQ. Dùng mô tả giao hàng chung trong Quyền lợi và FAQ. Khi đồng bộ ACF cũ, build dùng nội dung mặc định mới nếu còn `{free_shipping}` hoặc ngưỡng 500.000 ₫ cũ trong ba field `home_benefit_2_title`, `home_benefit_2_description` và `faq_question_answer_26`. Ngưỡng hiện hành hiển thị qua giỏ hàng và checkout. Tên, giá, thuộc tính, tình trạng bán và ảnh theo sản phẩm sửa trong WooCommerce.

| Trang nguồn | Key | Vị trí trên `/cung-cap/` |
| --- | --- | --- |
| Hợp tác bán sỉ (296) | `wholesale_catalogue_cta`, `wholesale_catalogue_title`, `wholesale_catalogue_quote`, `wholesale_contact_cta` | Nút trong hero dẫn tới danh mục và giá theo báo giá. Mặc định cũ “Xem bảng giá sỉ” và “Catalogue và bảng giá sỉ” hiển thị với nhãn danh mục sỉ. Giá trị đã biên tập riêng tiếp tục dùng từ ACF. Nút báo giá ở từng dòng và cuối trang dẫn tới khối tư vấn tại `/lien-he/#footer-consultation-title`. Liên kết mỗi dòng mang nhóm hạt để prefill bối cảnh tư vấn. |
| Hợp tác bán sỉ (296) | `wholesale_benefits_title`, `wholesale_benefit_1_title` đến `wholesale_benefit_4_title` và các key `_description` tương ứng | “Vì sao hợp tác cùng Là Vườn?” ngay trước Quy trình. Bốn hàng có ảnh vuông và phần chữ đổi bên qua từng hàng trên desktop. Trên mobile, ảnh nằm trên phần chữ. |
| Câu chuyện (31), Sản phẩm (34), Hợp tác bán sỉ (296) | `story_image_lam_dong_coffee_farm`, `story_image_coffee_roast_levels`, `products_image_coffee_drinks_assortment`, `wholesale_image_benefit_4` | Bốn ảnh của khối lợi ích theo thứ tự. Ảnh thứ tư dùng bản studio trong Media Library. Alt lấy từ Media Library hoặc mô tả mặc định của giao diện. |
| Hợp tác bán sỉ (296) | `wholesale_process_title`, `wholesale_step_*`, `wholesale_image_step_1` đến `wholesale_image_step_4` | “Quy trình hợp tác” trên nền nâu đậm, với bốn thẻ có nền nâu sáng hơn và không có viền. Tiêu đề và hàng bước tách nhau bằng khoảng trống lớn hơn trên desktop. Ảnh nằm giữa mỗi bước và rộng bằng một nửa nội dung, tối đa `9rem`. |
| Hợp tác bán sỉ (296) và WooCommerce | `wholesale_standards_title`, `wholesale_standards_intro`; các thuộc tính `Xuất xứ`, `Giống`, `Sơ chế`, `Độ cao`, `Mức rang`, `Khối lượng` | “Thông tin từng dòng hạt” ngay sau Quy trình và trước FAQ. Tiêu đề và giới thiệu nằm trên danh sách thông số có đường kẻ ngang, chia hai cột trên desktop và một cột trên mobile. Khách có thể đối chiếu các mục này trên từng trang sản phẩm. |

CMS chưa có các key mới của khối lợi ích và thông tin hạt sẽ dùng nội dung mặc định trong manifest. Nhập lại nhóm **Coffee-shop · Hợp tác bán sỉ** từ `wordpress/acf-page-fields.json` để biên tập các field mới trên Page 296.

**Footer toàn site** lấy nội dung từ **Cài đặt → Là Vườn**. Cột Khám phá lấy các mục menu chính từ `site_nav_order`. “Điều hướng” (`site_footer_navigation`) xếp `site_nav_home`, `site_nav_faq` và `site_nav_contact` thành một danh sách dọc trên mọi màn hình. Khối “Liên hệ” (`site_footer_contact`) ngay dưới Điều hướng dùng số điện thoại, Zalo, email và địa chỉ dùng chung. Các nhãn cột dùng Lexend Deca 400. Các liên kết Khám phá và tiêu đề tư vấn `site_contact_title` dùng Cormorant.

**Điều hướng chính trong menu bên trái** dùng Cormorant cho các liên kết do `site_nav_order` chọn. Nhãn lấy từ `site_nav_about`, `site_nav_story`, `site_nav_products` và `site_nav_wholesale` trong Cài đặt → Là Vườn.

Drawer hiển thị FAQ một lần trong điều hướng chính bằng `site_nav_faq`, cùng nhãn tiếng Việt với footer. `site_nav_faq_short` vẫn được đọc từ snapshot cũ để tương thích. Nếu `site_nav_order` có Sản phẩm, drawer dùng duy nhất liên kết đó với nhãn `site_nav_products`. Khi Sản phẩm không có trong điều hướng chính, nhóm Khám phá dùng `site_drawer_products` để giữ đường vào danh mục.

Thẻ bán lẻ trên Trang chủ (24), Câu chuyện (31), danh mục Sản phẩm (34) và kệ trước “Cao nguyên” trên chi tiết đọc chung `name`, `images[].src`, `images[].alt`, `prices.price`, thuộc tính `Khối lượng`, badge và tình trạng bán WooCommerce. Khối lượng đứng ở góc dưới ảnh, badge ở góc trên, tên và giá hoặc “Hết hàng” nằm dưới ảnh. Toàn bộ thẻ dẫn đến chi tiết. Thay đổi vị trí và vùng bấm áp dụng ở frontend với các field hiện có.

Ở cột phải, tiêu đề “Cùng Vườn chọn hạt phù hợp.” dùng `site_contact_title` và có liên kết nội bộ `#footer-consultation-title`. Biểu mẫu dùng `site_contact_name`, `site_contact_phone`, `site_contact_submit` và các field lời nhắn Zalo `site_contact_message_*`, `site_contact_draft_hint`, `site_contact_copy`, `site_contact_copied`, `site_contact_copy_manual`, `site_contact_zalo` từ Cài đặt Là Vườn (trước đây Page 293). Khi có endpoint, nhãn gửi lấy từ `site_contact_submit`. Ở chế độ soạn nháp, nút “Soạn tin nhắn Zalo” dùng nhãn giao diện và `site_contact_draft_hint` báo trước bước sao chép rồi gửi. Nếu đi từ một dòng trong danh mục bán sỉ, nháp có thêm tên nhóm hạt đã chọn. Hai field `site_contact_description` và `site_contact_call` vẫn lưu nội dung cũ trong ACF. Bố cục dùng mặc định từ manifest khi CMS cũ thiếu key.

**Thông tin liên hệ dùng chung** sửa ở [Cài đặt → Là Vườn](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings). `site_phone` cấp số hiện trên menu, footer và trang Liên hệ. `site_zalo_url` cấp link cho những vị trí đó, form và trang Hợp tác bán sỉ. Để trống link này thì dùng số điện thoại. `site_email` và `site_address_1` đến `site_address_3` dùng ở Liên hệ và footer. Email riêng theo đầu mối dùng `contact_email_2` đến `contact_email_4` ở Page Liên hệ. Dữ liệu mẫu Lorem Ipsum và email `@example.com`, `@example.net`, `@example.org` không hiển thị. Build của CMS cũ chưa cấu hình Page Thông tin website vẫn có thể đọc email và địa chỉ từ key cũ của Page Liên hệ.

**Địa chỉ giao hàng ở `/thanh-toan/`** lấy danh mục tỉnh và xã/phường/đặc khu từ [Địa Chỉ Việt](https://diachiviet.com/du-lieu-mo/). Giao diện hiển thị “Thông tin giao hàng” trên biểu mẫu, yêu cầu chọn tỉnh rồi phường/xã và giữ ô số nhà, tên đường. Ô tìm kiếm trong từng danh sách hỗ trợ từ khóa có dấu và không dấu. Khi không tải được danh mục, biểu mẫu cho tải lại hoặc mở trang Liên hệ. Tiêu đề, nhãn, thông báo và ghi nguồn thuộc giao diện checkout. WooCommerce lưu tên tỉnh vào `city`, tên phường/xã vào `address_2` và địa chỉ chi tiết vào `address_1`.

**Miễn phí giao hàng** dùng `home_benefit_2_title` từ Trang chủ (Page 24) ở thanh Quyền lợi. Trang chi tiết sản phẩm dùng phần mô tả `home_benefit_2_description` dưới các nút mua. Dải thông báo từng dùng tiêu đề này dưới header đã được gỡ khỏi giao diện.

Ở **Về chúng tôi** (Page 28), “Mộc mạc từ hạt, chân thành từ tâm” (`about_h2_5`, `about_h2_6`, `about_p_4`) và icon đứng trên bộ ba ảnh nguồn gốc. Ảnh giữa dùng `about_image_coffee_beans_winnowing`. “Vị của đất lành, tình của người làm” (`about_h2_3`, `about_h2_4`, `about_p_3`) đứng trên cặp ảnh kế tiếp. Khối “Chậm một chút, đậm một ngày” (`about_h2_1`, `about_h2_2`, `about_p_1`, `about_cta_1`) đứng cuối trang.

### Bố cục Câu chuyện và chi tiết sản phẩm

| Trang nguồn | Key | Vị trí hiển thị |
| --- | --- | --- |
| Sản phẩm (34) | `products_h1_1`, `products_p_1`, `products_h2_2`, `products_h2_3`, `products_li_1` đến `products_li_3`, `products_reveallink_1`, `products_image_coffee_drinks_assortment` | Phần mở và khối “Tìm hương vị của riêng bạn” trên `/san-pham/`. Khối này đứng ngay sau danh sách WooCommerce. |
| WooCommerce → Sản phẩm → từng sản phẩm | Store API `prices.price` (`priceVnd`), `name`, `images`, `is_in_stock`, `is_purchasable`, `short_description`, `variations`, `parent` và thuộc tính `Khối lượng` | Trên `/san-pham/[slug]/`, tên và ảnh lấy từ sản phẩm cha. Mục Khối lượng dưới tên dùng thuộc tính của sản phẩm đơn hoặc các biến thể thuộc chính sản phẩm đó. Khi chọn khối lượng còn hàng, giá một gói cập nhật cạnh quy cách và trên nút của thanh mua khi cuộn. Trang chi tiết và hộp Mua ngay thao tác một gói mỗi lần. Giỏ hàng và đơn COD dùng ID biến thể đã chọn. Mô tả ngắn dùng cho SEO. Các nhãn giá và thao tác do giao diện quản lý. Xem [cách nhập biến thể và giá WooCommerce](wordpress-catalog.md#nhập-sản-phẩm-trong-woocommerce). |
| WooCommerce | Thuộc tính Xuất xứ, Sơ chế, Giống, Độ cao, Mức rang, Khối lượng | Bảng thuộc tính hiển thị dưới ghi chú mua hàng, ngay trước “Thông tin”. Dòng khối lượng liệt kê các quy cách của sản phẩm đang xem. |
| Giao diện trang `/san-pham/[slug]/` | Heading `product-information-title` | Tiêu đề trên phần mô tả và accordion là “Thông tin”. Câu trả lời trong accordion dùng chiều rộng của phần thông tin và căn theo nhãn tiêu đề. Dòng tiêu đề trước bảng thuộc tính đã được bỏ. |
| Sản phẩm (34) và WooCommerce | `products_returns_title` và Mô tả sản phẩm (Store API `description`) | Mô tả chính, gồm nội dung định dạng và ảnh từ Media Library, hiển thị sau bảng thông số và phía trên accordion. Nhãn “Đổi trả và hỗ trợ” dùng giá trị mặc định nếu CMS cũ chưa có key. |
| FAQ (40) và Trang chủ (24) | `faq_title_4`, `home_benefit_2_description`, `home_benefit_3_title`, `home_benefit_3_description` | Hai mục có biểu tượng nằm giữa nút mua và bảng thông số, cách đều hai phần theo chiều dọc. Mục giao nhận dùng tiêu đề FAQ và mô tả giao hàng chung của Trang chủ. Mục thanh toán khi nhận hàng dùng tiêu đề và mô tả từ Trang chủ. |
| Sản phẩm (34), Trang chủ (24), Cài đặt Là Vườn, Yoast và WooCommerce | `products_h2_2`, `products_h2_3`, `featured_reveallink_1`, `featured_em_3`, `site_nav_products`, Store API `name`, `images`, `prices.price` và thuộc tính `Khối lượng` | Breadcrumb nằm ngay trên tên và thẳng hàng với cột tên sản phẩm. Liên kết về danh mục dùng `site_nav_products`, nhãn Trang chủ, nhãn mục hiện tại và dấu phân cách ưu tiên Yoast. Trước “Cao nguyên”, trang chi tiết dùng lại bốn thẻ sản phẩm của Trang chủ, căn trái, với CTA về danh mục dùng hai key `featured_*`. Tên, ảnh, khối lượng và giá của thẻ lấy từ WooCommerce. |
| FAQ (40), Trang chủ (24) và Cài đặt Là Vườn | `faq_title_3`, `faq_question_answer_18`, `faq_title_4`, `faq_question_answer_26`, `home_benefit_3_description`, `faq_question_answer_30`, `site_nav_contact` | Các mục mở rộng trong khối “Thông tin” ở trang chi tiết sản phẩm dùng chung nội dung bảo quản, giao hàng, thanh toán COD và hướng dẫn liên hệ khi hàng có vấn đề. Hàng tiêu đề có đệm `1rem`, với dấu cộng hoặc trừ đứng ngay trước nhãn. Nội dung giao hàng dẫn khách đến checkout để xem mức phí hiện hành. |
| WooCommerce → Sản phẩm → từng sản phẩm và Sản phẩm (34) | Store API `images[].src`, `images[].alt`, cùng `products_gallery_title`, `products_image_coffee_cherry_harvest`, `products_image_sun_dried_coffee_cherries` | Đầu trang `/san-pham/[slug]/` dùng ảnh đại diện và album WooCommerce. Từ 64rem, bộ ảnh bắt đầu cùng mốc trên với thông tin rồi ghim theo cuộn. Các ảnh nhỏ nằm cạnh khung ảnh. Khi album chỉ có ảnh đại diện, hai ảnh thu hái và phơi từ ACF được dùng làm ảnh minh họa. Tên bộ ảnh lấy từ `products_gallery_title`. Sửa ảnh riêng từng sản phẩm trong mục **Album ảnh sản phẩm** của WooCommerce, rồi build lại. |
| Sản phẩm (34) và Câu chuyện (31) | `products_origin_title`, `products_story_cta`, `products_drying_caption`, `products_harvest_caption`, `story_p_1` | “Cao nguyên”, nút sang Câu chuyện và hai chú thích ảnh trên `/san-pham/[slug]/`. Ảnh dùng `products_image_coffee_cherry_harvest` và `products_image_sun_dried_coffee_cherries`. Đoạn giới thiệu Cao nguyên dùng chung nội dung Gieo trồng từ trang Câu chuyện. |
| Câu chuyện (31) | `story_chapter_1`, `story_h1_*`, `story_em_1`, `story_eyebrow_1`, `story_lede_1`, `story_image_lam_dong_coffee_farm` | Phần mở căn giữa với biểu tượng Là Vườn dùng chung. Một ảnh vùng trồng tỷ lệ 3:1 nằm dưới phần chữ, tràn mép trên màn hình hẹp và chừa lề nhỏ trên desktop. Ảnh này có hiệu ứng mở khi xuất hiện. Alt lấy từ Media Library hoặc mô tả mặc định “Vùng trồng cà phê trên cao nguyên”. |
| Câu chuyện (31) | `story_eyebrow_2`, `story_h2_1`, `story_em_2`, `story_lede_2`, `story_p_1`, `story_strong_1`, `story_span_1`, `story_image_lam_dong_coffee_farm_panorama` | Chặng Gieo trồng đặt ảnh cạnh nội dung. Số năm nằm cuối khối chữ. |
| Câu chuyện (31) | `story_eyebrow_3`, `story_h2_2`, `story_em_3`, `story_lede_3`, `story_p_2`, `story_strong_2`, `story_span_2`, `story_image_coffee_harvest_bucket` | Chặng Thu hái với ảnh nằm trên nội dung. Số ngày nằm cuối khối chữ. |
| Câu chuyện (31) | `story_eyebrow_4`, `story_h2_3`, `story_em_4`, `story_p_3`, `story_p_4`, `story_image_coffee_drying_beds_aerial` | Chặng Sơ chế cạnh Thu hái trên desktop và tiếp nối trên màn hình hẹp. |
| Câu chuyện (31) | `story_eyebrow_5`, `story_h2_4`, `story_h2_5`, `story_em_5`, `story_lede_4`, `story_p_5`, `story_image_coffee_roast_levels` | Chặng Rang & Pha trên nền màu đất nhạt, chữ và ảnh đặt cạnh nhau trên desktop. |
| Câu chuyện (31) | `story_eyebrow_6`, `story_h2_6`, `story_em_6`, `story_lede_5`, `story_brewingnote_1`, `story_image_coffee_drinks_assortment` | Chặng Trong Tách dùng chữ căn giữa trên ảnh ngang, chú thích dưới ảnh, rồi đến cụm sản phẩm. |

Các chặng Câu chuyện cuộn theo luồng trang. Sáu ảnh kể chuyện dịch nhẹ trong khung theo vị trí cuộn. Bỏ các số trang trí 00–05 từng được khai báo trong React. Alt vẫn ưu tiên Media Library, với mô tả mặc định theo ảnh trong React. Bố cục sử dụng các field hiện có, vì vậy không cần thao tác trên ACF hoặc WooCommerce.

Tiêu đề dùng chữ đứng, ghép cả phần chữ từ `story_em_*` của Page 31. Cụm sản phẩm cuối trang dùng chữ đứng cho `featured_p_1`, `featured_em_1`, `featured_em_2` và `featured_em_3` từ Trang chủ (24).

Ô “Chọn tất cả” ghim ở đầu vùng cuộn của giỏ hàng và dùng nhãn có sẵn trong frontend. Ô chọn từng sản phẩm hiển thị cạnh ảnh. Tên trợ năng của ô lấy tên và dung lượng từ WooCommerce. Chữ “Chọn thanh toán” từng hiển thị trong frontend không có field ACF.

Ở cột tổng kết bên phải giỏ hàng, đã bỏ câu “Đơn hàng được miễn phí giao hàng.” khi tổng tiền đã chọn đạt ngưỡng. Câu này thuộc frontend. Mức miễn phí vẫn lấy từ quy tắc đặt hàng.

### Field đã ngừng dùng trên giao diện

| Trang nguồn | Key | Vị trí cũ |
| --- | --- | --- |
| Trang chủ (24) | `home_benefits_label` | Dòng “Quyền lợi khi mua trực tiếp:” trên thanh Quyền lợi. Tiêu đề hộp nội dung vẫn dùng `home_benefits_details`. |
| Trang chủ (24) | `bag_reveallink_1`, `origin_*`, `slides_title_*` | Nút cũ của cảnh ba túi, lời dẫn bản đồ và nhãn slideshow đang tắt. |
| Về chúng tôi (28) | `about_eyebrow_4` | Dòng “Mang một chút Vườn về nhà” ở khối Giới thiệu trên Trang chủ. |
| Về chúng tôi (28) | `about_eyebrow_1`, `about_eyebrow_2`, `about_eyebrow_3` | Chữ nhỏ ở hero, đoạn “Là Vườn — một lời nhắc sống chậm” và dòng “Từ vùng đất, đến từng tách nhỏ”. |
| Về chúng tôi (28) | `about_p_2` | Đoạn “Một khu vườn cần nắng, cần mưa và cần thời gian…”. Vị trí này dùng divider trang trí chung với Trang chủ. |
| Về chúng tôi (28) | `about_cta_3`, `about_image_lam_dong_coffee_farm_panorama` | Nút “Trò chuyện cùng Là Vườn” và ảnh toàn cảnh tràn ngang ngay trước khối “Hẹn nhau một tách”. |
| Về chúng tôi (28) | `about_h2_9`, `about_p_7` | Tiêu đề và đoạn văn của “Hẹn nhau một tách”, được thay bằng khối “Chậm một chút, đậm một ngày”. |
| Về chúng tôi (28) | `about_image_coffee_cherry_harvest`, `about_image_lam_dong_coffee_farm`, `about_image_coffee_parchment_drying` | Các ảnh nổi quanh “Chậm một chút, đậm một ngày”. |
| Câu chuyện (31) | `story_coordinates_1`, `story_image_ripe_coffee_cherries`, `story_image_coffee_drying_raking`, `story_processlist_1`, `story_roastnote_1` | Tọa độ, hai ảnh phụ phần mở và ghi chú cuối hai chặng. |
| Sản phẩm (34) | `products_h2_1`, `products_title_1` đến `products_title_4`, `products_textlink_1`, `products_image_lam_dong_coffee_farm_panorama`, `products_image_coffee_parchment_drying` | Cặp ảnh và khối Hành trình đã bỏ giữa danh sách sản phẩm và “Tìm hương vị của riêng bạn”. Hai ảnh thu hái và phơi vẫn dùng trên trang chi tiết. |
| Sản phẩm (34) | `products_details_title`, `products_info_title` | Hai tiêu đề “Về sản phẩm” và “Chi tiết sản phẩm” đã bỏ trên trang chi tiết. |
| Liên hệ (37) | `contact_email_1`, `contact_address_1` đến `contact_address_3` | Bản sao địa chỉ và email chung trước khi chuyển nguồn về Page 293. |
| Thông tin website (293) | `site_contact_prepare` | Nhãn “Soạn tin nhắn Zalo”, nay dùng chung `site_contact_submit`. |

Các key trong bảng đã được bỏ khỏi manifest và file xuất ACF. Bản build bỏ qua field cũ WordPress còn trả về, ngoại trừ đường đọc địa chỉ và email cho CMS chưa cấu hình Page Thông tin website.

Ba field ảnh dùng chung vẫn hoạt động. `about_image_coffee_harvest_bucket` còn dùng trong bộ ảnh nguồn gốc, `about_image_coffee_drinks_assortment` còn dùng làm nền hero trang Về chúng tôi và `about_image_ripe_coffee_cherries` còn hiển thị trên Trang chủ.

## Sửa ảnh

1. Mở **Pages → Edit → Meta Boxes → Coffee-shop · Ảnh và video · tên trang**.
2. Chọn **Add Image** hoặc sửa ảnh đang có; tải file hoặc chọn từ Media Library. Để trống dùng ảnh mặc định trong code.
3. **Save**, chạy `pnpm sync:cms` và đưa snapshot mới vào bản phát hành Cloudflare.

Trang chủ có ảnh cảnh ba túi/phin, ảnh chờ video, ảnh nội dung và ba lớp hạt desktop/mobile. Ảnh dưới footer và wordmark header có ô riêng ở **Cài đặt → Là Vườn**. Ảnh chia sẻ mặc định lấy từ Yoast. Liên hệ và FAQ có ảnh đầu trang tùy chọn. Mỗi trang có ô ảnh chia sẻ riêng. Với ảnh mang nội dung, điền **Alt Text** trong Media Library trước khi lưu. Với ảnh nền dùng để trang trí, frontend dùng alt rỗng.

Ảnh cảnh túi (`home_image_scene_products`) dùng bản WebP nền trong suốt trong Media Library, giữ mặt bàn và bóng đổ. Ảnh ba túi ở khối Lợi ích của Bán sỉ (`wholesale_image_benefit_4`) dùng bản studio và chỉnh riêng. Giữ tỷ lệ và khoảng trống khi thay ảnh cảnh hoặc các lớp hạt, dùng PNG/WebP nền trong suốt. Build kiểm tra attachment ID, nguồn cùng CMS, định dạng JPEG/PNG/WebP, giới hạn 10MB và 40 megapixel. Lỗi ảnh dừng build và giữ bản deploy trước.

`wordpress/page-image-fields.json` và `wordpress/page-video-fields.json` định nghĩa vị trí media. `pnpm export:fields` sinh `wordpress/acf-page-images.json`, gồm cả video. Video hero nhận MP4 tối đa 20 MB và được lưu cùng bản build. Dùng H.264 để tương thích trình duyệt; ảnh poster vẫn hiển thị trước khi video phát.

## Tạm ngưng lập chỉ mục

Frontend đang đặt `noindex, nofollow` trong metadata và `public/_headers`; robots.txt cho crawler đọc các chỉ thị đó nhưng không quảng bá sitemap. WordPress đã bật **Settings → Reading → Discourage search engines**. Khi mở index lại, cần đổi cả metadata/headers và thiết lập WordPress, rồi rebuild/deploy. Không dùng robots.txt Disallow toàn site thay cho noindex vì crawler sẽ không đọc được chỉ thị loại khỏi kết quả tìm kiếm.

## Cấu hình

- `wordpress/page-fields.json`: Page ID hoặc tên biến môi trường, đường dẫn frontend, tên field và nội dung ban đầu. Đổi slug WordPress không ảnh hưởng đường dẫn frontend. Khi tạo lại Page, cập nhật ID trong cấu hình tương ứng.
- `pnpm export:fields`: sinh `wordpress/acf-page-fields.json`; nhập qua **ACF → Tools → Import Field Groups**. Mỗi nhóm chỉ áp dụng cho đúng Page và bật **Show in REST API**. File chỉ định nghĩa field/default, không ghi đè nội dung đã lưu.
- Dùng ACF miễn phí từ nhà phát triển chính thức và Yoast SEO; không cần repeater hoặc page builder. Sau khi nhập nhóm field, mở từng Page và Save một lần để lưu các giá trị mặc định.
- API cùng `WOOCOMMERCE_API_BASE_URL`, mặc định `https://lavuon.cu.ma/index.php/wp-json/`. Không cần khóa WooCommerce hoặc tài khoản quản trị trong build.
- `pnpm sync:cms` bắt buộc đọc WordPress và tải đủ ảnh trước khi cập nhật snapshot chung. Khi đổi nội dung hoặc sản phẩm, chạy lệnh này và đưa `wordpress/storefront-snapshot.json.gz` cùng các tệp sinh mới trong `src/data` vào lần phát hành.
- `pnpm dev` và `pnpm build` ở local thử lấy dữ liệu mới trước. Khi API trả `403`, timeout hoặc host tạm thời không truy cập được, lệnh thông báo và dùng bản dự phòng của cùng nguồn WordPress. Dữ liệu API sai schema vẫn làm lệnh dừng.
- Cloudflare Workers Builds dùng snapshot từ repo theo mặc định. Có thể đặt `CMS_BUILD_SOURCE=live` khi môi trường build truy cập ổn định được WordPress. `CMS_BUILD_SOURCE=snapshot` dùng cùng hành vi ở local. Snapshot storefront gồm Pages, Yoast, danh mục WooCommerce và các ảnh/video đã tải. API cho phần blog tùy chọn có cấu hình riêng.

Yoast cung cấp tiêu đề, mô tả SEO, Open Graph, X Cards, giới hạn bản xem trước của robots, ngày xuất bản/cập nhật, breadcrumb và loại trang trong schema. Next dùng canonical do Yoast đặt nếu URL thuộc miền công khai. Next giữ ngôn ngữ của storefront khi locale WordPress khác ngôn ngữ đang hiển thị. Ảnh chia sẻ riêng ưu tiên ảnh chọn trong Yoast, sau đó dùng ảnh ACF, ảnh WooCommerce hoặc ảnh đại diện bài viết tương ứng. Schema `WebSite`, `Organization`, `WebPage` và `BreadcrumbList` dùng đường dẫn storefront. Những URL quản trị và đối tượng nội bộ trong graph của Yoast chỉ phục vụ WordPress.

Chạy `pnpm test:pages`, `pnpm test:cms-export`, `pnpm build` và `pnpm check:static`. Bài kiểm tra export chạy trong bản sao tách biệt dưới `output/`. Chỉ phát hành bản build đã kiểm tra với nguồn CMS hoặc snapshot đã chọn.

## Đối chiếu nội dung COD và liên hệ · 17/12/2026 · production

| Vị trí | Trang nguồn và key | Thay đổi và thao tác quản trị |
| --- | --- | --- |
| Giỏ và `/thanh-toan/` | WooCommerce → Sản phẩm, Store API `id` → `wooId`, `slug`, `variations[].id`, thuộc tính Khối lượng, `prices.price`, `is_in_stock`, `is_purchasable` | Đồng bộ catalog khi đổi giá, quy cách hoặc trạng thái sản phẩm. Người bán kiểm tra giá và tồn kho khi xử lý yêu cầu trong Woo. |
| Phí, ngưỡng và trạng thái nhận đơn | `GET /api/checkout-config`, `freeShippingThreshold`, `CHECKOUT_PAUSED` | Worker trả phí dự kiến và công tắc nhận yêu cầu. Người bán đối chiếu WooCommerce → Cài đặt → Giao hàng, COD, tiền tệ và thuế khi xử lý đơn. |
| Lỗi form, biên nhận và giỏ đã đổi | `OrderForm`, `CheckoutPage`, `POST /api/orders`, `reference_conflict` | Tại `/thanh-toan/`, nếu mất phản hồi giữ giỏ và mã. Nút “Gửi lại cùng mã” chỉ gửi dữ liệu khớp dấu kiểm tra đã lưu. Nếu khác thông tin, mã cũ hoặc xung đột 409, liên hệ kiểm tra đơn. Giữ thao tác “Tôi đã đối soát với cửa hàng”. Các nhãn thuộc frontend, không thêm trường ACF. |
| Zalo sau khi tiếp nhận | `order_notifications`, Bot của chủ cửa hàng, ZBS OA `customer_name`, `order_code` | Tin chỉ báo đã nhận yêu cầu COD. Tạo mẫu ZBS được duyệt theo hai tham số này trước khi bật. Không dùng `site_zalo_url` của trang Liên hệ để xác định người nhận. Không chỉnh WordPress. |
| Form tư vấn ở footer | Trang cấu hình chung, `site_contact_name`, `site_contact_phone`, `site_contact_submit`, `site_contact_draft_hint`, `site_contact_message_intro`, `site_contact_zalo`. Trang cung cấp có `wholesale_contact_cta` | Chỉ hiện nút gửi theo cấu hình chung khi có URL HTTPS hợp lệ. Trường hợp còn lại dùng “Soạn tin nhắn Zalo” và gợi ý bản nháp. Kiểm tra biến build theo [hướng dẫn tích hợp](integrations.md). |
| Header toàn site | Trang cấu hình chung, `site_nav_order` và nhãn điều hướng hiện có | Khi cuộn xuống, áp dụng ngưỡng 80% chiều cao khung nhìn theo [quy ước bố cục](section-layout.md). Giữ nguyên nội dung và thứ tự menu. |

Các thay đổi trên dùng dữ liệu hiện có. Không đổi manifest, JSON ACF hoặc dữ liệu WordPress đang chạy.
