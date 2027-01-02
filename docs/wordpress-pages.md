# Nội dung trang và Yoast

### Quyền đo lường trên toàn site

Liên kết “Xem chính sách bảo mật” nằm trên dòng riêng trong banner cookie.

Thanh cookie hỏi khách có đồng ý dùng Google Analytics để cải thiện trải nghiệm mua sắm và dẫn đến “Xem chính sách bảo mật”. Nút × lưu “Chỉ dùng chức năng cần thiết” và tắt đo lường. Nút “Cho phép” bật GA4. Có thể đổi lại từ footer. Nội dung và biểu tượng nằm trong `AnalyticsConsent.tsx`, không cần trường WordPress.

Giao diện quản lý thanh chọn “Chỉ dùng chức năng cần thiết” hoặc “Cho phép”, nút “Tùy chọn quyền riêng tư” dưới bản quyền footer và nội dung ở `/bao-mat/#cookie`. Các nhãn này nằm trong frontend. Biến build `NEXT_PUBLIC_GA4_MEASUREMENT_ID` bật lựa chọn trên bản chính. Quyền gửi đơn và nhận tư vấn được xử lý độc lập. Xem [hướng dẫn GA4](integrations.md#ga4).

## Quản trị phiên bản 2

Từ 22/12/2026, plugin **Là Vườn Site Settings** (bản 2.1.0 bổ sung phí cố định) dùng những nguồn sau. Các bảng cũ bên dưới mô tả khóa tương thích của bản dựng. Khi sửa nội dung, ưu tiên vị trí trong bảng này.

| Nơi sửa | Nguồn và khóa | Nơi sử dụng |
| --- | --- | --- |
| [Cài đặt → Là Vườn](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings) | `lavuon_site_settings` chia nhóm Liên hệ, Điều hướng, Footer và tư vấn, Khám phá Là Vườn, Thương hiệu. Giữ khóa `site_*` và ID ảnh | Menu, footer, Liên hệ, biểu mẫu, thẻ khám phá dùng chung. Sửa alt ở Media Library |
| [Cài đặt → Tổng quan → Biểu tượng trang web](https://lavuon.cu.ma/wp-admin/options-general.php) | Site Icon gốc của WordPress, khóa `site_icon` trong REST index. Chọn ảnh vuông PNG, JPEG hoặc WebP từ 512 × 512 px, lưu rồi đồng bộ và xuất bản lại. | Biểu tượng trên tab của mọi trang. Bản dựng tải ảnh theo ID, xuất PNG 64 × 64 theo mã băm và lưu vào snapshot. Khi bỏ chọn, website dùng mặt trời Là Vườn trong `public/images/brand/lavuon-sun.svg`, tự đổi màu theo giao diện sáng hoặc tối. Độc lập với logo header và Yoast. |
| [Quyền lợi](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings&tab=benefits) | Tám trường `home_benefit_*` và `home_benefits_*` của Page 24 chuyển vào cài đặt chung. Giữ `{free_shipping}` trong tiêu đề và cả `{free_shipping}`, `{shipping_fee}` trong mô tả mục 2 | Thanh quyền lợi, hộp chi tiết, phần mua sản phẩm |
| [WooCommerce → Phí giao hàng](https://lavuon.cu.ma/wp-admin/admin.php?page=lavuon-shipping) | `lavuon_shipping_threshold` → `storefront.threshold` → `home_free_shipping_threshold`. Từ bản 2.1.0, `lavuon_shipping_fee` → `storefront.shippingFee` → `home_shipping_fee` cho phí cố định. | Quyền lợi, sản phẩm, giỏ, checkout và Worker. Xem [cách đối soát đơn](cod-checkout.md#mức-miễn-phí-khi-nhận-yêu-cầu) |
| [WooCommerce → Thông báo Zalo](https://lavuon.cu.ma/wp-admin/admin.php?page=lavuon-zalo) | ACF Options `lavuon_zalo_owner_template`, key `field_lavuon_zalo_owner_template`. Quản trị viên sửa mẫu, xem bảng biến rồi bấm **Lưu mẫu tin**. Để trống và lưu để khôi phục mặc định. | Bot báo đơn cho chủ cửa hàng. Worker đọc mẫu khi gửi, độc lập với bản dựng giao diện. Xem [các biến](zalo-owner.md#mẫu-tin-trong-wordpress). |
| [Hỏi đáp](https://lavuon.cu.ma/wp-admin/edit.php?post_type=lavuon_faq) | Mỗi câu là một bản ghi `lavuon_faq`. Tiêu đề là câu hỏi, nội dung là câu trả lời dạng văn bản. Chọn nhóm và sửa thứ tự. Tên năm nhóm vẫn ở Page 40, `faq_title_1…5` | FAQ hiển thị các câu đã xuất bản. Cột nơi sử dụng cho biết các trang đã chọn câu đó |
| [Sản phẩm (34)](https://lavuon.cu.ma/wp-admin/post.php?post=34&action=edit) và [Hợp tác bán sỉ (296)](https://lavuon.cu.ma/wp-admin/post.php?post=296&action=edit) | Hộp **Câu hỏi hiển thị** lưu thứ tự vào `lavuon_question_selection.products` và `.wholesale`. Chọn dòng trống để bỏ, thêm vị trí khi cần | FAQ cuối trang chi tiết và bán sỉ. Hai nội dung dưới nút mua luôn đọc câu `q25` và `q29`. Không ẩn hai bản ghi bắt buộc này |
| Pages, Products | Trang chủ 24, Về chúng tôi 28, Câu chuyện 31, Sản phẩm 34, Liên hệ 37, FAQ 40, Bán sỉ 296. Chọn mục trên thanh lọc ACF để sửa chữ và media. Dùng **Tất cả** để xem lại. Giá, biến thể, mô tả và ảnh sản phẩm ở WooCommerce | Mỗi trang giữ nguyên đường dẫn. Hộp kiểm tra sản phẩm nhắc ảnh, thuộc tính, giá và tồn kho. Bài viết lưu nháp, chưa có liên kết công khai trên storefront |

Trong thư viện, `q1, q3, …, q33` tương ứng các cặp `faq_question_answer_1/2 … 33/34` từ Page 40. Câu mới dùng `post-<ID>`. Thay đổi vị trí không làm đổi mã. Danh sách ban đầu của sản phẩm gồm `q17, q25, q29`, của bán sỉ gồm `q31, q3, q9, q11`. Gỡ câu khỏi lựa chọn trước khi chuyển về nháp. Build dừng nếu thiếu câu bắt buộc hoặc còn tham chiếu chưa xuất bản. Câu phí giao hàng `faq_question_answer_26` giữ nguyên nội dung và cách đọc cũ.

### Chính sách bán hàng, bảo mật và các câu hỏi thực tế

Trong [Cài đặt → Là Vườn → Chính sách bán hàng](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings&tab=policy), plugin 2.5.0 quản lý 21 trường của `lavuon_site_settings`. Giá trị mặc định `[trống]` và chuỗi rỗng được xem là chưa có dữ liệu. Tại `/chinh-sach/` và `/bao-mat/`, giao diện liệt kê các mục chưa công bố theo từng nhóm và chỉ hiện email khi đã điền `site_policy_email`. Điền đầy đủ trước khi mở bán, kể cả việc ghi rõ mục nào không áp dụng. Email ở đây dùng cho khiếu nại, khác với email liên hệ chung. Thay cả địa chỉ và email mẫu ở tab Liên hệ.

Tại `/thanh-toan/`, dưới “Thanh toán khi nhận hàng (COD)”, chỉ hiện các mục đã điền trong `site_policy_area`, `site_policy_carrier`, `site_policy_delivery` và `site_policy_tax`. Nếu còn thiếu, hiện liên kết gọi từ `site_phone`. Nội dung gọi xác nhận thời gian và số tiền theo phần “Đặt hàng và thanh toán” tại `/chinh-sach/`. Sau khi cập nhật WordPress, đồng bộ và phát hành lại storefront. Không suy ra vùng giao hàng từ danh mục địa chỉ hay thuế từ phí vận chuyển.

| Nguồn | Key | Vị trí |
| --- | --- | --- |
| Chính sách bán hàng | `site_policy_seller`, `site_policy_representative`, `site_policy_registration`, `site_policy_address`, `site_policy_email` | Thông tin bên bán, tiếp nhận khiếu nại tại /chinh-sach/ và liên hệ về dữ liệu tại /bao-mat/. Điện thoại và Zalo vẫn lấy từ `site_phone`, `site_zalo_url`. |
| Chính sách bán hàng | `site_policy_tax`, `site_policy_limits`, `site_policy_cancellation` | Giá và thuế, điều kiện đặt hàng, sửa và hủy. Thuế được trình bày trước khi gửi và trên bản tóm tắt. Nội dung mô tả không thay đổi phép tính giá. |
| Chính sách bán hàng | `site_policy_area`, `site_policy_carrier`, `site_policy_delivery`, `site_policy_tracking`, `site_policy_inspection` | Giao và nhận hàng. Ba mục đầu xuất hiện tại checkout. Phương thức và thời gian giao còn có trên bản tóm tắt. Phí giao dùng FAQ `q25` và hai biến WooCommerce. |
| Chính sách bán hàng | `site_policy_returns`, `site_policy_return_route`, `site_policy_return_fee`, `site_policy_refund` | Điều kiện và thời hạn, cách trả hàng, người chịu chi phí, phương thức và hạn hoàn tiền. |
| Chính sách bán hàng | `site_policy_response`, `site_policy_resolution`, `site_policy_retention`, `site_policy_recipients` | Thời hạn phản hồi, xử lý theo tình huống, thời gian lưu và bên tiếp nhận dữ liệu. Đối chiếu thực tế cả Cloudflare, D1, WooCommerce, Zalo, bản sao lưu và vận chuyển. |
| Hỏi đáp | `post-561`…`post-569` trên CMS hiện tại | 9 câu mới trong 5 nhóm tại /faq/. Sửa ở Hỏi đáp sau khi nhập. Tệp `practical-faq.json` dùng để khởi tạo một lần qua Chuyển dữ liệu, không ghi đè câu đã biên tập. Giữ nguyên danh sách câu được chọn riêng cho sản phẩm và bán sỉ. |
| WooCommerce → Sản phẩm → Thuộc tính | `Thành phần`, `Hạn sử dụng`, `Hướng dẫn sử dụng`, `Bảo quản`, `Cảnh báo`, `Đơn vị chịu trách nhiệm`, `Thông tin dinh dưỡng` | Dùng tên thuộc tính như trong bảng, bật hiển thị ở sản phẩm. Thông tin hạt hiển thị các mục có dữ liệu. Đối chiếu nhãn thật cho từng sản phẩm, không suy ra từ giống hay độ rang. |

Nội dung chung về quy trình giao dịch, quyền của người mua, cookie và biểu mẫu nằm trong hai route của giao diện. Footer dẫn đến cả hai trang. FAQ và thông tin dưới nút mua dẫn đến mục tương ứng. Checkout và biểu mẫu tư vấn mở chính sách ở tab mới để giữ nội dung đang nhập. Tại /lien-he/ và footer, lời nhắn dưới nút lấy tên nút từ `site_contact_submit`. Khi bấm gửi, khách đồng ý cho Là Vườn dùng thông tin vừa nhập để liên hệ tư vấn về yêu cầu đó. Lời nhắn dẫn tới /bao-mat/ và nêu rõ thông tin này không dùng để gửi tin khuyến mãi.

Tại `/thanh-toan/`, câu dưới nút “Đặt hàng” hoặc “Gửi lại yêu cầu” thay hai ô tích, dẫn tới `/chinh-sach/` và `/bao-mat/`. Khi khách gửi đơn, frontend gửi `policyAcceptance.terms` và `policyAcceptance.privacy` cùng phiên bản chính sách. Chỉ giá trị tổng cuối cùng được in đậm màu đỏ. Không thêm trường ACF. D1 giữ dấu xác nhận cùng thời điểm tiếp nhận. WooCommerce nhận `lavuon_policy_acceptance` chứa hai giá trị và mã phiên bản. Khi sửa nội dung cố định của chính sách, tăng tiền tố phiên bản trong `src/data/sales-policy.ts` và lưu bản điều kiện tương ứng. Bản tải về là tóm tắt yêu cầu COD trước cuộc gọi xác nhận. Cần có quy trình gửi bản giao kết đã xác nhận cho khách, lưu và cho truy cập đúng hạn.

Trước khi vận hành, đối chiếu [Luật Thương mại điện tử, Điều 11–16](https://chinhphu.vn/?classid=1&docid=216503&pageid=27160&typegroupid=3), [Nghị định 248/2026/NĐ-CP, Điều 4–14 và Phụ lục I](https://chinhphu.vn/?docid=218747&pageid=27160), [Luật Bảo vệ quyền lợi người tiêu dùng, Điều 16–19 và 37–38](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/180-vbhn-vpqh.signed.pdf), [Luật Bảo vệ dữ liệu cá nhân](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/91qh.signed.pdf) và [nhãn hàng hóa thực phẩm](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/37-pl.pdf). Kiểm tra hồ sơ kinh doanh và an toàn thực phẩm theo mô hình thực tế. Thông báo nền tảng bán trực tiếp có đặt hàng tại [Cổng Dịch vụ công Quốc gia](https://dichvucong.gov.vn/), gắn biểu tượng và liên kết xác nhận chính thức sau khi được cấp. Rà soát cấu hình theo dõi phía Cloudflare và việc xử lý dữ liệu ngoài Việt Nam trước khi đưa website vào sử dụng.

### Đồng bộ và quay lại nguồn cũ

1. Trước khi chuyển một CMS khác, sao lưu database và uploads tại hosting. Chạy `node scripts/cms-inventory.mjs` để lưu bảng CSV, các phản hồi công khai và snapshot trong `output/`. Bản kiểm kê chỉ phục vụ đối chiếu. Mỗi lần lấy dữ liệu mới dùng một thư mục mới.
2. Chạy `pnpm export:fields` để xuất hai JSON ACF, `fields.json` và `layout.json` của plugin. Đóng gói cả thư mục `wordpress/lavuon-site-settings`. Kiểm tra ID bảy Page trong layout trước khi cài. Với CMS hiện tại, khóa ACF không đổi nên có thể giữ nguyên nhóm đã nhập.
3. Trong **Cài đặt → Là Vườn → Chuyển dữ liệu**, thao tác chuyển lần đầu lưu các trường nguồn cùng cài đặt ở `lavuon_before_v2`, đối chiếu câu hỏi và các lựa chọn trước khi bật `lavuon_content_version=2`. Các trường cũ bị ẩn trong trình sửa Page, còn nguyên trong database. Nút **Dùng lại nguồn ACF cũ** đổi nguồn đọc. Không tự chép ngược các chỉnh sửa đã thực hiện ở nguồn mới. Đối chiếu trước khi chuyển lại.
4. `GET lavuon/v1/site-settings` cung cấp `fields`, `images`, `seo`, `revision` và `storefront` phiên bản 2. Khi thiếu `storefront`, bộ đồng bộ đọc ACF trước chuyển đổi. Dùng `CMS_BUILD_SOURCE=live` với `pnpm build` để đồng bộ thật. Chế độ `snapshot` đọc bản đã lưu.

### Xem trước và xuất bản

Từ Là Vườn Site Settings 2.4.0, xuất bản từ WordPress cần có bản xem trước đã xác nhận. **Push Git lên nhánh production vẫn tự động deploy** nếu đã bật trigger trong Cloudflare. Việc push không đợi duyệt trong WordPress và cũng lấy nội dung CMS đã lưu mới nhất. Lưu nội dung hoặc lưu hook trong WordPress không tự gọi Cloudflare.

#### Kết nối Cloudflare

1. Trong [Workers & Pages](https://dash.cloudflare.com/), kết nối `coffee-shop` và `coffee-shop-preview` với cùng repo, cùng nhánh phát hành. Dùng nhánh đó làm production branch của từng Worker. Cấu hình lệnh trong Settings → Builds theo bảng. Giữ auto-deploy khi push cho `coffee-shop`. Lệnh cũ `node scripts/cloudflare-build.mjs production` vẫn được hỗ trợ.
2. Trên mỗi Worker, vào Settings → Builds → Deploy Hooks, tạo một hook riêng cho nhánh đã chọn theo [hướng dẫn Cloudflare](https://developers.cloudflare.com/workers/ci-cd/builds/deploy-hooks/). Không đưa URL bí mật vào Git hoặc mã frontend.
3. Trong [Cài đặt → Là Vườn → Cloudflare](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings&tab=cloudflare), nhập địa chỉ HTTPS của trang xem trước trên `*.workers.dev` hoặc tên miền con của `lavuon.cafe`, không kèm đường dẫn. Lấy địa chỉ thực từ Domains & Routes của Worker xem trước. Dán và lưu **Preview Hook**, rồi lưu riêng **Production Hook**. Địa chỉ mở website khác URL kích hoạt build.
4. Bảo vệ trang xem trước bằng Cloudflare Access và giới hạn các hostname phụ. Cho máy chủ WordPress đọc riêng đường dẫn `/lavuon-release.json` ở cả hai môi trường qua HTTPS, không chuyển hướng. Bản thử chỉ phục vụ tệp tĩnh, có nhãn xem trước, tắt checkout, bỏ sitemap và không gắn API đơn hàng, D1 hay Zalo. Giữ noindex cho cả hai.

| Worker | Build command | Deploy command |
| --- | --- | --- |
| `coffee-shop-preview` | `node scripts/cloudflare-build.mjs preview` | `pnpm exec wrangler deploy --config wrangler.preview.jsonc` |
| `coffee-shop` | `pnpm build` | `pnpm exec wrangler deploy --config wrangler.jsonc` |

#### Duyệt nội dung trong WordPress

1. Lưu nội dung, vào [Xuất bản website](https://lavuon.cu.ma/wp-admin/options-general.php?page=lavuon-site-settings&tab=publish), bấm **Dựng bản xem trước**. Sau khi Workers Builds chạy xong, bấm **Kiểm tra phiên bản** rồi **Mở bản xem trước** để duyệt.
2. Bấm **Deploy website** khi đã duyệt. WordPress đối chiếu lại bản thử trước khi gửi yêu cầu. Khi Cloudflare hoàn tất, bấm **Kiểm tra phiên bản** để xác nhận trên `lavuon.cafe`. Lịch sử lưu 20 sự kiện gần nhất. Nếu có lỗi, xem Builds trước khi gửi lại. WordPress giữ một yêu cầu chờ tối đa 30 phút cho cùng phiên bản.
3. Nếu đổi nội dung, mã nguồn hoặc cấu hình hook, hãy dựng lại bản thử. Khi chạy trên Workers Builds, cả hai môi trường lấy dữ liệu trực tiếp và dừng nếu CMS lỗi hoặc revision thay đổi giữa các lần kiểm tra. Với yêu cầu từ WordPress, Cloudflare gửi dấu nhận diện bản dựng, môi trường và commit khi đọc `lavuon/v1/site-settings`. Plugin kiểm tra yêu cầu đã ghi nhận và trả HTTP 409 khi không khớp. Git push dùng mã bản dựng độc lập.

#### Lưu hook

Tài khoản có quyền `manage_options` quản lý hook và yêu cầu deploy. Manifest `wordpress/cloudflare-fields.json` sinh nhóm ACF riêng `lavuon-site-settings/acf-cloudflare.json` qua `pnpm export:fields`. Hai khóa `lavuon_cloudflare_preview` và `lavuon_cloudflare_production` lưu bản mã Sodium, tách khỏi nội dung công khai và snapshot. Địa chỉ mở trang thử lưu tại `lavuon_cloudflare_origin`. Khóa mã hóa dẫn xuất từ `AUTH_KEY` hoặc `LAVUON_CLOUDFLARE_KEY` trên máy chủ (tối thiểu 32 byte ngẫu nhiên). Đổi khóa cần nhập lại hook. Cấu hình sẵn qua `LAVUON_PREVIEW_HOOK`, `LAVUON_PREVIEW_URL` hoặc `LAVUON_PUBLISH_HOOK` được ưu tiên. Xóa trong WordPress chỉ ngắt kết nối. Muốn thu hồi URL, xóa hook trên Cloudflare.

WordPress quản lý chữ và ảnh. React giữ bố cục, liên kết, hiệu ứng và thứ bậc heading. Bản build xuất HTML và ảnh tĩnh từ snapshot đã đồng bộ. Khách truy cập tải các tệp trực tiếp từ Cloudflare.

ACF quản lý nội dung của 7 Pages. **Cài đặt → Là Vườn** quản lý nội dung dùng chung và ảnh giao diện. Yoast quản lý SEO, WooCommerce quản lý từng sản phẩm và WordPress Posts quản lý bài viết. Các nhãn thao tác, trạng thái lỗi và quy tắc thanh toán thuộc giao diện hoặc cấu hình ứng dụng.

Tại `/thanh-toan/`, khối “Đơn hàng của bạn” có nền trắng. “Tạm tính” cộng giá WooCommerce của các gói được chọn. Dưới “Phí giao hàng”, giao diện ghi “Miễn phí giao hàng cho đơn từ …” theo `freeShippingThreshold` từ `/api/checkout-config` hoặc bản đồng bộ `home_free_shipping_threshold` khi chưa tải được cấu hình. Ẩn dòng này khi không có mức dương. Khi tiền hàng đạt ngưỡng, cột phải hiện “Miễn phí” và gạch giá gốc nếu `shippingFee` là số dương. Dưới ngưỡng, cộng phí đã biết vào tổng tiền. Nếu chưa có mức phí, hiện “Cửa hàng xác nhận” và ghi rõ tổng tiền chưa gồm phí. WooCommerce lưu dòng vận chuyển với `shipping_lines[].method_title` cho biết miễn phí hay đang chờ xác nhận. Nếu khách bỏ trống email, Worker bỏ `billing.email`.

Tại `/thanh-toan/`, Turnstile bắt đầu xác minh sau khi khách gửi biểu mẫu hợp lệ. Nếu cần thao tác, ô xác minh hiện dưới thông báo đồng ý. Bước `browser` đo thời gian xác minh. Trạng thái “Đang gửi đơn…” và hướng dẫn thử lại thuộc giao diện checkout. Không đổi WordPress, ACF hay WooCommerce. Phần nhận thư đơn mới lấy từ “Recipient(s)” của email “New order” trong WooCommerce. Số gọi và Zalo công khai lấy từ Cài đặt → Là Vườn, qua `site_phone` và `site_zalo_url`.

Tại `/thanh-toan/`, nút đặt hàng báo đang gửi trong lúc chờ. Khi hệ thống nhận đơn, trang chuyển sang biên nhận. Bảng tiến độ và thời gian từng bước đã được bỏ ở cả hai trạng thái. Ghi chú về chính sách bên dưới nút đặt hàng và nút tư vấn dùng chữ nhỏ, nghiêng.

| Key | Nguồn trạng thái |
| --- | --- |
| `receipt` | Tại `/thanh-toan/`, kiểm tra `accepted` và `reference` từ HTTP 202 sau khi Worker lưu D1. Hiển thị “Mã đơn hàng” từ `orderNumber`, tổng tạm tính và hướng dẫn chờ gọi xác nhận. Woo lưu mã này ở `_lavuon_order_number`. UUID trong `lavuon_reference` chỉ dùng đối soát nội bộ. |
| `zalo.url`, `zalo.code`, `zalo.expiresAt` | Tại `/thanh-toan/`, “Nhận xác nhận qua Zalo” nằm dưới tiền hàng tạm tính trên biên nhận khi Worker trả đủ dữ liệu Bot. “Sao chép mã”, “Mở Bot Là Vườn Coffee trên Zalo” và hướng dẫn thuộc `BuyerZaloReceipt`. Link là `ZALO_BOT_URL` của Bot riêng, giữ nguyên `site_zalo_url` cho liên hệ chung. Worker lấy số lượng từ đơn D1, chỉ báo tiền tạm tính khi khớp giá và quy cách từ danh mục WooCommerce đã build. Không đổi trang WordPress, ACF, sản phẩm hoặc plugin Woo. |

Tại `/san-pham/[slug]/`, tên và giá lấy từ WooCommerce. Chọn gói theo `variations[].id`, `sizeLabel`, `priceVnd` và `available`. Từ 896 px, khối mua bên phải bắt đầu thấp hơn mép trên của ảnh chính 1.5rem. Khoảng cách này cuộn đi trước khi khối mua bám theo trong phạm vi cột ảnh. Với màn hình cao tối đa 576 px, khối mua cuộn tự nhiên để khách tiếp cận được các nút. Ảnh chính và nội dung cột trái cuộn tự nhiên. Dưới 896 px, khối mua nằm sau ảnh chính, trước thông tin hạt và cuộn cùng trang. Thêm vào giỏ hiển thị toast kèm nút “Xem giỏ hàng”. Toast toàn site có hiệu ứng vào và ra, tự ẩn sau 3 giây kể cả khi có nút thao tác. Rê chuột hoặc đặt tiêu điểm trong toast sẽ tạm dừng tự ẩn. Biến thể hết hàng vẫn khóa chọn và có nhãn “Tạm hết hàng”.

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

## Cài đặt mẫu báo đơn

Sửa manifest `wordpress/zalo-template.json`, chạy `pnpm export:fields` để tạo `wordpress/lavuon-zalo/acf-zalo.json`, rồi đóng gói và cài cả thư mục `wordpress/lavuon-zalo` với ACF đang bật. Plugin tự đăng ký nhóm cục bộ, không nhập JSON lần hai. Biến mới cần được hỗ trợ trong `worker/zalo-receipt.ts`. Giữ các khóa kết nối ở Cloudflare. Mẫu riêng không thuộc snapshot công khai. Từ bản 1.1.0, mẫu nội bộ trong WooCommerce → Thông báo Zalo dùng {customer_name}, {phone}, {email} và {address} bên dưới mã yêu cầu. Worker đọc email từ customer.email và ghi “Không cung cấp” khi khách để trống. Cần phát hành Worker hỗ trợ biến này để hiển thị đủ thông tin. Mẫu dự phòng và biên nhận cho khách không bổ sung thông tin liên hệ.

## Cài đặt lại nhóm field trên CMS khác

Khi dùng CMS khác hoặc cần cài lại, dùng các bước sau.

1. Tạo hoặc dùng lại Page công khai **Hợp tác bán sỉ**. Lấy ID từ `post=…` trong URL màn hình Edit.
2. Đặt `WORDPRESS_WHOLESALE_PAGE_ID` trong `.env.local` nếu CMS dùng ID khác, sau đó chạy `pnpm export:fields`. Là Vườn dùng mặc định 296. Với URL CMS khác và ID để trống, lệnh chỉ xuất các nhóm cho sáu trang chính.
3. Nhập cả `wordpress/acf-page-fields.json` và `wordpress/acf-page-images.json` qua **ACF → Tools → Import Field Groups**. Khóa của các field hiện có được giữ lại. Kiểm tra **Show in REST API** cho các nhóm mới.
4. Mở Page Hợp tác bán sỉ và lưu. Điền số điện thoại, Zalo, địa chỉ, email công khai và chọn các mục menu tại **Cài đặt → Là Vườn**. Xóa một giá trị địa chỉ hoặc email công khai ở màn hình này sẽ ẩn thông tin tương ứng ở cả footer và Liên hệ.
5. Chạy `pnpm sync:cms` để xác minh dữ liệu và cập nhật snapshot, rồi build/deploy. Nếu đổi ID, dùng cùng cấu hình khi đồng bộ và build.

## Sửa nội dung

Trang Hợp tác bán sỉ (296), khối `#nhan-bao-gia` chỉ hiện nút “Nhận báo giá sỉ” từ `wholesale_contact_cta` dẫn thẳng tới form báo giá. Trường `wholesale_contact_zalo` không còn hiển thị.

1. Vào **Pages → chọn trang → Edit**.
2. Tìm nhóm **Coffee-shop · tên trang** ở phần Meta Boxes phía dưới editor. Sửa các field text/textarea. Nhãn có đoạn chữ hiện tại giúp tìm đúng vị trí; `h1`, `h2`, `em` chỉ vị trí hoặc phần chữ nghiêng trong giao diện.
3. Trong Yoast, sửa **SEO title**, **Meta description**, và tiêu đề/mô tả chia sẻ mạng xã hội nếu cần.
4. Bấm **Save**, rồi chạy build/deploy coffee-shop. Save ở WordPress chưa tự kích hoạt deploy.

Các phần heading có chữ nghiêng hoặc xuống dòng được chia thành nhiều field để giữ nguyên thiết kế. Field chữ chỉ nhận văn bản. Field tùy chọn cho phép để trống. Các field mới dùng giá trị mặc định khi nhóm cũ chưa trả về key. Build sẽ báo lỗi nếu thiếu field cũ, email có định dạng sai, nhóm ACF của một Page đã cấu hình chưa có dữ liệu, hoặc API lỗi.

**Trang chủ** quản lý Hành trình, ảnh và video hero. Nút `home_journey_cta` dẫn tới trang Câu chuyện. Khối giới thiệu đầu trang đọc `about_h2_7`, `about_h2_8`, `about_p_5` và `about_p_6` từ Về chúng tôi (28). Tiêu đề `featured_*` trên WordPress phục vụ trang Câu chuyện, còn nút xem danh mục dùng chung.

Quyền lợi dưới hero và trên nút mua cùng đọc `home_benefit_*` ở Cài đặt → Là Vườn. `home_benefit_1_title` và `home_benefit_1_description` hướng dẫn chọn hạt theo cách pha. Thông tin vùng trồng nằm trên từng gói. Các giá trị cũ cùng tên ở Page 24 chỉ phục vụ CMS chưa chuyển đổi.

**Trang chủ trên điện thoại** dùng lại toàn bộ dữ liệu bên dưới. Dưới 48rem, hero thấp hơn và video không dịch chuyển theo thao tác cuộn. Dưới 30rem, ba quyền lợi `home_benefit_*` xếp thành từng hàng có nút mở chi tiết. Lưới WooCommerce giữ hai cột. Dưới 23.5rem, mỗi ảnh Hành trình nằm cạnh chú thích `home_journey_*` thay vì xếp hai ảnh cùng hàng.

Trong khối `process_*`, ảnh phơi cà phê lớn nằm cạnh hai ảnh thu hái và giàn phơi. Ba ảnh còn lại giữ nguyên thứ tự trong phần kể chuyện. Hai dòng `bag_span_1`, `bag_span_2` cuộn cùng cảnh túi cà phê, phía dưới là `bag_h2_1`, `bag_p_1` và nút `site_nav_wholesale`. Không cần thêm trường ACF hoặc nhập lại nội dung.

| Trang nguồn | Key | Vị trí và cấu trúc trên `/` |
| --- | --- | --- |
| Trang chủ (24) và Cài đặt → Là Vườn | `hero_slogan`, `home_benefits_details`, `home_benefit_*` | Slogan là heading chính `home-title` và đặt tên cho vùng hero. Ngay dưới hero, nhãn Quyền lợi đặt trên danh sách nút và giữ tiêu đề tương ứng trong hộp chi tiết. Các dấu nhận diện khối nằm trong [quy ước DOM](component-naming.md). |
| Về chúng tôi (28) | `about_h2_7`, `about_h2_8`, `about_p_5`, `about_p_6`, `about_image_ripe_coffee_cherries` | Khối giới thiệu sau Quyền lợi đặt ảnh dọc bên trái và căn giữa cột chữ theo chiều cao ảnh. Trên màn hình hẹp, ảnh đứng trước đoạn giới thiệu. |
| Về chúng tôi (28) | `about_cta_2` | Nút “Khám phá cà phê” ở hero Trang chủ, dưới slogan, dẫn tới `/san-pham/`. Nút dùng chung hiệu ứng cuộn chữ và đảo màu với “Thêm vào giỏ hàng”, giữ cỡ chữ của Trang chủ. Cùng key vẫn phục vụ CTA trên trang Về chúng tôi. Không cần đổi ACF. |
| Trang chủ (24) và giao diện | `home_video_hero`, `home_image_coffee_cherry_sorting_hero_poster` | Video và poster ở hero Trang chủ. Hero không hiển thị nút phát hoặc tạm dừng. Video tự phát khi hero trong tầm nhìn và tab đang mở. Chế độ giảm chuyển động chỉ hiển thị poster. |
| Trang chủ (24) | `home_journey_*`, `home_image_lam_dong_coffee_farm_panorama`, `home_image_coffee_cherry_harvest`, `home_image_sun_dried_coffee_cherries`, `home_image_journey_drinks` | Tiêu đề, lời dẫn, nút sang Câu chuyện và bốn ảnh có chú thích thuộc cùng khối Hành trình. |
| Trang chủ (24), WooCommerce và Cài đặt → Là Vườn | `featured_reveallink_1`, `featured_em_3`, `process_*`, `bag_h2_1`, `bag_p_1`, `site_nav_wholesale` | Lưới tối đa bốn sản phẩm nằm ngay sau “Sáng nay, bạn pha gì?”, trước Hành trình. Sau Hành trình, phần `process_*` dẫn tới `/ve-chung-toi/`. `process_blockquote_1`, `process_figcaption_1`, `process_span_1` là mẹo nếm cà phê. Cảnh ba túi cuối trang dẫn chủ quán tới `/cung-cap/`. |
| Trang chủ (24) | `process_p_1`, `process_p_2`, `process_h3_1`, `process_h3_2`, `process_p_3`, `process_reveallink_1`, `process_em_3` | Nhãn, tiêu đề phụ, lời dẫn và nút tìm hiểu về Là Vườn. |
| Trang chủ (24) | `bag_span_1`, `bag_span_2`, `home_image_scene_products` | Cảnh ba túi chỉ hiển thị hai dòng “Một quán, một gu”. Ngừng hiển thị `bag_span_3` (“riêng.”), giữ dữ liệu cũ trong WordPress. Khi giảm chuyển động, chữ nằm trên ảnh. |
| Trang chủ (24) | `home_image_beans_{back,middle,front}_{desktop,mobile}` | Ba lớp hạt chuyển động đều theo vị trí cuộn quanh ảnh túi cố định trong cảnh. Bỏ chuyển động dọc bổ sung khi hạt xuất hiện. Khi bật giảm chuyển động, các lớp hạt đứng yên. Giữ nguyên các ảnh và trường ACF. |
| Trang chủ (24) | `home_image_coffee_parchment_drying`, `home_image_coffee_harvest_bucket`, `home_image_raised_coffee_drying_beds`, `home_image_coffee_processing_stages`, `home_image_coffee_beans_winnowing`, `home_image_coffee_drying_raking` | Sáu ảnh trong khối Quy trình, gồm ảnh lớn, hai cặp ảnh và ảnh mẫu. Ảnh hiển thị khi tải xong, với chuyển động parallax theo cuộn trang. |

Các đoạn nội dung dài trên web dùng kiểu chữ của lời dẫn Hành trình, với chữ căn trái và khoảng cách dòng `1.7`. Các key và vị trí biên tập vẫn theo bảng dưới đây.

| Trang nguồn | Key | Vị trí dàn chữ |
| --- | --- | --- |
| Trang chủ (24) và Cài đặt → Là Vườn | `home_journey_intro`, `process_p_3`, `process_blockquote_1`, `bag_p_1`, `home_benefit_1_description`–`home_benefit_3_description` | Căn giữa đoạn văn và mẹo nếm trong phần Giới thiệu Là Vườn cùng đoạn dưới cảnh ba túi. Giữ nguyên lời dẫn Hành trình, nội dung hộp Quyền lợi và mô tả dưới nút mua. |
| Về chúng tôi (28), Câu chuyện (31) | `about_p_*`, `story_step_*_description`, `story_lede_1`, `story_step_brew_description` | Đoạn giới thiệu trên Trang chủ và Về chúng tôi, lời dẫn và bảy mô tả ngắn trên Câu chuyện. |
| Về chúng tôi (28), Câu chuyện (31) | `about_p_1`, `about_p_3`, `about_p_4`, `story_lede_1`, `story_step_brew_description` | Căn giữa ba đoạn ở các khối Chậm một chút, Vị của đất lành và Mộc mạc từ hạt trên `/ve-chung-toi/`, cùng lời dẫn mở trang và lời dẫn chặng Pha và thưởng thức trên `/cau-chuyen/`. |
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
| Hợp tác bán sỉ (296) | `wholesale_catalogue_title`, `wholesale_benefits_title`, `wholesale_process_title`, `wholesale_standards_title` | Họa tiết giao diện trên /cung-cap/ gồm cành vườn nét trắng và cành rủ ở đầu danh mục, nhánh nhỏ bên tiêu đề lợi ích, tán góc cạnh ảnh thứ hai, hai cành hai bên tiêu đề quy trình và tán nét nhạt dưới phần chứng chỉ. Không cần thay media trong WordPress. |
| Hợp tác bán sỉ (296) | `wholesale_process_title`, `wholesale_step_*`, `wholesale_image_step_1` đến `wholesale_image_step_4` | “Quy trình hợp tác” dùng nền chung và bốn hình minh họa hiện có. Giao diện đánh số 01–04 và nối các bước bằng mũi tên cong. Số và tiêu đề từng bước dùng màu đỏ quả cà phê `#9b211c` từ họa tiết `nhanh-nho.webp`. Mô tả giữ màu `--foreground`. Từ 62rem, bốn bước chia đều bốn cột. Bước 02 và 04 thấp hơn 01 và 03 khoảng 64–88px. Dưới 62rem, ảnh nằm trên số bước và nội dung căn giữa theo một cột. Dưới 48rem, ảnh rộng 80% khối chữ. |
| Hợp tác bán sỉ (296) | `wholesale_standards_title`, `wholesale_standards_intro`, `wholesale_standards_item_1…4` | “Chứng chỉ và danh hiệu” trên /cung-cap/ sau Quy trình và trước FAQ. Phần giới thiệu mặc định sẽ ẩn toàn khối. Thay giới thiệu và ít nhất một mục bằng thông tin đã xác minh. Dòng trống hoặc còn nguyên nội dung mẫu sẽ ẩn. |

WordPress tại `lavuon.cu.ma` đã có hai nhóm `group_coffee_products_guidance` (Page 34) và `group_coffee_wholesale_guidance` (Page 296). Cả hai trang đã lưu đủ 18 trường, đã đối chiếu qua REST API. Khi đổi gợi ý, sửa đồng thời nội dung và sản phẩm được chọn ở cùng vị trí.

Trên CMS cũ thiếu hai nhóm mới, nhập riêng [acf-page-guidance.json](../wordpress/acf-page-guidance.json) trong ACF → Tools. Tệp chỉ chứa hai nhóm bổ sung cho Page 34 và 296. Mở hai trang, kiểm tra các lựa chọn và lưu. CMS cài mới dùng [acf-page-fields.json](../wordpress/acf-page-fields.json) đã gồm cả hai nhóm. Nếu trường chưa tồn tại, bản dựng lấy mặc định từ `wordpress/page-fields.json`.

**Footer toàn site** lấy nội dung từ **Cài đặt → Là Vườn**. Cột Khám phá lấy các mục menu chính từ `site_nav_order`, sau đó đến “Liên hệ” (`site_nav_contact`, /lien-he/). “Điều hướng” (`site_footer_navigation`) gồm `site_nav_home`, `site_nav_faq`, các liên kết tra cứu và chính sách do giao diện quản lý. Danh sách này xếp hai cột dưới 48rem và một cột trên màn hình lớn hơn. Trường `site_footer_contact` đặt tên cho nhóm thông tin liên hệ qua `aria-label`. Các nhãn cột dùng Lexend Deca 400. Các liên kết Khám phá và tiêu đề tư vấn `site_contact_title` dùng Cormorant.

Mẫu tư vấn ở footer luôn hiển thị đầy đủ dưới tiêu đề `site_contact_title`, kể cả trên điện thoại ở trang Thanh toán và Tra cứu đơn hàng. Trang Liên hệ giữ mẫu tư vấn trong nội dung chính. Các trường `site_contact_*` không đổi, không cần nhập lại dữ liệu trên WordPress.

Các nút dùng hai nền trắng và nâu đậm, đổi màu chữ và nền khi rê chuột hoặc dùng bàn phím. Đã bỏ khối ảnh và hai nút bên dưới footer. Giữ lại dữ liệu `site_image_footer`, `site_footer_cta_products` và `site_footer_cta_wholesale` trong Cài đặt → Là Vườn để tương thích với dữ liệu cũ. Giữ nguyên nhãn và đích đến của các nút ở Trang chủ, Hợp tác bán sỉ, Khám phá, trang chi tiết, giỏ hàng, thanh toán và mẫu liên hệ. Kiểu nút và chuyển động do giao diện quản lý.

**Điều hướng chính trong menu bên trái** dùng Cormorant cho các liên kết do `site_nav_order` chọn và mục “Liên hệ” (`site_nav_contact`) ở cuối nhóm. Nhãn lấy từ `site_nav_about`, `site_nav_story`, `site_nav_products` và `site_nav_wholesale` trong Cài đặt → Là Vườn.

Menu phụ dùng `site_drawer_cart` và `site_nav_faq` từ **Cài đặt → Là Vườn**. Cột trái gồm giỏ hàng và tra cứu đơn hàng. Cột phải chứa “Câu hỏi thường gặp”. Khi `site_nav_order` thiếu Sản phẩm, mục `site_drawer_products` bổ sung đường vào danh mục.

Menu giữ liên kết Liên hệ, bỏ cụm Zalo, Facebook và số điện thoại ở cuối trên cả desktop và mobile. Giữ các trường site_drawer_zalo, site_zalo_url, site_facebook_url và site_phone trong Cài đặt → Là Vườn.

Thẻ bán lẻ trên Trang chủ (24), Câu chuyện (31), danh mục Sản phẩm (34) và kệ sau FAQ trên trang chi tiết đọc chung `name`, `images[].src`, `images[].alt`, `prices.price`, thuộc tính `Khối lượng`, badge và tình trạng bán WooCommerce. Góc dưới ảnh hiển thị từng khối lượng từ WooCommerce `variations[].sizeLabel`, kể cả khi hết hàng. Sản phẩm đơn dùng `sizeLabel`. Khi còn bán, thẻ hiện nhãn WooCommerce nếu có và xuất xứ, giá thấp nhất trong các gói còn mua được kèm khối lượng tương ứng. Khi có nhiều mức giá, thêm “Từ”. Khi hết hàng, vẫn hiện xuất xứ. Chỉ làm mờ nhẹ ảnh, giữ rõ các khối lượng và nhãn “Tạm hết hàng” ở giữa thay cho nhãn quảng bá. Không lặp trạng thái hay hiển thị giá 0 ₫ dưới tên. Giá trên thẻ dùng cùng ký hiệu ₫ với chi tiết và giỏ. Giữ đơn vị g viết thường cả khi chọn gói. Toàn bộ thẻ dẫn đến chi tiết. Thay đổi vị trí và vùng bấm áp dụng ở frontend với các field hiện có.

Trên màn hình dưới 48rem, thẻ ẩn mô tả ngắn và dành một hàng riêng dưới ảnh cho khối lượng. Từ 48rem trở lên, thẻ vẫn hiện tối đa hai dòng mô tả. Giữ nguyên `short_description` trong WooCommerce để dùng trên trang chi tiết, desktop và SEO.

Màu giá trên điện thoại do giao diện quản lý. Mỗi thẻ nhấn giá bán thấp nhất còn hàng. Trang chi tiết nhấn giá theo số gói đã chọn. Giỏ hàng chỉ nhấn số tiền “Tạm tính” của toàn bộ giỏ. Trang thanh toán, biên nhận và tra cứu chỉ nhấn giá trị tổng cuối cùng khi đã có số tiền. Đơn giá, thành tiền từng dòng, phí giao hàng và các khoản điều chỉnh giữ màu thường.

Dưới 48rem, khối tư vấn gồm tiêu đề và biểu mẫu nằm ở hàng đầu footer, trước Khám phá và Điều hướng. Trên trang Liên hệ, biểu mẫu vẫn nằm trong nội dung chính. Từ 48rem đến 64rem, khối tư vấn nằm dưới hai cột liên kết, trên 64rem nằm ở cột phải. Tiêu đề “Cùng Vườn chọn hạt phù hợp.” dùng `site_contact_title` và có liên kết nội bộ `#footer-consultation-title`. Biểu mẫu dùng `site_contact_name`, `site_contact_phone`, `site_contact_submit` và `contact_message_label`. Tại trang Liên hệ và footer, khách chọn chủ đề trước ô nội dung. Worker gửi thông báo đến chủ cửa hàng qua Zalo Bot. Các nút bán sỉ hoặc mẫu thử dẫn đến biểu mẫu trên /lien-he/, chọn sẵn chủ đề và chuyển kèm sản phẩm, quy cách nếu có.

Trên FAQ (40), bộ chọn `faq_label_1` ở mobile nằm dưới `faq_h1_1` và bám dưới header khi cuộn. Giữ `faq_p_1` trong ACF, không hiện nhãn lặp. Trên Liên hệ (37), thông tin liên lạc và biểu mẫu tư vấn nằm trong nội dung chính. Footer trang này chỉ còn điều hướng, bản quyền và liên kết mua cà phê, bán sỉ.

**Thông tin liên hệ dùng chung** sửa trong Cài đặt → Là Vườn, nhóm Liên hệ. Địa chỉ vật lý ở trang /lien-he/ và footer dùng `site_address_1` đến `site_address_3`, có liên kết Google Maps. Địa chỉ mặc định là “92, Đinh Văn Lâm Hà, Lâm Đồng 66300, Vietnam”. Footer gom số điện thoại, email và địa chỉ vào “Kết nối”, còn Facebook và Zalo vào “Mạng xã hội”. Các dòng liên kết dùng kiểu chữ của nhóm Điều hướng. Trang /lien-he/ và footer hiển thị số từ `site_phone` và địa chỉ email từ `site_email`. Trang Liên hệ còn hiển thị email phụ hợp lệ ở `contact_email_2`–`contact_email_4`. Mỗi mạng xã hội có một dòng logo và tên tài khoản. Dòng Zalo trên trang Liên hệ và footer dùng ảnh nền trong suốt `public/images/icons/zalo-contact.webp` từ logo chủ cửa hàng cung cấp. Facebook lấy tên từ `site_facebook_handle` (mặc định lavuoncoffee), đích từ `site_facebook_url` (tạm dùng #). Zalo dùng đường dẫn `site_zalo_url` hoặc số điện thoại. Cuối /cau-chuyen/ có liên kết “Theo dõi Là Vườn trên Facebook” dùng chung đích với footer.

Riêng trong “Kết nối” ở footer, giao diện tự thêm biểu tượng điện thoại trước `site_phone`, phong bì trước `site_email` và ghim vị trí trước địa chỉ `site_address_1…3`. Không cần tải biểu tượng lên WordPress.

### Trang Liên hệ và họa tiết cành cà phê

| Nguồn | Key | Vị trí và cách chỉnh |
| --- | --- | --- |
| Liên hệ (37), Cài đặt → Là Vườn | `site_nav_contact`, `contact_h1_1`, `contact_image_intro` | Giữ `site_nav_contact` trong điều hướng, bỏ nhãn “Liên hệ” trên tiêu đề trang. Tiêu đề và ảnh nằm cạnh biểu mẫu. Khi có ảnh ACF, lấy cả ảnh và Alt Text từ Media Library. Khi để trống, thông tin liên lạc nằm ngay dưới tiêu đề. |
| Liên hệ (37), Cài đặt → Là Vườn | `contact_h2_1…3`, `contact_reveallink_1…2`, `contact_label_1…4`, `contact_email_2…4`, `site_phone`, `site_zalo_url`, `site_email`, `site_address_1…3` | Khối dưới hình hiển thị điện thoại, Zalo và các địa chỉ, email đã điền. Thay dữ liệu mẫu trong Cài đặt để hiện thông tin chung. Email chuyên trách sửa ở Page 37. |
| Liên hệ (37), Cài đặt → Là Vườn, Hợp tác bán sỉ (296) | `site_contact_title`, `contact_intro_1`, `contact_message_label`, `wholesale_contact_cta` | Nút tư vấn sỉ dẫn tới #footer-consultation-title trên trang Liên hệ. Liên kết hỗ trợ ở trang thanh toán và tra cứu chọn sẵn “Hỗ trợ đơn hàng”. Khách có thể chỉnh chủ đề trước khi gửi yêu cầu. |

### Họa tiết cà phê dùng chung

Giao diện quản lý năm cặp WebP nền trong suốt tại `public/images/brand/canh-ca-phe`. Mỗi mẫu `canh-vuon`, `canh-ru`, `nhanh-nho`, `tan-goc` và `tan-ngang` có bản màu `.webp` và bản nét tương ứng `-net.webp`. Đã bỏ mẫu nét chung cũ. Độ đậm và vị trí được đặt trong `src/styles/CoffeePrint.module.css` và các module của từng trang. Họa tiết chỉ dùng làm nền trang trí, không cần alt hay field ACF mới. Ảnh nội dung và Alt Text vẫn lấy từ Media Library như trước.

Các bản màu và bản nét được bố trí độc lập. Khi dùng chung một góc, chọn hai dáng khác nhau và thay đổi kích thước, hướng cành. Cả năm bản nét có hai cách hiển thị trong `src/styles/globals.css`. Bộ trắng dùng màu `#fff` trên nền kem, giữ độ trong suốt và gân lá của ảnh `-net.webp` gốc. Bộ mờ giữ độ đậm 7%, khoảng 5% gần chữ. Khối báo giá nền xanh luôn dùng nét trắng mờ ở 7% trên điện thoại và 11,2% trên màn hình rộng.

Trong `src/app/layout.tsx`, đặt `data-coffee-lines="white"` trên `html` để dùng bộ trắng toàn site. Bộ trắng giữ trọn độ dày nét gốc. Đổi thành `muted` để quay lại bộ mờ có lọc mảnh nét hoặc gắn thuộc tính này vào từng khối để phối hai bộ trên cùng trang. Trên điện thoại, `--coffee-print-grow` và `--coffee-sprig-grow` tăng chiều rộng của tán và cành tối đa 1,25rem và 0,625rem. Từ 48rem giữ kích thước cũ. Không cần đổi ảnh hoặc trường WordPress.

Các họa tiết bên dưới dùng chung cơ chế phát hiện ảnh vào vùng nhìn. Thuộc tính `data-coffee-print` chỉ định lớp `before`, `after` hoặc cả hai. Thêm `bottom` cho họa tiết ở cuối khối dài. Mỗi lớp hiện dần một lần trong 1,2 giây với `ease`, từ trong suốt đến độ đậm đã chọn. Khi người dùng bật giảm chuyển động, họa tiết hiện ngay. Các key WordPress giữ nguyên.

| Nguồn | Key nội dung liền kề | Cách đặt họa tiết |
| --- | --- | --- |
| Trang chủ (24), Về chúng tôi (28) | `about_h2_7`, `about_h2_8`, `home_journey_title`, `home_journey_gallery` | Nhánh nét trên đầu và tán màu dưới cột chữ cạnh ảnh quả chín. Nhánh nhỏ trên đường phân cách trước Hành trình, tán ngang nét nhạt phía trên dãy ảnh. |
| Trang chủ (24) | `process_h2_1`, `process_em_1`, `process_em_2`, `home_image_coffee_processing_stages` | Cành rủ màu và tán góc nét nhạt ở hai rìa phần Chọn hạt. Cành vươn nhỏ nằm sau mép phải ảnh khay hạt khi đủ chỗ. |
| Câu chuyện (31) | `story_image_lam_dong_coffee_farm`, `story_step_brew_title` | Hai nhánh màu nằm sau hai góc dưới ảnh mở đầu. Bản nét của nhánh nhỏ đặt ở rìa phần Pha và thưởng thức. |
| Về chúng tôi (28) | `about_h2_5`, `about_h2_6`, `about_h2_1`, `about_h2_2` | Cành rủ nét nhạt cạnh khối giá trị trên màn hình rộng. Phần kết có cành vươn và tán góc màu, thêm nhánh ngang nét nhạt bên tán ở màn hình rộng. |
| Sản phẩm (34), WooCommerce | `products_h1_1`, `products_p_1`, `products_h2_2`, `products_h2_3` | Cành rủ nét nhạt bên trái và cành vươn màu bên phải đầu danh mục. Nhánh nhỏ trên tiêu đề sản phẩm liên quan, ngoài khu vực mua hàng. |
| Liên hệ (37), Cài đặt → Là Vườn | `contact_h1_1`, `contact_image_intro`, `site_contact_title` | Cành vươn và cành rủ ôm hai mép form, nét nền sau tiêu đề và chân form. Tán rậm nằm dưới thông tin liên hệ. Trên màn hình hẹp chỉ giữ một cành màu ở góc form. |
| Hợp tác bán sỉ (296), FAQ (40) | `wholesale_contact_title`, `faq_h1_1`, `faq_h2_1`, `faq_reveallink_1` | Tán góc và cành vươn nét sáng hai bên khối báo giá. Nhánh nhỏ cạnh tiêu đề FAQ và cành rủ nét nhạt bên cạnh lời mời liên hệ trên màn hình rộng. |
| Cài đặt → Là Vườn | `site_footer_copyright` | Tán ngang màu đứng riêng bên phải dòng bản quyền. Trang thanh toán chỉ dùng họa tiết ở chân trang. |

### Thông tin thanh toán

Trên `/thanh-toan/`, cấu hình hợp lệ từ `GET /api/checkout-config` được ưu tiên khi tải xong. Khi chờ hoặc tải lỗi, “Tổng dự kiến” dùng `home_shipping_fee` và `home_free_shipping_threshold` của bản đồng bộ, nút đặt hàng vẫn khóa. Khi tải lỗi, khách có thể “Thử lại” dưới tổng tiền và trên điện thoại còn có thể thử lại trước ô họ tên. Thao tác này giữ dữ liệu đã nhập. Thay đổi giỏ, lỗi nhập liệu khi gửi, lỗi gửi thông thường và lỗi sao chép mã Zalo dùng toast. Cảnh báo cần xác nhận giá, tồn kho hoặc đối soát đơn vẫn nằm cạnh thao tác tương ứng. Các nhãn này thuộc giao diện.

Phản hồi trên nút là nhãn giao diện dùng chung cho desktop và mobile. Sau hiệu ứng vào 900 ms, dấu tích giữ 3 giây rồi thu nhỏ để icon ban đầu hiện lại. Khi bật giảm chuyển động, bỏ qua hiệu ứng vào. Không cần thêm trường ACF.
- Trên `/thanh-toan/`, phản hồi tại nút tải lại cấu hình, tải lại địa chỉ, xác nhận giá mới và ghi nhận đối soát. Sau khi đặt hoặc gửi lại đơn, chỉ báo đã nhận yêu cầu trên biên nhận khi API xác nhận đúng mã giao dịch. Nút sao chép mã Zalo và mã đơn chỉ báo thành công khi ghi được vào bộ nhớ tạm.
- Trên `/tra-cuu-don-hang/`, nút báo “Đã tìm thấy đơn” khi tra cứu thành công. Phần kết quả dùng chung nút sao chép mã đơn với biên nhận.
- Tại `/lien-he/` và chân trang, nút hiển thị “Đã gửi yêu cầu” sau khi Worker nhận mã tin nhắn thành công từ Zalo.

**Địa chỉ giao hàng ở `/thanh-toan/`** lấy danh mục tỉnh và xã/phường/đặc khu từ [Địa Chỉ Việt](https://diachiviet.com/du-lieu-mo/). Giao diện hiển thị “Thông tin giao hàng” trên biểu mẫu, yêu cầu chọn tỉnh rồi phường/xã và giữ ô số nhà, tên đường. Ô tìm kiếm trong từng danh sách hỗ trợ từ khóa có dấu và không dấu. Khi không tải được danh mục, biểu mẫu cho tải lại hoặc mở trang Liên hệ. Tiêu đề, nhãn, thông báo và ghi nguồn thuộc giao diện checkout. WooCommerce lưu tên tỉnh vào `city`, tên phường/xã vào `address_2` và địa chỉ chi tiết vào `address_1`.

**WooCommerce → Phí giao hàng** có hai ô “Miễn phí giao hàng từ” và “Phí giao hàng cố định”. Nhập số đồng nguyên dương cho cả hai. Khi tiền hàng dưới ngưỡng, tính phí một lần cho cả đơn. Đơn đạt ngưỡng được miễn phí. Ô phí cố định mặc định 30.000 ₫, kể cả khi bản WordPress cũ chưa cung cấp trường này. Trang thanh toán dùng `shippingFee` từ cấu hình để hiển thị phí gốc khi được miễn. Trong **Cài đặt → Là Vườn → Quyền lợi**, giữ `{free_shipping}` trong `home_benefit_2_title`. Dùng cả `{free_shipping}` (ngưỡng miễn phí) và `{shipping_fee}` (phí cố định cho cả đơn) trong `home_benefit_2_description` và [câu Hỏi đáp về phí giao hàng](https://lavuon.cu.ma/wp-admin/post.php?post=507&action=edit) (`q25`, trường ACF cũ `faq_question_answer_26`). Các biến đã bao gồm đơn vị ₫. Không nhập số tiền trực tiếp. Quyền lợi ở trang chủ và sản phẩm, mục giao nhận, trang FAQ và các trang chọn `q25` cùng dùng giá trị trong bản đồng bộ. Khi dùng nguồn ACF cũ, bộ đọc lấy `home_free_shipping_threshold` ở Page 24, mặc định 500.000 ₫. Đồng bộ CMS rồi triển khai giao diện và Worker cùng nhau.

Ở **Về chúng tôi** (28), `about_h1_1/2` giới thiệu Là Vườn. `about_h2_5/6`, `about_p_4` mở bằng cách khách thường uống. `about_h2_3/4`, `about_p_3` chỉ cách đọc vùng trồng trên gói. `about_h2_1/2`, `about_p_1`, `about_cta_1` nói tới nhu cầu tại nhà và tại quán, dẫn tới Câu chuyện.

### Bố cục Câu chuyện và chi tiết sản phẩm

Mở **Cài đặt → Là Vườn → Khám phá Là Vườn** để sửa mô tả chung và ba thẻ dùng chung. Giữ lời dẫn riêng cho từng đích đến. Sau khi lưu, đồng bộ và build lại.

| Trang nguồn | Key | Vị trí hiển thị |
| --- | --- | --- |
| Sản phẩm (34) | `products_h1_1`, `products_p_1`, `products_h2_2`, `products_h2_3`, `products_li_1` đến `products_li_3`, `products_pick_1…3`, `products_reveallink_1`, `products_image_coffee_drinks_assortment` | Phần mở và khối “Tìm hương vị của riêng bạn” trên `/san-pham/`. Khối này đứng ngay sau danh sách WooCommerce. Chọn sản phẩm ứng với từng dòng, mặc định phin đen (17), sữa đá (23), pha tay (19). Để trống hoặc chọn sản phẩm ngoài danh mục thì chỉ hiện chữ. “Nhờ Vườn chọn giúp” dẫn tới `/lien-he/`. |
| WooCommerce → Sản phẩm | `name`, `short_description`, `prices.price`, `is_in_stock`, `is_purchasable`, `variations`, `parent`, thuộc tính Khối lượng | Trên `/san-pham/[slug]/`, dưới 48rem, tên sản phẩm nằm trên ảnh chính và mô tả ngắn nằm dưới ảnh. Từ 48rem, mô tả ngắn nằm ngay dưới tên. Nội dung và nguồn dữ liệu SEO giữ nguyên. Chọn khối lượng và số lượng trực tiếp trong phần đầu trang. Tạm tính (giá biến thể nhân số gói) hiển thị cỡ lớn trên Khối lượng. Bộ chỉnh số lượng nằm cạnh nút “Thêm vào giỏ hàng” và chuyển lên hàng riêng dưới 23.5rem. Sau khi thêm đúng số gói, nút chuyển từ biểu tượng túi và “Thêm vào giỏ hàng” sang dấu tích và “Đã thêm vào giỏ” trên cả desktop và mobile. Giữ trạng thái hoàn tất 3 giây rồi chuyển nhẹ về nhãn cũ. Đổi khối lượng hoặc số lượng sẽ kết thúc trạng thái này sớm. Khi thêm thành công, `ProductPurchase` dùng `ToastProvider` để báo số gói thực tế và cho phép mở giỏ qua “Xem giỏ hàng”. Cảnh báo giỏ chỉ lưu trong phiên cũng nằm trong toast. Lỗi và giới hạn số lượng vẫn ở cạnh nút mua. “Mua ngay” chuyển thẳng tới `/thanh-toan/` với `buy` (SKU hoặc slug), `variation` (ID biến thể nếu có) và `qty` (1–99 gói). Giá và tình trạng bán lấy từ dữ liệu WooCommerce, Worker kiểm tra khi gửi đơn. Nhãn thao tác và thông báo giỏ dùng lại từ giao diện, không cần trường ACF mới. Khi hết hàng, trạng thái thay cho nút mua. Xem [cách nhập biến thể](wordpress-catalog.md#nhập-sản-phẩm-trong-woocommerce). Khi hết hàng, hiện liên kết “Xem tất cả cà phê” cạnh trạng thái, dùng `featured_reveallink_1` và `featured_em_3` từ Trang chủ (24) để trở về `/san-pham/`. |
| WooCommerce → Sản phẩm | `name`, `short_description`, `prices.price`, thuộc tính Xuất xứ | Thẻ ở Trang chủ, Câu chuyện, danh sách sản phẩm và “Sản phẩm khác” hiển thị tên và giá đỏ khi còn hàng. Bỏ mô tả ngắn trên thẻ ở mọi kích thước màn hình. Trang chi tiết giữ đủ mô tả và Xuất xứ trong phần thông tin hạt. |
| WooCommerce và Sản phẩm (34) | `images[].src`, `images[].alt`, `products_gallery_title` | Ảnh đại diện đứng đầu cột trái. Khung ảnh chính và khung ảnh trên các thẻ sản phẩm dùng nền trắng từ CSS. Giữ nguyên ảnh và văn bản thay thế trong WooCommerce. Album ảnh WooCommerce xếp dọc ngay sau mô tả, theo thứ tự trong sản phẩm và không lặp ảnh đại diện. `products_gallery_title` đặt tên truy cập cho danh sách ảnh. Không cần thêm trường ACF. |
| Cài đặt Là Vườn, Hợp tác bán sỉ (296) và WooCommerce | `site_nav_wholesale`, `wholesale_contact_cta`, `wholesale_benefit_4_description`, `wholesale_benefit_3_title`, `wholesale_benefit_3_description`, nhóm hạt sản phẩm | Hai thẻ nhận báo giá và thử hạt chuyển vào hàng thứ ba “Hợp tác bán sỉ” dưới nút mua, xếp dọc trên màn hình hẹp. Nội dung dùng chung với trang bán sỉ. Chỉnh tại nguồn, không cần tạo trường mới. Form tại `/lien-he/#footer-consultation-title` nhận `hat=robusta` hoặc `hat=arabica` và thêm `mau-thu=1` cho thẻ thử hạt để soạn tin Zalo. `sp` là ID WooCommerce, `goi` là ID biến thể đang chọn. Giao diện đối chiếu catalog để lấy tên và khối lượng. Liên kết cũ chỉ có `hat` vẫn dùng được. |
| Hỏi đáp, Trang chủ (24), Sản phẩm (34) và Cài đặt Là Vườn | `faq_title_4`, `q25`, `home_benefit_3_description`, `products_returns_title`, `q29`, `site_nav_contact` | Ba hàng dưới nút mua mở lần lượt từng hàng. Bỏ đường kẻ phía trên hàng “Đặt hàng & giao nhận”, giữ các đường phân cách còn lại. Đặt hàng và giao nhận hiển thị câu trả lời q25 với phí cố định và ngưỡng miễn phí từ WooCommerce. Đổi trả dùng q29 và đường dẫn Liên hệ. Hàng thứ ba chứa hai lựa chọn bán sỉ. |
| Cài đặt → Là Vườn và Sản phẩm (34) | `home_benefit_1_title` đến `home_benefit_3_title`, các trường `_description` tương ứng, `home_benefits_details`, `home_benefits_close`, `products_promotion_note` | Danh sách ngay trên nút mua dùng chung ba quyền lợi và phần giải thích với Trang chủ. Sửa một lần ở Cài đặt → Là Vườn, đồng bộ CMS và build để cập nhật cả hai nơi. Trường `products_shipping_note` cũ không còn hiển thị. Dòng khuyến mãi riêng vẫn tùy chọn và hỗ trợ `{free_shipping}`. Ngưỡng giao hàng lấy từ WooCommerce → Phí giao hàng. |
| Sản phẩm (34) và WooCommerce | `products_specs_heading`, Xuất xứ, Sơ chế, Giống, Độ cao, Mức rang, Khối lượng | Bảng “Về hạt cà phê” nằm dưới ảnh chính ở cột trái, ngay trước mô tả. Trên mobile bảng nằm sau khối mua. Khi cập nhật WordPress, đổi tên cũ “Thông tin hạt cà phê” thành “Về hạt cà phê” ở tiêu đề, `home_benefit_1_description` (Trang chủ 24), câu trả lời FAQ `q5` và `description` Robusta (17). Giao diện tự đổi cụm từ cũ trong bản đồng bộ trước đó. |
| Sản phẩm (34) và WooCommerce | `products_description_heading`, `description`, `products_image_sun_dried_coffee_cherries` | Mô tả chi tiết nằm trong cột trái ngay sau bảng thông tin hạt, trước album. Nội dung dài của các sản phẩm 17, 19, 21 và 23 lấy từ WooCommerce → Product description. Giữ mô tả ngắn bên dưới tên sản phẩm ở cột mua. Đoạn văn, trích dẫn, danh sách và ảnh dùng hết chiều rộng cột chi tiết. Giữ nguyên tỷ lệ, vị trí và alt ảnh. Bỏ tiêu đề hiển thị “Mô tả sản phẩm”, giữ `products_description_heading` làm nhãn trợ năng cho vùng mô tả. Ở Robusta (17), trường `description` có ảnh thu hoạch (Media 440) sau đoạn đầu và ảnh phơi nguyên trái (Media 453) sau đoạn thứ hai. Chỉnh ảnh và alt ngay trong Product description. Nếu cả album và mô tả đều chưa có ảnh, danh sách bên trái dùng ảnh phơi với alt từ Media Library hoặc “Cà phê được phơi sau thu hoạch”. |
| Cài đặt → Là Vườn | `site_explore_title`, `site_explore_description`, `site_explore_{about,story,wholesale}_{eyebrow,title,description,cta}`, `site_image_explore_{about,story,wholesale}` | “Khám phá Là Vườn” sau mô tả sản phẩm. Đường phân cách và hai bên nhãn liên kết trên từng thẻ dùng biểu tượng mặt trời chung `BrandMark` của giao diện. Khối này hiện ngay, chỉ các thẻ có hiệu ứng khi rê chuột hoặc nhận tiêu điểm. Ba thẻ dùng đường dẫn từ cấu hình menu tới `/ve-chung-toi/`, `/cau-chuyen/`, `/cung-cap/`. Chọn ảnh có chủ thể ở giữa cho khung 3:4 và 1:1. Alt lấy từ Media Library, ảnh trang trí để trống. |
| Câu chuyện, Sản phẩm và Hợp tác bán sỉ | `story_image_lam_dong_coffee_farm`, `products_image_coffee_cherry_harvest`, `wholesale_image_benefit_4` | Ảnh dự phòng theo thứ tự ba thẻ nếu chưa chọn ảnh riêng. |
| Hỏi đáp và hộp Câu hỏi hiển thị (34, 296) | `lavuon_question_selection.products`, `lavuon_question_selection.wholesale` | Sau ba thẻ Khám phá, chi tiết dùng q17, q13, q15. Bán sỉ dùng q31, q33. Các câu q5, q13, q23, q27, q29, q31 được cập nhật trong thư viện. Giữ nguyên q25. |
| Sản phẩm (34), Trang chủ (24), WooCommerce và Yoast | `products_h2_2`, `products_h2_3`, `featured_reveallink_1`, `featured_em_3`, `site_nav_products` | Kệ cuối trang dùng lại tối đa bốn thẻ và CTA của Trang chủ. Kệ gợi ý chỉ loại sản phẩm đang xem, giữ cả sản phẩm tạm hết hàng. Nếu hết lựa chọn, vẫn có nút xem danh mục. Đường dẫn phân cấp chỉ còn trong dữ liệu SEO nếu được bật. |
| Sản phẩm (34) và Câu chuyện (31) | `products_origin_title`, `products_story_cta`, `products_drying_caption`, `products_harvest_caption`, `story_p_1` | Đã bỏ khối “Cao nguyên” riêng trên trang chi tiết. Giữ dữ liệu cũ để tương thích khi đồng bộ. |
| Câu chuyện (31) | `story_chapter_1`, `story_h1_title`, `story_eyebrow_1`, `story_lede_1`, `story_image_lam_dong_coffee_farm` | Tiêu đề “Hạt của Là Vườn Coffee đến từ đâu?” thay ba mảnh tiêu đề cũ. Lời dẫn giới thiệu vùng trồng Robusta và Arabica. Phần mở căn giữa trên nền chung. Ngừng hiển thị dòng “Theo dấu hạt cà phê” (`story_eyebrow_1`) dưới tiêu đề, giữ dữ liệu cũ trong WordPress. Ảnh vùng trồng góc vuông nằm dưới phần chữ, dùng chung lề `--header-gutter` với thanh điều hướng ở mọi kích thước. Tỷ lệ ảnh là 3:1 trên màn hình rộng và 2:1 dưới 48rem. Giữ hiệu ứng mở ảnh và alt từ Media Library hoặc mô tả mặc định “Vùng trồng cà phê trên cao nguyên”. |
| Câu chuyện (31) | `story_step_heading`, `story_step_{intake,batch,roast,heat,quality,packing}_{title,description}` | Tiêu đề “7 bước từ cây đến tách” nằm trên lưới. Các bước trong xưởng lần lượt là Nhận nhân xanh, Chuẩn bị mẻ rang, Rang mộc, Canh nhiệt và làm nguội, Kiểm tra màu và nếm thử, Cân và đóng túi, Pha và thưởng thức. Xác nhận cách phân lô, kiểm tra chất lượng và đóng gói với xưởng trước khi xuất bản. Khung rộng tối đa 98rem, căn giữa với lề `--page-gutter` như phần “Sáng nay, bạn pha gì?” trên Trang chủ. Năm cột hẹp dàn đều trong khung, mỗi cột rộng khoảng 190px ở màn hình 1440px. Số và tiêu đề từng bước dùng màu đỏ quả cà phê `#9b211c` từ họa tiết `nhanh-nho.webp`. Mô tả giữ màu `--foreground`. Chỉ tiêu đề bước in đậm, số bước và mô tả dùng Lexend Deca 300. Từ 992px, đọc 01–05 từ trái sang phải. Hàng dưới đặt 06 dưới 05 và 07 trải trọn bốn cột bên trái. Số và mép trên ảnh của 06 và 07 thẳng hàng. Cả hai quy trình dùng mũi tên SVG từ [Lacàph](https://www.lacaph.com/our-coffee) trong `public/images/brand/process/`, tô màu lá `#05293d` bằng CSS. Đây là họa tiết giao diện, không cần trường ACF. Dưới 992px, đọc theo một cột, ảnh trên số bước. Hai quy trình dùng chung độ rộng trên điện thoại. Ở màn hình 390px, khối chữ rộng 279px và ảnh rộng 223px, căn giữa. Không hiển thị số năm và lượt hái. Nhập lại nhóm Câu chuyện từ `wordpress/acf-page-fields.json` để chỉnh tiêu đề trang, tiêu đề quy trình và 12 trường của sáu bước đầu. Bản dựng bỏ qua các trường đánh số cũ và dùng mặc định trong `wordpress/page-fields.json` khi thiếu trường mới. |
| Câu chuyện (31) | `story_image_lam_dong_coffee_farm_panorama`, `story_image_coffee_roast_levels` | Minh họa vùng nguyên liệu ở bước 01 và mức rang ở bước 03. Ngừng dùng ảnh thu hái và giàn phơi trong quy trình. |
| Trang chủ (24) | `home_image_coffee_processing_stages`, `home_image_coffee_beans_winnowing`, `home_image_journey_drinks` | Ảnh minh họa các bước 02, 04 và 05. Nhánh trang trí ở ảnh 02. Alt lấy từ Media Library hoặc mô tả mặc định. |
| Hợp tác bán sỉ (296) | `wholesale_image_benefit_4` | Ảnh túi cà phê minh họa bước 06 trên trang Câu chuyện. |
| Câu chuyện (31) | `story_eyebrow_6`, `story_step_brew_title`, `story_step_brew_description`, `story_step_brew_note`, `story_image_coffee_drinks_assortment` | Bước 07 đặt số trên ảnh từ 992px. Dưới 992px, ảnh đứng trước số như các bước 01–06. Tiếp theo là tiêu đề Pha và thưởng thức, mô tả và chú thích. Ngừng hiển thị “Điểm đến · Cũng là khởi đầu” (`story_eyebrow_6`), giữ dữ liệu cũ trong WordPress. Thay nội dung “Trong Tách” bằng hướng dẫn pha phin và gợi ý nếm trước khi thêm sữa hoặc đá. Nhập lại nhóm ACF Câu chuyện để chỉnh ba trường mới. Bản dựng dùng mặc định khi CMS còn dữ liệu cũ. Ngừng dùng `story_step_dispatch_title`, `story_step_dispatch_description` và ảnh `home_image_scene_products` của Trang chủ (24) tại bước này. |

Các chặng Câu chuyện cuộn theo luồng trang. Sáu ảnh kể chuyện dịch nhẹ trong khung theo vị trí cuộn. Bỏ các số trang trí 00–05 từng được khai báo trong React. Alt vẫn ưu tiên Media Library, với mô tả mặc định theo ảnh trong React. Bố cục sử dụng các field hiện có, vì vậy không cần thao tác trên ACF hoặc WooCommerce.

Cụm “Chọn cà phê” cuối trang Câu chuyện (31) dùng `featured_p_1`, `featured_em_1`, `featured_h2_1`, `featured_em_2`, `featured_h2_2`, `featured_reveallink_1` và `featured_em_3` từ Trang chủ (24). Tiêu đề dùng chữ đứng, có cành rủ nét nhạt bên trái và cành vươn màu bên phải như đầu trang Sản phẩm. Hai họa tiết dùng chung `CoffeePrint.sprigs`, không cần thêm trường ACF. Danh sách sản phẩm vẫn lấy từ WooCommerce.

Trong giỏ hàng, khối lượng và đơn giá mỗi gói nằm dưới tên sản phẩm. Ảnh sản phẩm không có nền riêng. WooCommerce → Sản phẩm cung cấp `name`, `images`, thuộc tính Khối lượng và `prices.price` của quy cách tương ứng. Nút × ở góc trên bên phải có tên trợ năng “Xóa” kèm tên sản phẩm và quy cách. Không cần thêm trường ACF.

Giỏ hàng bỏ các ô chọn. Tạm tính và số tiền còn thiếu để được miễn phí giao hàng tính trên toàn giỏ. “Tiến hành thanh toán” mở `/thanh-toan/` với tất cả sản phẩm. “Chỉnh sửa giỏ hàng” mở lại giỏ ngay tại trang này. Với “Mua ngay”, đơn chỉ chứa sản phẩm vừa chọn. “Chỉnh sửa sản phẩm” cho đổi số lượng và “Xong” thu gọn bộ chỉnh. Số lượng được giữ trên URL khi tải lại. Đặt thành công vẫn giữ nguyên giỏ. Nếu liên kết sai hoặc sản phẩm không còn bán, trang mời khách chọn lại. Các nhãn này do giao diện quản lý. Khi đủ ngưỡng miễn phí, giao diện ẩn gợi ý mua thêm. Mức miễn phí vẫn lấy từ quy tắc đặt hàng.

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
3. **Save**, dựng và duyệt bản xem trước trong tab Xuất bản website rồi bấm **Deploy website**.

Trang chủ có ảnh cảnh ba túi/phin, ảnh chờ video, ảnh nội dung và ba lớp hạt desktop/mobile. Wordmark header có ô riêng ở **Cài đặt → Là Vườn**. Ảnh chia sẻ mặc định lấy từ Yoast. Liên hệ và FAQ có ảnh đầu trang tùy chọn. Mỗi trang có ô ảnh chia sẻ riêng. Với ảnh mang nội dung, điền **Alt Text** trong Media Library trước khi lưu. Với ảnh nền dùng để trang trí, frontend dùng alt rỗng.

Ảnh cảnh túi (`home_image_scene_products`) dùng bản WebP nền trong suốt trong Media Library, giữ mặt bàn và bóng đổ. Ảnh ba túi ở khối Lợi ích của Bán sỉ (`wholesale_image_benefit_4`) dùng bản studio và chỉnh riêng. Giữ tỷ lệ và khoảng trống khi thay ảnh cảnh hoặc các lớp hạt, dùng PNG/WebP nền trong suốt. Build kiểm tra attachment ID, nguồn cùng CMS, định dạng JPEG/PNG/WebP, giới hạn 10MB và 40 megapixel. Lỗi ảnh dừng build và giữ bản deploy trước.

`wordpress/page-image-fields.json` và `wordpress/page-video-fields.json` định nghĩa vị trí media. `pnpm export:fields` sinh `wordpress/acf-page-images.json`, gồm cả video. Video hero nhận MP4 tối đa 20 MB và được lưu cùng bản build. Dùng H.264 để tương thích trình duyệt; ảnh poster vẫn hiển thị trước khi video phát.

## SEO cho cửa hàng và sản phẩm

Trong [Yoast SEO → Bulk editor](https://lavuon.cu.ma/wp-admin/admin.php?page=wpseo_page_bulk_edit), dùng **Search appearance** để sửa SEO title và Meta description. Bản đồng bộ lấy `yoast_head_json.title`, `description`, `og_title`, `og_description` của Pages và các trường tương ứng từ `lavuon/v1/product-seo/{id}` cho Products. Tên SEO đã gồm thương hiệu, tránh thêm hậu tố lần nữa. Trong **Sản phẩm → Tất cả sản phẩm → Sửa nhanh**, trường `Slug` của WooCommerce quyết định URL công khai. Khi chỉ sửa đường dẫn, giữ nguyên SKU.

| Nguồn | Đường dẫn | Nội dung và vị trí |
|---|---|---|
| Trang chủ 24 | `/` | SEO title và mô tả về Robusta, Arabica rang mộc. Mô tả cũng dùng trong WebSite và kênh sản phẩm. |
| Về chúng tôi 28 | `/ve-chung-toi/` | Giới thiệu thương hiệu và cách chọn hạt. |
| Câu chuyện 31 | `/cau-chuyen/` | Hành trình bảy bước từ cây đến tách. |
| Sản phẩm 34 | `/san-pham/` | Tìm theo cách pha. ItemList theo đúng thứ tự thẻ trong danh mục. |
| Liên hệ 37 | `/lien-he/` | Liên hệ đặt hàng hoặc mua sỉ. |
| Câu hỏi thường gặp 40 | `/faq/` | Chọn hạt, cách pha, bảo quản, giao hàng. |
| Hợp tác bán sỉ 296 | `/cung-cap/` | Cung cấp cà phê cho quán, trao đổi mẫu thử và giá sỉ. |
| WooCommerce 17 | `/san-pham/ca-phe-robusta-lam-dong/` | Robusta Lâm Đồng cho phin đen và espresso. |
| WooCommerce 19 | `/san-pham/ca-phe-arabica-cau-dat/` | Arabica Cầu Đất pha lọc. |
| WooCommerce 21 | `/san-pham/ca-phe-robusta-di-linh-honey/` | Robusta Di Linh Honey. Khác với gói 500 g của ID 17. |
| WooCommerce 23 | `/san-pham/ca-phe-robusta-dak-nong-1kg/` | Robusta Đắk Nông cho sữa đá. |

- **Tên, ảnh và đường dẫn.** Với bốn tên gốc của WooCommerce, tiêu đề H1, thẻ, danh mục bán sỉ và alt dự phòng lấy danh mục, Xuất xứ, Sơ chế và Khối lượng. Nếu đổi tên gốc sang tên cụ thể khác, tên mới được ưu tiên. Alt trong Media Library có ưu tiên cao nhất. Frontend dùng thẳng `slug` từ Store API để sinh trang, liên kết, canonical, sitemap và nguồn sản phẩm. Sau khi sửa, chạy `pnpm sync:cms` và build lại. Không có chuyển hướng sản phẩm cũ trên storefront. Khi chọn khối lượng, URL có thêm `?variation=<ID biến thể WooCommerce>`. Canonical và sitemap chỉ dùng đường dẫn của dòng hạt.
- **Mã sản phẩm.** Sửa trường `SKU` trong [Sản phẩm → Tất cả sản phẩm](https://lavuon.cu.ma/wp-admin/edit.php?post_type=product) → Sửa nhanh. Các mã của Là Vườn gồm `LV-RB-LD` (17), `LV-AR-CD` (19), `LV-RB-DL-HONEY` (21) và `LV-RB-DN-1KG` (23). Chín biến thể của 17, 19 và 21 kế thừa mã cha. Store API cung cấp `sku` cho giỏ hàng, liên kết thanh toán và JSON-LD của nhóm hoặc sản phẩm đơn. Mỗi khối lượng vẫn có ID biến thể riêng.
- **Giỏ đã lưu.** Giỏ v1 và API đặt hàng giữ tên trường `slug`. Giỏ mới dùng SKU gồm chữ ASCII, số, dấu gạch dưới hoặc gạch ngang, tối đa 100 ký tự. Nếu thiếu SKU hợp lệ, giỏ dùng slug. Bốn mã cũ được nhận diện theo ID WooCommerce trong `src/lib/commerce.ts` để gộp đúng từng khối lượng và giữ nguyên dữ liệu gửi lại của đơn đang xử lý. Không tái sử dụng mã cũ hoặc đặt SKU trùng slug của sản phẩm khác. Nếu đổi SKU lần nữa, bổ sung mã đã dùng vào danh sách tương thích trước khi đồng bộ.
- **Chia sẻ.** Nếu chưa chọn ảnh riêng và chưa có ảnh chia sẻ chung, dùng ảnh đã có của trang. Các khóa tương ứng là `home_image_coffee_cherry_harvest`, `about_image_ripe_coffee_cherries`, `story_image_lam_dong_coffee_farm`, `products_image_coffee_drinks_assortment`, `wholesale_image_hero`, `faq_image_intro` hoặc `home_image_journey_drinks`, `contact_image_intro` hoặc `home_image_lam_dong_coffee_farm_panorama`. Logo Organization ưu tiên Yoast, rồi `site_image_logo`, sau cùng là wordmark của header.
- **Hỏi đáp.** Trong Hỏi đáp, bài 496 (`q3`) so sánh hai dòng hạt, bài 499 (`q9`) tư vấn phin đen và sữa đá, bài 509 (`q29`) hướng dẫn gửi thông tin qua Zalo. Câu q29 dùng chung với trang sản phẩm. Các liên kết dưới q3, q7, q9, q11 lấy ID gợi ý từ `products_pick_1…3` của Page 34 theo thứ tự phin đen, sữa đá, pha tay. Chỉ hiện gợi ý còn hàng. Liên kết tại q1, q5, q23, q29, q31, q33 lấy nhãn từ `site_drawer_products`, `site_nav_story`, `site_nav_products`, `site_nav_contact`, `site_nav_wholesale` ở Cài đặt → Là Vườn.
- **Thông tin chung.** Footer, Liên hệ và Organization lọc địa chỉ mẫu ở `site_address_1…3` và email mẫu ở `site_email`. Điền dữ liệu thật trước khi mở tìm kiếm. Các email riêng của Page 37 là `contact_email_2…4`. Xác nhận điều kiện, thời hạn, quy trình và chi phí đổi trả với cửa hàng trước khi công bố chính sách.
- **Merchant Center.** `/merchant.xml` là RSS tĩnh dùng cùng ảnh chính, mô tả ngắn, khối lượng, giá VND và tồn kho WooCommerce với Product, ProductGroup và Offer. ID là mã biến thể hoặc ID sản phẩm đơn. Mã nhóm là ID sản phẩm cha. Bỏ qua lựa chọn thiếu giá dương và sản phẩm bị loại khỏi nguồn theo cấu hình SEO từng sản phẩm. Phí và ngưỡng cho Việt Nam lấy từ WooCommerce → Phí giao hàng như khi thanh toán. Không tự gán GTIN, đánh giá hoặc thời gian giao. Cần đồng bộ và build lại sau khi giá, tồn kho, phí hoặc metadata thay đổi. Không gửi nguồn này hay sitemap cho Google trong thời gian đang đóng index.

## Đồng bộ SEO khi build

Từ bản 2.9.0, menu và footer không có mục Kiến thức. Đồng bộ chỉ phục vụ các trang cửa hàng, FAQ và sản phẩm. Cài đặt SEO và liên kết chỉ quản lý chuyển hướng 301. Giữ ảnh dùng chung trong Media Library.

`pnpm sync:cms` đọc WordPress và WooCommerce. `scripts/prepare-cms.mjs` gọi `scripts/generate-seo.mjs` để tạo `src/data/seo.ts` từ dữ liệu đã tải. Snapshot lưu các nguồn đã chuẩn hóa. Khi dùng snapshot, cùng module tạo lại bảng SEO ngoại tuyến, không cần gọi WordPress. Không sửa trực tiếp các file sinh tự động. Sau khi đổi SEO, chạy đồng bộ toàn bộ thay vì chỉ chạy riêng `sync:pages` hoặc `sync:products`.

| Nguồn quản trị | Trường và vị trí sử dụng |
|---|---|
| Yoast SEO → Settings và Cài đặt → Là Vườn | `siteSeo`, `defaultShareImage` dùng cho nhận diện tổ chức, ảnh chia sẻ dự phòng, breadcrumbs, robots và sitemap. |
| Products → Yoast | Plugin Là Vườn có `seo.productBatch` cho phép đọc `GET /wp-json/lavuon/v1/seo?products=17,19,21,23` theo nhóm tối đa 100 ID. Chỉ lấy sản phẩm công khai không có mật khẩu. Plugin cũ vẫn dùng `product-seo/{id}`. Merchant và sitemap cùng đọc cờ noindex của bảng SEO. |

Khóa toàn site bằng HTML và HTTP header giữ nguyên. Cờ noindex riêng được xét khi WordPress cho phép index, để trạng thái riêng tư của CMS không làm rỗng sitemap. Không có thay đổi ACF.

Trang chủ 24 dùng `home_image_coffee_cherry_harvest` (Media 440, giỏ quả chín) thay ảnh đầu video làm ảnh chia sẻ dự phòng. Ảnh và video hiển thị trên trang chủ giữ nguyên. Ảnh do Yoast chọn và ảnh chia sẻ mặc định đã đặt vẫn có ưu tiên cao hơn. Bổ sung mô tả dự phòng Open Graph theo ID Media 440, 442, 443, 449, 450, 451 khi chưa có alt. Nếu thay nội dung tệp tại cùng ID, cập nhật alt tại Media Library.

| Nguồn và khóa | Nơi hiển thị | Cách cập nhật |
|---|---|---|
| WooCommerce, khối lượng, xuất xứ, sơ chế, giống, mức rang, ảnh và alt | Trang sản phẩm, Product và ProductGroup, ảnh Open Graph, Merchant | Trọng lượng từ nhãn g hoặc kg, đồng bộ sang `weight` và `g:product_weight`. Danh mục cấp dưới của `g:product_type` theo loại hạt. Chỉ dùng alt sản phẩm dự phòng khi ảnh chia sẻ chính là ảnh sản phẩm. |
| Cài đặt Là Vườn, `site_address_1…3`, `site_phone`, `site_email`, `site_facebook_url`, `site_zalo_url`, Yoast `organization`, `sameAs` | Organization toàn site, ContactPoint, Store trên Liên hệ 37 và Service trên Hợp tác 296 | Dùng chung định danh `/#organization`. Không đưa email mẫu, đường dẫn # hoặc hồ sơ Zalo suy đoán từ số điện thoại vào dữ liệu tìm kiếm. |

### Plugin 2.8.0 — Cài đặt → Là Vườn → SEO và liên kết

- **Chuyển hướng 301** (`site_technical_redirects`). Khi đổi slug, nhập đường dẫn cũ và đích mới cùng website, ví dụ `/ca-phe/` sang `/san-pham/`. Dùng chữ thường không dấu, số, gạch ngang hoặc gạch dưới. Không nhập tên miền, tham số, wildcard hoặc fragment. Build xác minh đích, chặn chuỗi chuyển hướng, trang đang dùng và đường dẫn hệ thống. Bản xuất tạo `out/_redirects` của Cloudflare cho cả hai dạng URL cũ và tự thêm 301 cho các trang công khai thiếu dấu / cuối. Không thay chuyển hướng giỏ hàng trong Worker.
- **Sitemap và robots**. Trang lấy canonical của URL khác và trang bị loại riêng khỏi chỉ mục không vào sitemap. `robots.txt` dẫn đến sitemap khi Yoast bật tính năng này trên bản production, bỏ khai báo ở bản preview. Meta robots và HTTP header toàn site vẫn khóa indexing.
- **Ảnh**. Sửa Alt Text tại Media Library hoặc ảnh sản phẩm WooCommerce. Bản xuất lọc ảnh theo trang, ảnh đại diện và thư viện sản phẩm, loại URL lặp trong mỗi trang, chỉ giữ ảnh nội bộ được render, bỏ ảnh khi có `noimageindex`. Ảnh trang trí giữ alt rỗng.

Dữ liệu nằm trong Settings API và snapshot. Sau khi lưu, chạy `pnpm sync:cms`, build và kiểm tra bản xuất. Không cần nhập nhóm ACF mới.

### Plugin 2.7.0 — Cài đặt → Là Vườn → Doanh nghiệp và dịch vụ

Tên và logo lấy từ Yoast → Site representation. Tên pháp lý `site_business_legal_name` tùy chọn. Khi chưa có tổ chức trong Yoast, không tạo doanh nghiệp, cửa hàng hay nhà cung cấp giả. Dùng `pnpm sync:cms` rồi build để cập nhật. Lưu nhóm không tự triển khai website.

| Trường sau tiền tố `site_business_` | Nơi sử dụng và cách nhập |
|---|---|
| `street`, `locality`, `region`, `country`, `postal` | Địa chỉ chung cho footer, Liên hệ 37, Organization và Store. Nhập trọn bộ, mã bưu chính tùy chọn. Khi trống dùng nhóm Liên hệ. Dữ liệu mẫu cũ được thay bằng địa chỉ Lâm Hà từ manifest. |
| `map`, `place_id`, `latitude`, `longitude` | Liên kết chỉ đường và Store. Ưu tiên URL Google Maps đã nhập, sau đó dùng tìm kiếm theo địa chỉ và Place ID nếu có. Chỉ xuất tọa độ khi có cả cặp hợp lệ. |
| `hours_1…7`, `price`, `area`, `channels` | Thứ hai đến chủ nhật, dùng giờ 24h như `07:00-11:30, 13:00-18:00`. Giờ và khu vực hiện ở Liên hệ. Các khu vực phân cách bằng dấu chấm phẩy. Khoảng giá là priceRange của Store. Bỏ hình thức tại cửa hàng sẽ bỏ Store và giờ đón khách. |
| `services` | Trang Hợp tác bán sỉ 296, sau danh mục. Mỗi hàng có tên, mô tả, URL trên lavuon.cafe, khu vực riêng và giá VND tùy chọn. Lưu để thêm hàng mới, xóa nội dung cả hàng để bỏ. Khi danh sách trống, dùng tiêu đề và mô tả của trang 296 làm dịch vụ duy nhất. Không tự đặt giá. |

Các trường dùng Settings API trong plugin, không cần nhập thêm nhóm ACF. Dữ liệu lấy cùng `site-settings`, không gọi thêm API khi khách xem trang.

Xem [bản đồ từ khóa và cách đối chiếu dữ liệu Google](seo-landing-pages.md).

## Tạm ngưng lập chỉ mục

Frontend đang đặt `noindex, nofollow` trong metadata và `public/_headers`. robots.txt cho crawler đọc các chỉ thị đó và khai báo `https://lavuon.cafe/sitemap.xml` khi Yoast cho xuất sitemap ở bản chính. Preview và bản tắt XML sitemaps không khai báo hay xuất tệp. WordPress đã bật **Settings → Reading → Discourage search engines**. Khi có quyết định mở index cho cửa hàng, cần rà metadata, HTTP header, cách đọc noindex của từng trang Yoast, sitemap và các kiểm tra xuất bản tĩnh. Giữ miền quản trị WordPress, trang thanh toán và bản xem trước ngoài chỉ mục.

## Cấu hình

- `wordpress/page-fields.json`: Page ID hoặc tên biến môi trường, đường dẫn frontend, tên field và nội dung ban đầu. Đổi slug WordPress không ảnh hưởng đường dẫn frontend. Khi tạo lại Page, cập nhật ID trong cấu hình tương ứng.
- `pnpm export:fields`: sinh `wordpress/acf-page-fields.json`; nhập qua **ACF → Tools → Import Field Groups**. Mỗi nhóm chỉ áp dụng cho đúng Page và bật **Show in REST API**. File chỉ định nghĩa field/default, không ghi đè nội dung đã lưu.
- Dùng ACF miễn phí từ nhà phát triển chính thức và Yoast SEO; không cần repeater hoặc page builder. Sau khi nhập nhóm field, mở từng Page và Save một lần để lưu các giá trị mặc định.
- API cùng `WOOCOMMERCE_API_BASE_URL`, mặc định `https://lavuon.cu.ma/index.php/wp-json/`. Không cần khóa WooCommerce hoặc tài khoản quản trị trong build.
- `pnpm sync:cms` bắt buộc đọc WordPress và tải đủ ảnh trước khi cập nhật snapshot chung. Khi muốn lưu dữ liệu cho kiểm tra ngoại tuyến, chạy lệnh này và đưa `wordpress/storefront-snapshot.json.gz` cùng các tệp sinh mới trong `src/data` vào lần phát hành.
- `pnpm dev` và `pnpm build` ở local thử lấy dữ liệu mới trước. Khi API trả `403`, timeout hoặc host tạm thời không truy cập được, lệnh thông báo và dùng bản dự phòng của cùng nguồn WordPress. Dữ liệu API sai schema vẫn làm lệnh dừng.
- Cloudflare Workers Builds đọc trực tiếp WordPress cho cả push Git và Deploy Hook. Tại máy phát triển, có thể dùng CMS_BUILD_SOURCE=snapshot để kiểm tra dữ liệu đã lưu.

Yoast cung cấp tiêu đề, mô tả SEO, Open Graph, X Cards, giới hạn bản xem trước của robots, ngày xuất bản/cập nhật, breadcrumb và loại trang trong schema. Next dùng canonical do Yoast đặt nếu URL thuộc miền công khai. Next giữ ngôn ngữ của storefront khi locale WordPress khác ngôn ngữ đang hiển thị. Ảnh chia sẻ riêng ưu tiên ảnh chọn trong Yoast, sau đó dùng ảnh ACF, ảnh WooCommerce hoặc ảnh đại diện bài viết tương ứng. Schema `WebSite`, `Organization`, `WebPage` và `BreadcrumbList` dùng đường dẫn storefront. Những URL quản trị và đối tượng nội bộ trong graph của Yoast chỉ phục vụ WordPress.

Chạy `pnpm test:pages`, `pnpm test:cms-export`, `pnpm build` và `pnpm check:static`. Bài kiểm tra export chạy trong bản sao tách biệt dưới `output/`. Chỉ phát hành bản build đã kiểm tra với nguồn CMS hoặc snapshot đã chọn.

### Trường SEO công khai bổ sung

Trang WordPress đã nối với storefront đọc ACF qua REST. Với sản phẩm WooCommerce, cài Là Vườn Site Settings 2.10.0 để dùng thêm trường ACF qua API SEO sản phẩm. Bật **Show in REST API** cho nhóm ACF công khai. Thêm trường cấp đầu kiểu Text hoặc Number và đặt tên theo mẫu `seo_meta_ten_truong`. Chỉ dùng dữ liệu công khai. Đặt tên bằng chữ thường ASCII, chữ số và gạch dưới, tối đa 80 ký tự sau tiền tố. Giá trị ngắn tối đa 512 byte.

Ví dụ, `seo_meta_geo__region` tạo thẻ `<meta name="geo.region" content="…">` trong head của trang tương ứng. Một gạch dưới thành dấu gạch ngang, hai gạch dưới thành dấu chấm. Trường trên trang hoặc sản phẩm ưu tiên hơn giá trị toàn site. Cần đồng bộ và build lại. Trường lạ của Yoast không tự trở thành tên thẻ HTML. Xem cảnh báo `[SEO]` khi build từ API. Không dùng cơ chế này để thay title, canonical, robots, Open Graph, Twitter hay JSON-LD. Những cấu trúc đó cần bộ xử lý riêng.

Hợp tác bán sỉ (296) trên `/cung-cap/` ẩn phần chứng chỉ mặc định. Sau khi xác minh, thay `wholesale_standards_intro` và ít nhất một `wholesale_standards_item_1…4`. Các dòng còn nguyên nội dung mẫu tiếp tục được ẩn. Sản phẩm Honey (21) giữ trạng thái chưa bán trong WooCommerce.

### Biểu mẫu liên hệ và thanh toán

- Liên hệ (37) và footer dùng danh sách chủ đề từ `contactTopics`, giữ mã `topic` và lựa chọn từ `chu-de`. Ô chọn dùng giao diện tỉnh/thành, không có tìm kiếm.
- `/thanh-toan/` dùng nội dung giao diện trong `OrderForm`, không có key ACF riêng. Ghi chú bảo mật nằm cuối phần thông tin giao hàng. Liên kết chỉnh giỏ nằm trên danh sách sản phẩm, chỉ kẻ hai đầu danh sách. Bỏ câu “Không cần thanh toán trước.”, giữ mô tả COD.

## Đối chiếu nội dung COD và liên hệ · 17/12/2026 · production

| Vị trí | Trang nguồn và key | Thay đổi và thao tác quản trị |
| --- | --- | --- |
| Giỏ và `/thanh-toan/` | WooCommerce → Sản phẩm, Store API `id` → `wooId`, `slug`, `variations[].id`, thuộc tính Khối lượng, `prices.price`, `is_in_stock`, `is_purchasable` | Đồng bộ catalog khi đổi giá, quy cách hoặc trạng thái sản phẩm. Người bán kiểm tra giá và tồn kho khi xử lý yêu cầu trong Woo. |
| Phí, ngưỡng và trạng thái nhận đơn | `GET /api/checkout-config`, `freeShippingThreshold`, `CHECKOUT_PAUSED` | Worker trả phí dự kiến và công tắc nhận yêu cầu. Người bán đối chiếu WooCommerce → Cài đặt → Giao hàng, COD, tiền tệ và thuế khi xử lý đơn. |
| Lỗi form, biên nhận và giỏ đã đổi | `OrderForm`, `CheckoutPage`, `POST /api/orders`, `reference_conflict` | Tại `/thanh-toan/`, nếu mất phản hồi giữ giỏ và mã. Nút “Gửi lại yêu cầu” chỉ gửi dữ liệu khớp dấu kiểm tra đã lưu. Nếu khác thông tin, mã cũ hoặc xung đột 409, liên hệ kiểm tra đơn. Giữ thao tác “Tôi đã đối soát với cửa hàng”. Các nhãn thuộc frontend, không thêm trường ACF. |
| Zalo sau khi tiếp nhận | `order_notifications`, Bot của chủ cửa hàng, ZBS OA `customer_name`, `order_code` | Tin chỉ báo đã nhận yêu cầu COD. Tạo mẫu ZBS được duyệt theo hai tham số này trước khi bật. Không dùng `site_zalo_url` của trang Liên hệ để xác định người nhận. Không chỉnh WordPress. |
| Trang Liên hệ và footer | Cài đặt Là Vườn, `site_contact_name`, `site_contact_phone`, `site_contact_submit`. Trang Liên hệ dùng `contact_message_label` | POST /api/contact gửi chủ đề, họ tên, điện thoại, sản phẩm và nội dung tới bot của cửa hàng. |
| Header toàn site | Trang cấu hình chung, `site_nav_order` và nhãn điều hướng hiện có | Khi cuộn xuống, áp dụng ngưỡng 80% chiều cao khung nhìn theo [quy ước bố cục](section-layout.md). Giữ nguyên nội dung và thứ tự menu. |
| Header trên điện thoại | Nhãn cố định trong `SiteHeader` và `CartLink` | Dưới 48rem, ẩn chữ Menu và Giỏ hàng, giữ biểu tượng, số lượng và tên truy cập. Không cần sửa WordPress hay `site_drawer_cart` trong menu phụ. |

Các thay đổi trên dùng dữ liệu hiện có. Không đổi manifest, JSON ACF hoặc dữ liệu WordPress đang chạy.

## Tra cứu đơn hàng

Trên form tra cứu, liên hệ và thanh toán, Turnstile nằm dưới nút gửi và chỉ mở vùng xác minh khi cần tương tác. Phần này do frontend quản lý, không có trường WordPress.

Tại `/tra-cuu-don-hang/`, form nằm bên trái và giữ vị trí khi cuộn. Cột phải dùng hình phiếu giấy SVG trang trí trong `page.tsx` khi chưa có kết quả. Trên màn hình hẹp, kết quả nằm dưới form. Không cần thêm trường WordPress.

| Nguồn | Key và vị trí | Cách dùng |
|---|---|---|
| Ô “Mã đơn hàng” tại `/tra-cuu-don-hang/` | `OrderLookup`, trường `code` của frontend | Gợi ý `XXXXXXXXXX`. Chỉ nhận chuỗi 1–25 chữ số liền nhau, giữ số 0 đầu. Xác minh số điện thoại và Turnstile khi gửi. |
| Phiếu kết quả tra cứu và biên nhận | `OrderSummary`, danh mục WooCommerce, D1 và `order_snapshots` | Cùng bố cục mã đơn, ảnh sản phẩm khớp tên, số gói, tiền hàng, phí giao, tổng. Tra cứu hiển thị mốc cập nhật, điều chỉnh và tiền hoàn khi có. Giữ giá đã ghi nhận, không lấy lại giá hiện hành. |
| Menu phụ trên toàn site | `SiteMenu`, giữa `site_drawer_cart` và `site_nav_faq` | “Tra cứu đơn hàng” dẫn tới `/tra-cuu-don-hang/`. Nhãn và đường dẫn cố định như ở footer, không thuộc `site_nav_order` trong WordPress. |
| WooCommerce → Orders → Chi tiết đơn | Plugin **Là Vườn – Đồng bộ tra cứu đơn hàng** 1.2.0, số đơn Woo | Bỏ “Mã tra cứu cấp lại”. Sau khi xác minh khách, cung cấp mã đơn. Với đơn web dùng số do D1 cấp. Đơn tạo thủ công dùng số Woo gốc sau đồng bộ. Thay đổi số điện thoại hoặc xóa đơn có hiệu lực tra cứu khi D1 nhận bản cập nhật. |
| WooCommerce và Cloudflare D1 | Woo REST riêng, `wc/v3/lavuon-sync`, `lavuon_reference`, `order_snapshots` | Trang `/tra-cuu-don-hang/` đọc trạng thái, số đơn, mặt hàng, số lượng, phí giao, tổng tiền, tiền đã hoàn, thời gian cập nhật. Trước lần đồng bộ đầu tiên, hiển thị yêu cầu và giá dự kiến từ `order_requests`. Sửa đơn trong WooCommerce. |
| Checkout, trang tra cứu, chính sách và bảo mật | `POST /api/orders` trả `orderNumber`, `POST /api/order-lookup` nhận `code`, `phone`, `turnstileToken` | Biên nhận và bản TXT ở `/thanh-toan/` chỉ dùng mã đơn để tra cứu. `/chinh-sach/` và `/bao-mat/` hướng dẫn tra cứu và bảo vệ thông tin đơn. Nhãn do frontend quản lý. Không đổi manifest hay schema ACF. |
| Cài đặt Là Vườn → Chính sách | `site_policy_retention`, `site_policy_recipients` | Khi xác định thời hạn lưu, tính cả bản sao tra cứu ở D1 và dữ liệu Woo. Khi xử lý yêu cầu xóa, đối chiếu cả yêu cầu gốc và bản sao sau đồng bộ. |

Xem [cách triển khai và kiểm tra đồng bộ](cod-checkout.md#tra-cứu-và-đồng-bộ-đơn).

## Mã đơn hàng trên website

| Trang nguồn | Key | Vị trí và nội dung |
|---|---|---|
| WooCommerce → Orders | `_lavuon_order_number`, bộ lọc `woocommerce_order_number` | Plugin đồng bộ 1.1.0 hiển thị và cho tìm mã do D1 cấp, ví dụ `2612290015`. Woo vẫn dùng ID riêng cho đường dẫn quản trị. Đơn nhập tay trong Woo giữ số cũ. |
| WooCommerce → Thông báo Zalo | ACF Options `lavuon_zalo_owner_template`, `wordpress/zalo-template.json`, `acf-zalo.json` | Plugin Zalo 1.3.0. Tin HTML nội bộ nhóm mã và giờ nhận đơn, thông tin người đặt, số gói và từng sản phẩm, tiền hàng và phí, tổng tạm tính in đậm rồi liên kết danh sách đơn. Các nhóm cách nhau một dòng trống. Worker cũ nhận văn bản thường. |
| Biên nhận, tệp TXT, trang tra cứu | `orderNumber` và `number` | Dùng cùng mã đơn từ lúc D1 ghi nhận đến sau khi đồng bộ Woo. Mã nhận tin Zalo vẫn dành riêng cho bot. Khi chưa rõ kết quả, bấm “Gửi lại yêu cầu” với thông tin cũ. |
| Phiếu xác nhận tại `/thanh-toan/` sau khi gửi đơn | WooCommerce → Sản phẩm, `name`, `image`, `sizeLabel` của lựa chọn đã đặt | `OrderReceipt` giữ các dòng hàng lúc gửi để hiển thị ảnh, tên, khối lượng, số gói và thành tiền sau khi xóa giỏ. Ảnh minh họa có alt rỗng vì tên hàng nằm ngay bên cạnh. Họa tiết cành cà phê dùng chung của giao diện. |
| Tổng tiền và giao hàng trên phiếu và tệp TXT | `shippingFee`, `freeShippingThreshold` từ cấu hình checkout, `site_policy_carrier`, `site_policy_delivery`, `site_policy_tax` từ Cài đặt → Là Vườn → Chính sách bán hàng | Phiếu dùng phí lúc gửi. Phí bằng 0 hiện “Miễn phí”. Nếu chưa xác định phí, phí và tổng hiện “Chờ xác nhận”. Chỉ hiện các dòng chính sách có nội dung khác `[trống]`. Tiêu đề, trạng thái nhận yêu cầu, COD, nút tra cứu, tải tệp và tiếp tục mua sắm do frontend quản lý. Không thêm trường ACF. |
| Liên hệ (37), Hỏi đáp | `contact_intro_1`, `q27` (508), `q29` (509), `post-565`, `post-566` | Dùng “mã đơn hàng” khi liên hệ hỗ trợ, sửa đơn, đổi trả và xác nhận. Câu 566 hướng dẫn gửi lại khi mất mạng. Các trang chính sách mua hàng và bảo mật dùng cùng tên gọi. |
