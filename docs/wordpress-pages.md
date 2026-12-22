# Nội dung trang và Yoast

## Quản trị phiên bản 2

Từ 22/12/2026, plugin **Là Vườn Site Settings 2.0.0** dùng những nguồn sau. Các bảng cũ bên dưới mô tả khóa tương thích của bản dựng. Khi sửa nội dung, ưu tiên vị trí trong bảng này.

| Nơi sửa | Nguồn và khóa | Nơi sử dụng |
| --- | --- | --- |
| [Cài đặt → Là Vườn](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings) | `lavuon_site_settings` chia nhóm Liên hệ, Điều hướng, Footer và tư vấn, Khám phá Là Vườn, Thương hiệu. Giữ khóa `site_*` và ID ảnh | Menu, footer, Liên hệ, biểu mẫu, thẻ khám phá dùng chung. Sửa alt ở Media Library |
| [Quyền lợi](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings&tab=benefits) | Tám trường `home_benefit_*` và `home_benefits_*` của Page 24 chuyển vào cài đặt chung. Giữ biến `{free_shipping}` ở mục 2 | Thanh quyền lợi, hộp chi tiết, phần mua sản phẩm |
| [WooCommerce → Phí giao hàng](https://lavuon.cu.ma/wp-admin/admin.php?page=lavuon-shipping) | `lavuon_shipping_threshold` → `storefront.threshold` → `home_free_shipping_threshold`. Mức riêng cho COD xác nhận thủ công | Quyền lợi, sản phẩm, giỏ, checkout và Worker. Xem [cách đối soát đơn](cod-checkout.md#mức-miễn-phí-khi-nhận-yêu-cầu) |
| [Hỏi đáp](https://lavuon.cu.ma/wp-admin/edit.php?post_type=lavuon_faq) | Mỗi câu là một bản ghi `lavuon_faq`. Tiêu đề là câu hỏi, nội dung là câu trả lời dạng văn bản. Chọn nhóm và sửa thứ tự. Tên năm nhóm vẫn ở Page 40, `faq_title_1…5` | FAQ hiển thị các câu đã xuất bản. Cột nơi sử dụng cho biết các trang đã chọn câu đó |
| [Sản phẩm (34)](https://lavuon.cu.ma/wp-admin/post.php?post=34&action=edit) và [Hợp tác bán sỉ (296)](https://lavuon.cu.ma/wp-admin/post.php?post=296&action=edit) | Hộp **Câu hỏi hiển thị** lưu thứ tự vào `lavuon_question_selection.products` và `.wholesale`. Chọn dòng trống để bỏ, thêm vị trí khi cần | FAQ cuối trang chi tiết và bán sỉ. Hai nội dung dưới nút mua luôn đọc câu `q25` và `q29`. Không ẩn hai bản ghi bắt buộc này |
| Pages, Products, Posts | Trang chủ 24, Về chúng tôi 28, Câu chuyện 31, Sản phẩm 34, Liên hệ 37, FAQ 40, Bán sỉ 296. Chọn mục trên thanh lọc ACF để sửa chữ và media. Dùng **Tất cả** để xem lại. Giá, biến thể, mô tả và ảnh sản phẩm ở WooCommerce | Mỗi trang giữ nguyên đường dẫn. Hộp kiểm tra sản phẩm nhắc ảnh, thuộc tính, giá và tồn kho. Bài viết lưu nháp, chưa có liên kết công khai trên storefront |

Trong thư viện, `q1, q3, …, q33` tương ứng các cặp `faq_question_answer_1/2 … 33/34` từ Page 40. Câu mới dùng `post-<ID>`. Thay đổi vị trí không làm đổi mã. Danh sách ban đầu của sản phẩm gồm `q17, q25, q29`, của bán sỉ gồm `q31, q3, q9, q11`. Gỡ câu khỏi lựa chọn trước khi chuyển về nháp. Build dừng nếu thiếu câu bắt buộc hoặc còn tham chiếu chưa xuất bản. Câu phí giao hàng `faq_question_answer_26` giữ nguyên nội dung và cách đọc cũ.

### Đồng bộ và quay lại nguồn cũ

1. Trước khi chuyển một CMS khác, sao lưu database và uploads tại hosting. Chạy `node scripts/cms-inventory.mjs` để lưu bảng CSV, các phản hồi công khai và snapshot trong `output/`. Bản kiểm kê chỉ phục vụ đối chiếu. Mỗi lần lấy dữ liệu mới dùng một thư mục mới.
2. Chạy `pnpm export:fields` để xuất hai JSON ACF, `fields.json` và `layout.json` của plugin. Đóng gói cả thư mục `wordpress/lavuon-site-settings`. Kiểm tra ID bảy Page trong layout trước khi cài. Với CMS hiện tại, khóa ACF không đổi nên có thể giữ nguyên nhóm đã nhập.
3. Trong **Cài đặt → Là Vườn → Chuyển dữ liệu**, thao tác chuyển lần đầu lưu các trường nguồn cùng cài đặt ở `lavuon_before_v2`, đối chiếu câu hỏi và các lựa chọn trước khi bật `lavuon_content_version=2`. Các trường cũ bị ẩn trong trình sửa Page, còn nguyên trong database. Nút **Dùng lại nguồn ACF cũ** đổi nguồn đọc. Không tự chép ngược các chỉnh sửa đã thực hiện ở nguồn mới. Đối chiếu trước khi chuyển lại.
4. `GET lavuon/v1/site-settings` cung cấp `fields`, `images`, `seo`, `revision` và `storefront` phiên bản 2. Khi thiếu `storefront`, bộ đồng bộ đọc ACF trước chuyển đổi. Dùng `CMS_BUILD_SOURCE=live` với `pnpm build` để đồng bộ thật. Chế độ `snapshot` đọc bản đã lưu.
5. Giữ `WORDPRESS_BLOG_PUBLIC=false`. Chỉ bật khi chủ shop quyết định mở bài viết và có `WORDPRESS_API_BASE_URL`. Khi tắt, bước cuối xóa thư mục bài viết khỏi bản xuất và từ chối liên kết hoặc mục sitemap trỏ tới đó.

### Xem trước và phát hành

[Xuất bản website](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings&tab=publish) liệt kê các nhóm có thay đổi và 20 sự kiện gần nhất. Lưu WordPress chưa cập nhật trang tĩnh. Bản xem trước dùng nội dung đã xuất bản trong WordPress cùng các cài đặt đã lưu. Nút dựng và phát hành khóa khi thiếu kết nối.

Khi có dịch vụ triển khai, đặt `LAVUON_PREVIEW_HOOK`, `LAVUON_PREVIEW_URL` và `LAVUON_PUBLISH_HOOK` trong cấu hình máy chủ WordPress. Hai URL hook HTTPS là bí mật. Dịch vụ nhận POST chứa `target` và `revision`, cần xác thực URL, chỉ nhận đích đã định sẵn, xếp hàng tuần tự và loại yêu cầu trùng. Chạy `pnpm build` trên bản mã đã duyệt với `CMS_BUILD_SOURCE=live`, `WORDPRESS_SITE_SETTINGS=true`, `WORDPRESS_BLOG_PUBLIC=false`, `LAVUON_RELEASE_TARGET` bằng `preview` hoặc `production` và `LAVUON_RELEASE_REVISION` bằng UUID yêu cầu. Dừng khi phiên bản thay đổi hoặc build lỗi.

Chỉ phục vụ thư mục `out/` của preview trên host riêng có kiểm soát truy cập, giới hạn thời gian và cho phép WordPress đọc `/lavuon-release.json`. Không gắn Worker, API tạo đơn, D1 hay thông báo thật vào host thử. Preview có nhãn riêng, khóa checkout và bỏ sitemap. Bấm **Kiểm tra phiên bản** để đối chiếu marker trước khi phát hành. Production phải dùng cùng mã nguồn đã xem trước, triển khai Worker và giao diện cùng nhau, giữ bản trước để khôi phục và kiểm tra lại marker trên `lavuon.cafe`. Các kết nối này chưa được cấu hình.

WordPress quản lý chữ và ảnh. React giữ bố cục, liên kết, hiệu ứng và thứ bậc heading. Bản build xuất HTML và ảnh tĩnh từ snapshot đã đồng bộ. Khách truy cập tải các tệp trực tiếp từ Cloudflare.

ACF quản lý nội dung của 7 Pages. **Cài đặt → Là Vườn** quản lý nội dung dùng chung và ảnh giao diện. Yoast quản lý SEO, WooCommerce quản lý từng sản phẩm và WordPress Posts quản lý bài viết. Các nhãn thao tác, trạng thái lỗi và quy tắc thanh toán thuộc giao diện hoặc cấu hình ứng dụng.

Tại `/thanh-toan/`, “Tạm tính” cộng giá WooCommerce của các gói được chọn. “Phí giao hàng” bằng 0 khi tiền hàng đạt mức `home_free_shipping_threshold` của Trang chủ (24). Dưới mức này, cửa hàng xác nhận phí trước khi giao và “Tổng tiền” ghi rõ chưa gồm phí. Khi có phí cụ thể, tổng tiền cộng thêm khoản đó. WooCommerce lưu dòng vận chuyển với `shipping_lines[].method_title` cho biết miễn phí hay đang chờ xác nhận. Nếu khách bỏ trống email, Worker bỏ `billing.email`.

Tại `/thanh-toan/`, Turnstile bắt đầu xác minh khi giỏ có hàng và cấu hình cho phép đặt COD. Nếu cần thao tác, ô xác minh có thể hiện dưới nút “Đặt hàng” ngay khi khách đang điền thông tin. Bước `browser` chỉ đo thời gian còn phải chờ sau khi bấm. Trạng thái “Đang gửi đơn…” và hướng dẫn thử lại thuộc giao diện checkout. Không đổi WordPress, ACF hay WooCommerce. Phần nhận thư đơn mới lấy từ “Recipient(s)” của email “New order” trong WooCommerce. Số gọi và Zalo công khai lấy từ Cài đặt → Là Vườn, qua `site_phone` và `site_zalo_url`.

Tại `/thanh-toan/`, “Tiến độ đặt hàng” nằm dưới nút “Đặt hàng” và tự mở khi gửi. Danh sách còn bốn bước. Bỏ ba dòng `products`, `shipping`, `store` vì cửa hàng sẽ kiểm tra sau khi nhận đơn. Khi Turnstile cần người dùng thao tác, ô xác minh hiện giữa nút và danh sách. “Thời gian đặt hàng” trong biên nhận cho phép xem lại sau khi trang cuộn về đầu. Nhãn và trạng thái thuộc giao diện `OrderProgress`, dùng các key trong [order-progress.ts](../src/lib/order-progress.ts). Không thêm trường ACF, không cần nhập liệu trong WordPress.

| Key | Nguồn trạng thái |
| --- | --- |
| `form`, `browser` | Thông tin khách, giỏ hàng và Turnstile tại trình duyệt |
| `request` | Worker xác thực yêu cầu `POST /api/orders` |
| `receipt` | Tại `/thanh-toan/`, bỏ bước `create` (chờ Woo). “Kiểm tra mã tiếp nhận” dùng `accepted` và `reference` từ HTTP 202 sau khi Worker lưu D1. Hiển thị “Mã yêu cầu”, tổng tạm tính theo giá Woo đã hiển thị, hướng dẫn chờ gọi xác nhận. Mã này sẽ nằm trong metadata Woo `lavuon_reference`, không phải số đơn Woo. Không đổi ACF. |
| `zalo.url`, `zalo.code`, `zalo.expiresAt` | Tại `/thanh-toan/`, “Nhận xác nhận qua Zalo” nằm dưới tiền hàng tạm tính trên biên nhận khi Worker trả đủ dữ liệu Bot. “Sao chép mã”, “Mở Bot Là Vườn Coffee trên Zalo” và hướng dẫn thuộc `BuyerZaloReceipt`. Link là `ZALO_BOT_URL` của Bot riêng, giữ nguyên `site_zalo_url` cho liên hệ chung. Worker lấy số lượng từ đơn D1, chỉ báo tiền tạm tính khi khớp giá và quy cách từ danh mục WooCommerce đã build. Không đổi trang WordPress, ACF, sản phẩm hoặc plugin Woo. |

Tại `/san-pham/[slug]/`, tên và giá lấy từ WooCommerce. Chọn gói theo `variations[].id`, `sizeLabel`, `priceVnd` và `available`. Từ 896 px, cột phải căn giữa khối mua theo chiều cao còn lại dưới header và bám theo khi cuộn trong phạm vi cột ảnh. Với màn hình cao tối đa 576 px, khối mua cuộn tự nhiên để khách tiếp cận được các nút. Ảnh chính và nội dung cột trái cuộn tự nhiên. Dưới 896 px, khối mua nằm sau ảnh chính, trước thông tin hạt và cuộn cùng trang. Thêm vào giỏ hiển thị toast kèm nút “Xem giỏ hàng”. Biến thể hết hàng vẫn khóa chọn và có nhãn “Tạm hết hàng”.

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
2. Kiểm tra **Cài đặt → Là Vườn**, gồm các key `site_nav_*`, `site_drawer_*`, `site_footer_*`, `site_contact_*`, `site_phone`, `site_zalo_url`, `site_email`, `site_address_*`, `site_image_logo`, `site_image_footer`, `site_explore_*` và `site_image_explore_*`. Plugin giữ nguyên giá trị đã nhập sau những lần kích hoạt lại.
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

**Trang chủ** quản lý Hành trình, ảnh và video hero. Nút `home_journey_cta` dẫn tới trang Câu chuyện. Khối giới thiệu đầu trang đọc `about_h2_7`, `about_h2_8`, `about_p_5` và `about_p_6` từ Về chúng tôi (28). Tiêu đề `featured_*` trên WordPress phục vụ trang Câu chuyện, còn nút xem danh mục dùng chung.

Quyền lợi dưới hero và trên nút mua cùng đọc `home_benefit_*` ở Cài đặt → Là Vườn. `home_benefit_1_title` và `home_benefit_1_description` hướng dẫn chọn hạt theo cách pha. Thông tin vùng trồng nằm trên từng gói. Các giá trị cũ cùng tên ở Page 24 chỉ phục vụ CMS chưa chuyển đổi.

| Trang nguồn | Key | Vị trí và cấu trúc trên `/` |
| --- | --- | --- |
| Trang chủ (24) và Cài đặt → Là Vườn | `hero_slogan`, `home_benefits_details`, `home_benefit_*` | Slogan là heading chính `home-title` và đặt tên cho vùng hero. Ngay dưới hero, nhãn Quyền lợi đặt trên danh sách nút và giữ tiêu đề tương ứng trong hộp chi tiết. Các dấu nhận diện khối nằm trong [quy ước DOM](component-naming.md). |
| Về chúng tôi (28) | `about_h2_7`, `about_h2_8`, `about_p_5`, `about_p_6`, `about_image_ripe_coffee_cherries` | Khối giới thiệu sau Quyền lợi đặt ảnh dọc bên trái và căn giữa cột chữ theo chiều cao ảnh. Trên màn hình hẹp, ảnh đứng trước đoạn giới thiệu. |
| Về chúng tôi (28) | `about_cta_2` | Nút “Khám phá cà phê” ở hero Trang chủ, dưới slogan, dẫn tới `/san-pham/`. Nút dùng chung hiệu ứng cuộn chữ và đảo màu với “Thêm vào giỏ hàng”, giữ cỡ chữ của Trang chủ. Cùng key vẫn phục vụ CTA trên trang Về chúng tôi. Không cần đổi ACF. |
| Trang chủ (24) và giao diện | `home_video_hero`, `home_image_coffee_cherry_sorting_hero_poster` | Video và poster ở hero Trang chủ. Nút góc dưới hero có tên trợ năng “Phát video” hoặc “Tạm dừng video” do giao diện quản lý. Chế độ giảm chuyển động dùng poster và chỉ phát khi khách bấm nút. |
| Trang chủ (24) | `home_journey_*`, `home_image_lam_dong_coffee_farm_panorama`, `home_image_coffee_cherry_harvest`, `home_image_sun_dried_coffee_cherries`, `home_image_journey_drinks` | Tiêu đề, lời dẫn, nút sang Câu chuyện và bốn ảnh có chú thích thuộc cùng khối Hành trình. |
| Trang chủ (24), WooCommerce và Cài đặt → Là Vườn | `featured_reveallink_1`, `featured_em_3`, `process_*`, `bag_h2_1`, `bag_p_1`, `site_nav_wholesale` | Lưới tối đa bốn sản phẩm nằm ngay sau “Sáng nay, bạn pha gì?”, trước Hành trình. Sau Hành trình, phần `process_*` dẫn tới `/ve-chung-toi/`. `process_blockquote_1`, `process_figcaption_1`, `process_span_1` là mẹo nếm cà phê. Cảnh ba túi cuối trang dẫn chủ quán tới `/cung-cap/`. |
| Trang chủ (24) | `process_p_1`, `process_p_2`, `process_h3_1`, `process_h3_2`, `process_p_3`, `process_reveallink_1`, `process_em_3` | Nhãn, tiêu đề phụ, lời dẫn và nút tìm hiểu về Là Vườn. |
| Trang chủ (24) | `bag_span_1`, `bag_span_2`, `bag_span_3`, `home_image_scene_products` | Chữ và ảnh thuộc cảnh ba túi. Bố cục giảm chuyển động đặt chữ và ảnh theo thứ tự đọc để tiêu đề không bị ảnh che. Bố cục mặc định giữ cảnh chuyển động theo cuộn. |
| Trang chủ (24) | `home_image_coffee_parchment_drying`, `home_image_coffee_harvest_bucket`, `home_image_raised_coffee_drying_beds`, `home_image_coffee_processing_stages`, `home_image_coffee_beans_winnowing`, `home_image_coffee_drying_raking` | Sáu ảnh trong khối Quy trình, gồm ảnh lớn, hai cặp ảnh và ảnh mẫu. Ảnh hiển thị khi tải xong, với chuyển động parallax theo cuộn trang. |

Các đoạn nội dung dài trên web dùng kiểu chữ của lời dẫn Hành trình, với chữ căn trái và khoảng cách dòng `1.7`. Các key và vị trí biên tập vẫn theo bảng dưới đây.

| Trang nguồn | Key | Vị trí dàn chữ |
| --- | --- | --- |
| Trang chủ (24) và Cài đặt → Là Vườn | `home_journey_intro`, `process_p_3`, `process_blockquote_1`, `bag_p_1`, `home_benefit_1_description`–`home_benefit_3_description` | Lời dẫn Hành trình, đoạn văn và mẹo nếm trong phần Giới thiệu Là Vườn, đoạn dưới cảnh ba túi, nội dung hộp Quyền lợi và mô tả dưới nút mua. |
| Về chúng tôi (28), Câu chuyện (31) | `about_p_*`, `story_p_*`, `story_lede_1`, `story_lede_5` | Đoạn giới thiệu trên Trang chủ và Về chúng tôi, lời dẫn và thân bài Câu chuyện. `story_p_1` cũng dùng ở khối Cao nguyên trên trang chi tiết sản phẩm. |
| Về chúng tôi (28), Câu chuyện (31) | `about_p_1`, `about_p_3`, `about_p_4`, `story_lede_1`, `story_lede_5` | Căn giữa ba đoạn ở các khối Chậm một chút, Vị của đất lành và Mộc mạc từ hạt trên `/ve-chung-toi/`, cùng lời dẫn mở trang và lời dẫn chặng Trong Tách trên `/cau-chuyen/`. |
| Sản phẩm (34), WooCommerce | `products_p_1`, Store API `description` | Đoạn dẫn danh mục, đoạn văn và danh sách trong mô tả sản phẩm. |
| Hỏi đáp, Liên hệ (37) | `lavuon_faq`, `contact_h1_1`, `contact_intro_1` | Thư viện cấp câu trả lời cho FAQ và các accordion dùng chung. Mở đầu trang Liên hệ gợi ý thông tin cần gửi khi chọn hạt hoặc hỏi về đơn. |
| Hợp tác bán sỉ (296) | `wholesale_benefit_*_description`, `wholesale_step_*_description`, `wholesale_standards_intro`, `wholesale_contact_intro` | Mô tả lợi ích và quy trình, giới thiệu thông số và lời mời liên hệ. |
| Bài viết WordPress | REST API `excerpt.rendered`, `content.rendered` | Mô tả trong danh sách và nội dung bài viết. |

**Hợp tác bán sỉ** có field riêng cho hero, catalogue, bốn bước và phần liên hệ. Chọn câu trong hộp **Câu hỏi hiển thị**. Bỏ chọn toàn bộ để ẩn phần này. Đổi nội dung câu hỏi và câu trả lời trong **Hỏi đáp**. Tên, giá, thuộc tính, tình trạng bán và ảnh theo sản phẩm sửa trong WooCommerce.

| Trang nguồn | Key | Vị trí trên `/cung-cap/` |
| --- | --- | --- |
| Hợp tác bán sỉ (296) | `wholesale_catalogue_cta`, `wholesale_catalogue_title`, `wholesale_catalogue_quote`, `wholesale_quote_cta`, `wholesale_contact_cta` | Nút xem danh mục dẫn tới bảng sản phẩm. Nút báo giá ở đầu và cuối trang dẫn trực tiếp tới `/lien-he/?bao-gia=1#footer-consultation-title`. Mặc định cũ “Xem bảng giá sỉ” và “Catalogue và bảng giá sỉ” hiển thị với nhãn danh mục sỉ. Giá trị đã biên tập riêng tiếp tục dùng từ ACF. Mỗi dòng dùng khối lượng của các biến thể có thể mua từ WooCommerce. Liên kết báo giá của dòng chuyển nhóm hạt và mã sản phẩm sang biểu mẫu tư vấn. |
| Hợp tác bán sỉ (296) | `wholesale_benefits_title`, `wholesale_benefit_1_title` đến `wholesale_benefit_4_title` và các key `_description` tương ứng | Nhóm hỗ trợ chọn hạt, mức rang, mẫu thử và báo giá ngay trước Quy trình. Bốn hàng có ảnh vuông và phần chữ đổi bên qua từng hàng trên desktop. Trên mobile, ảnh nằm trên phần chữ. |
| Câu chuyện (31), Sản phẩm (34), Hợp tác bán sỉ (296) | `story_image_lam_dong_coffee_farm`, `story_image_coffee_roast_levels`, `products_image_coffee_drinks_assortment`, `wholesale_image_benefit_4` | Bốn ảnh của khối lợi ích theo thứ tự. Ảnh thứ tư dùng bản studio trong Media Library. Alt lấy từ Media Library hoặc mô tả mặc định của giao diện. |
| Hợp tác bán sỉ (296) | `wholesale_process_title`, `wholesale_step_*`, `wholesale_image_step_1` đến `wholesale_image_step_4` | “Quy trình hợp tác” trên nền nâu đậm, với bốn thẻ có nền nâu sáng hơn và không có viền. Tiêu đề và hàng bước tách nhau bằng khoảng trống lớn hơn trên desktop. Ảnh nằm giữa mỗi bước và rộng bằng một nửa nội dung, tối đa `9rem`. |
| Hợp tác bán sỉ (296) | `wholesale_standards_title`, `wholesale_standards_intro`, `wholesale_standards_item_1…4` | “Trước khi đặt lô đầu tiên” sau Quy trình và trước FAQ. Bốn câu nhắc quán hỏi lượng nhập, phí mẫu, cách báo giá và lịch giao. Bỏ trống để ẩn từng dòng. Khi bỏ trống tất cả, cả khối sẽ ẩn. |

WordPress tại `lavuon.cu.ma` đã có hai nhóm `group_coffee_products_guidance` (Page 34) và `group_coffee_wholesale_guidance` (Page 296). Cả hai trang đã lưu đủ 18 trường, đã đối chiếu qua REST API. Khi đổi gợi ý, sửa đồng thời nội dung và sản phẩm được chọn ở cùng vị trí.

Trên CMS cũ thiếu hai nhóm mới, nhập riêng [acf-page-guidance.json](../wordpress/acf-page-guidance.json) trong ACF → Tools. Tệp chỉ chứa hai nhóm bổ sung cho Page 34 và 296. Mở hai trang, kiểm tra các lựa chọn và lưu. CMS cài mới dùng [acf-page-fields.json](../wordpress/acf-page-fields.json) đã gồm cả hai nhóm. Nếu trường chưa tồn tại, bản dựng lấy mặc định từ `wordpress/page-fields.json`.

**Footer toàn site** lấy nội dung từ **Cài đặt → Là Vườn**. Cột Khám phá lấy các mục menu chính từ `site_nav_order`. “Điều hướng” (`site_footer_navigation`) xếp `site_nav_home`, `site_nav_faq` và `site_nav_contact` thành một danh sách dọc trên mọi màn hình. Nhóm địa chỉ, điện thoại, Zalo và email cách danh sách Điều hướng một khoảng 4–6 rem. Trường `site_footer_contact` chỉ đặt tên cho nhóm thông tin liên hệ qua `aria-label`. Giao diện đã bỏ tiêu đề “Liên hệ” và giữ liên kết `site_nav_contact` trong Điều hướng. Các nhãn cột dùng Lexend Deca 400. Các liên kết Khám phá và tiêu đề tư vấn `site_contact_title` dùng Cormorant.

Các nút dùng hai nền trắng và nâu đậm, đổi màu chữ và nền khi rê chuột hoặc dùng bàn phím. Nút cuối trang lấy `site_footer_cta_products` và `site_footer_cta_wholesale` trong Cài đặt → Là Vườn. Giữ nguyên nhãn và đích đến của các nút ở Trang chủ, Hợp tác bán sỉ, Khám phá, trang chi tiết, giỏ hàng, thanh toán và mẫu liên hệ. Kiểu nút và chuyển động do giao diện quản lý.

**Điều hướng chính trong menu bên trái** dùng Cormorant cho các liên kết do `site_nav_order` chọn. Nhãn lấy từ `site_nav_about`, `site_nav_story`, `site_nav_products` và `site_nav_wholesale` trong Cài đặt → Là Vườn.

Menu phụ dùng `site_drawer_cart`, `site_nav_faq` và `site_nav_contact` từ **Cài đặt → Là Vườn**. “Câu hỏi thường gặp” chỉ xuất hiện trong nhóm liên kết nhỏ. “Liên hệ” dẫn tới `/lien-he/` như ở footer, thay cho số điện thoại và “Gửi lời nhắn”. Liên kết Zalo cuối menu dùng `site_drawer_zalo`. Khi `site_nav_order` thiếu Sản phẩm, mục `site_drawer_products` bổ sung đường vào danh mục.

Thẻ bán lẻ trên Trang chủ (24), Câu chuyện (31), danh mục Sản phẩm (34) và kệ sau FAQ trên trang chi tiết đọc chung `name`, `images[].src`, `images[].alt`, `prices.price`, thuộc tính `Khối lượng`, badge và tình trạng bán WooCommerce. Góc dưới ảnh hiển thị từng khối lượng từ WooCommerce `variations[].sizeLabel`, kể cả khi hết hàng. Sản phẩm đơn dùng `sizeLabel`. Khi còn bán, thẻ hiện nhãn WooCommerce nếu có và xuất xứ, mô tả ngắn (`short_description`) và giá thấp nhất trong các gói còn mua được kèm khối lượng tương ứng. Khi có nhiều mức giá, thêm “Từ”. Khi hết hàng, vẫn hiện xuất xứ và mô tả. Chỉ làm mờ nhẹ ảnh, giữ rõ các khối lượng và nhãn “Tạm hết hàng” ở giữa thay cho nhãn quảng bá. Không lặp trạng thái hay hiển thị giá 0 ₫ dưới tên. Giá trên thẻ dùng cùng ký hiệu ₫ với chi tiết và giỏ. Giữ đơn vị g viết thường cả khi chọn gói. Toàn bộ thẻ dẫn đến chi tiết. Thay đổi vị trí và vùng bấm áp dụng ở frontend với các field hiện có.

Ở cột phải, tiêu đề “Cùng Vườn chọn hạt phù hợp.” dùng `site_contact_title` và có liên kết nội bộ `#footer-consultation-title`. Biểu mẫu dùng `site_contact_name`, `site_contact_phone`, `site_contact_submit` và các field lời nhắn Zalo `site_contact_message_*`, `site_contact_draft_hint`, `site_contact_copy`, `site_contact_copied`, `site_contact_copy_manual`, `site_contact_zalo` từ Cài đặt Là Vườn (trước đây Page 293). Khi có endpoint, nhãn gửi lấy từ `site_contact_submit`. Ở chế độ soạn nháp, nút “Soạn tin nhắn Zalo” dùng nhãn giao diện và `site_contact_draft_hint` báo trước bước sao chép rồi gửi. Từ danh mục sỉ, nháp có thêm tên sản phẩm. Từ trang chi tiết, nháp còn ghi khối lượng nếu có gói đã chọn. Hai field `site_contact_description` và `site_contact_call` vẫn lưu nội dung cũ trong ACF. Bố cục dùng mặc định từ manifest khi CMS cũ thiếu key. Khi vào từ liên kết hỏi giá hoặc mẫu, `wholesale_contact_title` và `wholesale_contact_intro` (296) mở thêm ô tùy chọn về món, dụng cụ, khu vực và lượng dùng. Nếu có endpoint, biểu mẫu gửi `request` và `needs` kèm thông tin liên hệ. Khách có thể sửa bản nháp trước khi sao chép. Mở Zalo không tự gửi tin.

Trên FAQ (40), bộ chọn `faq_label_1` ở mobile nằm dưới `faq_h1_1` và bám dưới header khi cuộn. Giữ `faq_p_1` trong ACF, không hiện nhãn lặp. Trên Liên hệ (37), giữ khối liên hệ chính và biểu mẫu tư vấn. Footer trang này ẩn nhóm `site_footer_contact` lặp số Zalo, địa chỉ và email. Các trang khác vẫn hiển thị nhóm đó.

**Thông tin liên hệ dùng chung** sửa ở [Cài đặt → Là Vườn](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings). Nhãn “Địa chỉ” dùng `contact_h2_1` của trang Liên hệ (37). Nhãn “Số điện thoại” dùng `site_contact_phone`, còn “Email” là nhãn cố định của giao diện. Ba nhãn nhỏ và nhạt hơn giá trị bên dưới. Footer hiển thị số điện thoại (`site_phone`) và liên kết “Zalo” (`site_zalo_url`) trên cùng một dòng, ngăn bằng dấu ·. Nhãn “Zalo” cố định ở footer, còn `site_drawer_zalo` dùng riêng trong menu. Khi URL trống, Zalo dùng số điện thoại. Footer và trang Liên hệ hiển thị cả dữ liệu mẫu từ `site_email` và `site_address_1` đến `site_address_3`. JSON-LD bỏ địa chỉ Lorem và email ví dụ. Các email riêng `contact_email_2` đến `contact_email_4` của Page Liên hệ vẫn ẩn nếu là địa chỉ ví dụ. CMS cũ có thể dùng các key liên hệ cũ từ Page Liên hệ.

Trên `/thanh-toan/`, cấu hình từ `GET /api/checkout-config` được ưu tiên khi tải xong. Trong lúc chờ, giao diện tính phí theo bản đồng bộ từ WordPress. Nếu tải lỗi, nút “Thử lại” nằm dưới tổng tiền và thao tác đặt hàng vẫn khóa. Đã bỏ gợi ý định dạng số điện thoại thường trực. Thay đổi giỏ, lỗi nhập liệu khi gửi, lỗi gửi thông thường và sao chép mã Zalo dùng toast. Cảnh báo cần xác nhận giá, tồn kho hoặc đối soát đơn vẫn nằm cạnh thao tác tương ứng. Các nhãn này thuộc giao diện.

**Địa chỉ giao hàng ở `/thanh-toan/`** lấy danh mục tỉnh và xã/phường/đặc khu từ [Địa Chỉ Việt](https://diachiviet.com/du-lieu-mo/). Giao diện hiển thị “Thông tin giao hàng” trên biểu mẫu, yêu cầu chọn tỉnh rồi phường/xã và giữ ô số nhà, tên đường. Ô tìm kiếm trong từng danh sách hỗ trợ từ khóa có dấu và không dấu. Khi không tải được danh mục, biểu mẫu cho tải lại hoặc mở trang Liên hệ. Tiêu đề, nhãn, thông báo và ghi nguồn thuộc giao diện checkout. WooCommerce lưu tên tỉnh vào `city`, tên phường/xã vào `address_2` và địa chỉ chi tiết vào `address_1`.

**Miễn phí giao hàng** sửa ở **WooCommerce → Phí giao hàng**. Nhập số đồng nguyên dương. Từ mức đã nhập, đơn được miễn phí. Giữ `{free_shipping}` trong `home_benefit_2_title` và `home_benefit_2_description` ở **Cài đặt → Là Vườn → Quyền lợi**. Khi dùng nguồn ACF cũ, bộ đọc lấy `home_free_shipping_threshold` ở Page 24, mặc định 500.000 ₫. Đồng bộ CMS rồi triển khai giao diện và Worker cùng nhau.

Ở **Về chúng tôi** (28), `about_h1_1/2` giới thiệu Là Vườn. `about_h2_5/6`, `about_p_4` mở bằng cách khách thường uống. `about_h2_3/4`, `about_p_3` chỉ cách đọc vùng trồng trên gói. `about_h2_1/2`, `about_p_1`, `about_cta_1` nói tới nhu cầu tại nhà và tại quán, dẫn tới Câu chuyện.

### Bố cục Câu chuyện và chi tiết sản phẩm

Mở **Cài đặt → Là Vườn → Khám phá Là Vườn** để sửa mô tả chung và ba thẻ dùng chung. Giữ lời dẫn riêng cho từng đích đến. Sau khi lưu, đồng bộ và build lại.

| Trang nguồn | Key | Vị trí hiển thị |
| --- | --- | --- |
| Sản phẩm (34) | `products_h1_1`, `products_p_1`, `products_h2_2`, `products_h2_3`, `products_li_1` đến `products_li_3`, `products_pick_1…3`, `products_reveallink_1`, `products_image_coffee_drinks_assortment` | Phần mở và khối “Tìm hương vị của riêng bạn” trên `/san-pham/`. Khối này đứng ngay sau danh sách WooCommerce. Chọn sản phẩm ứng với từng dòng, mặc định phin đen (17), sữa đá (23), pha tay (19). Để trống hoặc chọn sản phẩm ngoài danh mục thì chỉ hiện chữ. “Nhờ Vườn chọn giúp” dẫn tới `/lien-he/`. |
| WooCommerce → Sản phẩm | `name`, `short_description`, `prices.price`, `is_in_stock`, `is_purchasable`, `variations`, `parent`, thuộc tính Khối lượng | Trên `/san-pham/[slug]/`, mô tả ngắn nằm dưới tên và dùng cho SEO. Chọn khối lượng và số lượng trực tiếp trong phần đầu trang. Tạm tính (giá biến thể nhân số gói) hiển thị cỡ lớn trên Khối lượng. Bộ chỉnh số lượng nằm cạnh nút “Thêm vào giỏ hàng”. Khi thêm thành công, `ProductPurchase` dùng `ToastProvider` để báo số gói thực tế và cho phép mở giỏ qua “Xem giỏ hàng”. Cảnh báo giỏ chỉ lưu trong phiên cũng nằm trong toast. Lỗi và giới hạn số lượng vẫn ở cạnh nút mua. “Mua ngay” chuyển thẳng tới thanh toán đúng biến thể và số gói vừa chọn. Bỏ hộp xác nhận. Nhãn thao tác và thông báo giỏ dùng lại từ giao diện, không cần trường ACF mới. Khi hết hàng, trạng thái thay cho nút mua. Xem [cách nhập biến thể](wordpress-catalog.md#nhập-sản-phẩm-trong-woocommerce). Khi hết hàng, hiện liên kết “Xem tất cả cà phê” cạnh trạng thái, dùng `featured_reveallink_1` và `featured_em_3` từ Trang chủ (24) để trở về `/san-pham/`. |
| WooCommerce và Sản phẩm (34) | `images[].src`, `images[].alt`, `products_gallery_title` | Ảnh đại diện đứng đầu cột trái. Album ảnh WooCommerce xếp dọc ngay sau mô tả, theo thứ tự trong sản phẩm và không lặp ảnh đại diện. `products_gallery_title` đặt tên truy cập cho danh sách ảnh. Không cần thêm trường ACF. |
| Cài đặt Là Vườn, Hợp tác bán sỉ (296) và WooCommerce | `site_nav_wholesale`, `wholesale_contact_cta`, `wholesale_benefit_4_description`, `wholesale_benefit_3_title`, `wholesale_benefit_3_description`, nhóm hạt sản phẩm | Hai thẻ nhận báo giá và thử hạt chuyển vào hàng thứ ba “Hợp tác bán sỉ” dưới nút mua, xếp dọc trên màn hình hẹp. Nội dung dùng chung với trang bán sỉ. Chỉnh tại nguồn, không cần tạo trường mới. Form tại `/lien-he/#footer-consultation-title` nhận `hat=robusta` hoặc `hat=arabica` và thêm `mau-thu=1` cho thẻ thử hạt để soạn tin Zalo. `sp` là ID WooCommerce, `goi` là ID biến thể đang chọn. Giao diện đối chiếu catalog để lấy tên và khối lượng. Liên kết cũ chỉ có `hat` vẫn dùng được. |
| Hỏi đáp, Trang chủ (24), Sản phẩm (34) và Cài đặt Là Vườn | `faq_title_4`, `q25`, `home_benefit_3_description`, `products_returns_title`, `q29`, `site_nav_contact` | Ba hàng dưới nút mua mở lần lượt từng hàng. Đặt hàng và giao nhận giữ nguyên q25. Đổi trả dùng q29 và đường dẫn Liên hệ. Hàng thứ ba chứa hai lựa chọn bán sỉ. |
| Cài đặt → Là Vườn và Sản phẩm (34) | `home_benefit_1_title` đến `home_benefit_3_title`, các trường `_description` tương ứng, `home_benefits_details`, `home_benefits_close`, `products_promotion_note` | Danh sách ngay trên nút mua dùng chung ba quyền lợi và phần giải thích với Trang chủ. Sửa một lần ở Cài đặt → Là Vườn, đồng bộ CMS và build để cập nhật cả hai nơi. Trường `products_shipping_note` cũ không còn hiển thị. Dòng khuyến mãi riêng vẫn tùy chọn và hỗ trợ `{free_shipping}`. Ngưỡng giao hàng lấy từ WooCommerce → Phí giao hàng. |
| Sản phẩm (34) và WooCommerce | `products_specs_heading`, Xuất xứ, Sơ chế, Giống, Độ cao, Mức rang, Khối lượng | Bảng “Thông tin hạt cà phê” nằm dưới ảnh chính ở cột trái, ngay trước mô tả. Trên mobile bảng nằm sau khối mua. |
| Sản phẩm (34) và WooCommerce | `products_description_heading`, `description`, `products_image_sun_dried_coffee_cherries` | Mô tả chi tiết nằm trong cột trái ngay sau bảng thông tin hạt, trước album. Nội dung dài của các sản phẩm 17, 19, 21 và 23 lấy từ WooCommerce → Product description. Giữ mô tả ngắn bên dưới tên sản phẩm ở cột mua. Đoạn văn, trích dẫn, danh sách và ảnh dùng hết chiều rộng cột chi tiết. Giữ nguyên tỷ lệ, vị trí và alt ảnh. Hai tiêu đề thông tin hạt và mô tả dùng cùng kiểu chữ và khoảng cách. Ở Robusta (17), trường `description` có ảnh thu hoạch (Media 440) sau đoạn đầu và ảnh phơi nguyên trái (Media 453) sau đoạn thứ hai. Chỉnh ảnh và alt ngay trong Product description. Nếu cả album và mô tả đều chưa có ảnh, danh sách bên trái dùng ảnh phơi với alt từ Media Library hoặc “Cà phê được phơi sau thu hoạch”. |
| Cài đặt → Là Vườn | `site_explore_title`, `site_explore_description`, `site_explore_{about,story,wholesale}_{eyebrow,title,description,cta}`, `site_image_explore_{about,story,wholesale}` | “Khám phá Là Vườn” sau mô tả sản phẩm. Đường phân cách và hai bên nhãn liên kết trên từng thẻ dùng biểu tượng mặt trời chung `BrandMark` của giao diện. Khối này hiện ngay, chỉ các thẻ có hiệu ứng khi rê chuột hoặc nhận tiêu điểm. Ba thẻ dùng đường dẫn từ cấu hình menu tới `/ve-chung-toi/`, `/cau-chuyen/`, `/cung-cap/`. Chọn ảnh có chủ thể ở giữa cho khung 3:4 và 1:1. Alt lấy từ Media Library, ảnh trang trí để trống. |
| Câu chuyện, Sản phẩm và Hợp tác bán sỉ | `story_image_lam_dong_coffee_farm`, `products_image_coffee_cherry_harvest`, `wholesale_image_benefit_4` | Ảnh dự phòng theo thứ tự ba thẻ nếu chưa chọn ảnh riêng. |
| Hỏi đáp và hộp Câu hỏi hiển thị (34, 296) | `lavuon_question_selection.products`, `lavuon_question_selection.wholesale` | Sau ba thẻ Khám phá, chi tiết dùng q17, q13, q15. Bán sỉ dùng q31, q33. Các câu q5, q13, q23, q27, q29, q31 được cập nhật trong thư viện. Giữ nguyên q25. |
| Sản phẩm (34), Trang chủ (24), WooCommerce và Yoast | `products_h2_2`, `products_h2_3`, `featured_reveallink_1`, `featured_em_3`, `site_nav_products` | Kệ cuối trang dùng lại tối đa bốn thẻ và CTA của Trang chủ. Kệ gợi ý chỉ loại sản phẩm đang xem, giữ cả sản phẩm tạm hết hàng. Nếu hết lựa chọn, vẫn có nút xem danh mục. Đường dẫn phân cấp chỉ còn trong dữ liệu SEO nếu được bật. |
| Sản phẩm (34) và Câu chuyện (31) | `products_origin_title`, `products_story_cta`, `products_drying_caption`, `products_harvest_caption`, `story_p_1` | Đã bỏ khối “Cao nguyên” riêng trên trang chi tiết. Giữ dữ liệu cũ để tương thích khi đồng bộ. |
| Câu chuyện (31) | `story_chapter_1`, `story_h1_*`, `story_em_1`, `story_eyebrow_1`, `story_lede_1`, `story_image_lam_dong_coffee_farm` | Phần mở căn giữa với biểu tượng Là Vườn dùng chung. Một ảnh vùng trồng tỷ lệ 3:1 nằm dưới phần chữ, tràn mép trên màn hình hẹp và chừa lề nhỏ trên desktop. Ảnh này có hiệu ứng mở khi xuất hiện. Alt lấy từ Media Library hoặc mô tả mặc định “Vùng trồng cà phê trên cao nguyên”. |
| Câu chuyện (31) | `story_eyebrow_2`, `story_h2_1`, `story_em_2`, `story_lede_2`, `story_p_1`, `story_strong_1`, `story_span_1`, `story_image_lam_dong_coffee_farm_panorama` | Chặng Gieo trồng đặt ảnh cạnh nội dung. Số năm nằm cuối khối chữ. |
| Câu chuyện (31) | `story_eyebrow_3`, `story_h2_2`, `story_em_3`, `story_lede_3`, `story_p_2`, `story_strong_2`, `story_span_2`, `story_image_coffee_harvest_bucket` | Chặng Thu hái với ảnh nằm trên nội dung. Cuối khối giải thích việc hái theo độ chín. |
| Câu chuyện (31) | `story_eyebrow_4`, `story_h2_3`, `story_em_4`, `story_p_3`, `story_p_4`, `story_image_coffee_drying_beds_aerial` | Chặng Sơ chế cạnh Thu hái trên desktop và tiếp nối trên màn hình hẹp. Dùng Robusta Lâm Đồng và Arabica Cầu Đất để giải thích Natural, Washed. |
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
