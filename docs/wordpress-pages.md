# Nội dung trang và Yoast

WordPress quản lý chữ và ảnh; React giữ bố cục, liên kết, hiệu ứng và thứ bậc heading. `pnpm build` lấy dữ liệu, tải ảnh được chọn về asset cục bộ, lưu snapshot `src/data/page-content.ts` và `src/data/page-images.ts` rồi xuất HTML. Khách truy cập không cần kết nối WordPress để đọc các trang này.

Đã cấu hình ACF 6.8.11, Yoast và 179 field trên 6 Pages; build với CMS thật đã qua ngày 18/11/2026. Chưa cấu hình webhook tự rebuild hoặc deploy production.

| Trang website | WordPress Page ID |
| --- | --- |
| `/` | 24 — Trang chủ |
| `/ve-chung-toi/` | 28 — Về chúng tôi |
| `/cau-chuyen/` | 31 — Câu chuyện |
| `/san-pham/` | 34 — Sản phẩm |
| `/lien-he/` | 37 — Liên hệ |
| `/faq/` | 40 — Câu hỏi thường gặp |
| `/cung-cap/` | 296 — Hợp tác bán sỉ |
| Toàn site | 293 — Thông tin website |

## Cài đặt lại nhóm field trên CMS khác

Hai Page và các nhóm field đã được tạo trên WordPress La Vườn. Khi dùng CMS khác hoặc cần cài lại, dùng các bước sau.

1. Tạo hoặc dùng lại hai Page công khai **Thông tin website** và **Hợp tác bán sỉ**. Lấy ID từ `post=…` trong URL màn hình Edit. Đây là các trang nguồn dữ liệu của frontend.
2. Đặt `WORDPRESS_SITE_PAGE_ID` và `WORDPRESS_WHOLESALE_PAGE_ID` trong `.env.local` nếu CMS dùng ID khác, sau đó chạy `pnpm export:fields`. La Vườn dùng mặc định 293 và 296. Với URL CMS khác và ID để trống, lệnh chỉ xuất các nhóm cho sáu trang cũ.
3. Nhập cả `wordpress/acf-page-fields.json` và `wordpress/acf-page-images.json` qua **ACF → Tools → Import Field Groups**. Khóa của các field hiện có được giữ lại. Kiểm tra **Show in REST API** cho các nhóm mới.
4. Mở hai Page mới. Điền địa chỉ và email công khai trong **Thông tin website**, chọn các mục menu cần hiển thị, rồi lưu cả hai Page. Địa chỉ và email chính trên Page Liên hệ chỉ phục vụ quá trình chuyển tiếp. Sau khi kích hoạt **Thông tin website**, xóa một giá trị ở trang này sẽ ẩn thông tin tương ứng ở cả footer và Liên hệ.
5. Chạy `pnpm sync:pages` để xác minh dữ liệu, rồi build/deploy. Nếu đổi ID, đặt cùng hai biến trong môi trường build Cloudflare và GitHub Actions.

## Sửa nội dung

1. Vào **Pages → chọn trang → Edit**.
2. Tìm nhóm **Coffee-shop · tên trang** ở phần Meta Boxes phía dưới editor. Sửa các field text/textarea. Nhãn có đoạn chữ hiện tại giúp tìm đúng vị trí; `h1`, `h2`, `em` chỉ vị trí hoặc phần chữ nghiêng trong giao diện.
3. Trong Yoast, sửa **SEO title**, **Meta description**, và tiêu đề/mô tả chia sẻ mạng xã hội nếu cần.
4. Bấm **Save**, rồi chạy build/deploy coffee-shop. Save ở WordPress chưa tự kích hoạt deploy.

Các phần heading có chữ nghiêng hoặc xuống dòng được chia thành nhiều field để giữ nguyên thiết kế. Field chữ chỉ nhận văn bản. Field tùy chọn cho phép để trống. Các field mới dùng giá trị mặc định khi nhóm cũ chưa trả về key. Build sẽ báo lỗi nếu thiếu field cũ, email có định dạng sai, nhóm ACF của một Page đã cấu hình chưa có dữ liệu, hoặc API lỗi.

**Trang chủ** có các field cho thanh Quyền lợi, phần Hành trình, ảnh và video hero. Khối giới thiệu đầu trang đọc từ **Về chúng tôi**. Tiêu đề và mô tả `featured_*` trên WordPress hiện phục vụ trang **Câu chuyện**, còn nút sản phẩm dùng chung. Field thuộc section đang tắt có ghi chú trong ACF.

**Hợp tác bán sỉ** có field riêng cho hero, catalogue, bốn bước và phần liên hệ. Chọn các câu muốn hiển thị từ FAQ trong field **Hỏi đáp**. Bỏ chọn toàn bộ để ẩn phần này. Đổi câu hỏi và câu trả lời tại trang FAQ. Dùng `{free_shipping}` trong nội dung Quyền lợi hoặc FAQ để hiển thị ngưỡng miễn phí giao hàng từ quy tắc đặt hàng. Tên, giá, thuộc tính, tình trạng bán và ảnh theo sản phẩm sửa trong WooCommerce.

## Sửa ảnh

1. Mở **Pages → Edit → Meta Boxes → Coffee-shop · Ảnh · tên trang**.
2. Chọn **Add Image** hoặc sửa ảnh đang có; tải file hoặc chọn từ Media Library. Để trống dùng ảnh mặc định trong code.
3. **Save**, sau đó kích hoạt build/deploy Cloudflare thủ công. WordPress Save chưa tự kích hoạt build.

Trang chủ có ảnh cảnh ba túi/phin, ảnh chờ video, ảnh nội dung và ba lớp hạt desktop/mobile. Ảnh dưới footer có ô riêng ở **Thông tin website**. Trong đó cũng có ảnh wordmark header và ảnh chia sẻ mặc định. Liên hệ và FAQ có ảnh đầu trang tùy chọn. Mỗi trang có ô ảnh chia sẻ riêng. Với ảnh mang nội dung, điền **Alt Text** trong Media Library trước khi lưu. Với ảnh nền dùng để trang trí, frontend dùng alt rỗng.

Ảnh cảnh túi là một ảnh chụp chung để giữ bóng đổ trên cùng mặt bàn; ba nhóm hạt tiếp tục parallax riêng. Giữ tỷ lệ và khoảng trống khi thay ảnh cảnh/lớp hạt, dùng PNG/WebP nền trong suốt cho các nhóm hạt. Build kiểm tra attachment ID, nguồn cùng CMS, định dạng JPEG/PNG/WebP, giới hạn 10MB và 40 megapixel; lỗi ảnh dừng build, giữ bản deploy trước.

`wordpress/page-image-fields.json` và `wordpress/page-video-fields.json` định nghĩa vị trí media. `pnpm export:fields` sinh `wordpress/acf-page-images.json`, gồm cả video. Video hero nhận MP4 tối đa 20 MB và được lưu cùng bản build. Dùng H.264 để tương thích trình duyệt; ảnh poster vẫn hiển thị trước khi video phát.

## Tạm ngưng lập chỉ mục

Frontend đang đặt `noindex, nofollow` trong metadata và `public/_headers`; robots.txt cho crawler đọc các chỉ thị đó nhưng không quảng bá sitemap. WordPress đã bật **Settings → Reading → Discourage search engines**. Khi mở index lại, cần đổi cả metadata/headers và thiết lập WordPress, rồi rebuild/deploy. Không dùng robots.txt Disallow toàn site thay cho noindex vì crawler sẽ không đọc được chỉ thị loại khỏi kết quả tìm kiếm.

## Cấu hình

- `wordpress/page-fields.json`: Page ID hoặc tên biến môi trường, đường dẫn frontend, tên field và nội dung ban đầu. Đổi slug WordPress không ảnh hưởng đường dẫn frontend. Khi tạo lại Page, cập nhật ID trong cấu hình tương ứng.
- `pnpm export:fields`: sinh `wordpress/acf-page-fields.json`; nhập qua **ACF → Tools → Import Field Groups**. Mỗi nhóm chỉ áp dụng cho đúng Page và bật **Show in REST API**. File chỉ định nghĩa field/default, không ghi đè nội dung đã lưu.
- Dùng ACF miễn phí từ nhà phát triển chính thức và Yoast SEO; không cần repeater hoặc page builder. Sau khi nhập nhóm field, mở từng Page và Save một lần để lưu các giá trị mặc định.
- API cùng `WOOCOMMERCE_API_BASE_URL`, mặc định `https://lavuon.cu.ma/index.php/wp-json/`. Không cần khóa WooCommerce hoặc tài khoản quản trị trong build.
- `pnpm sync:pages`: cập nhật snapshot để kiểm tra mà chưa deploy.

Yoast cung cấp tiêu đề và mô tả SEO/mạng xã hội cho các Page công khai của frontend. Ảnh chia sẻ lấy từ ACF, ảnh sản phẩm lấy từ WooCommerce, ảnh bài viết lấy từ ảnh đại diện WordPress. Ảnh bài viết dùng URL HTTPS cùng máy chủ với blog. Canonical, robots và JSON-LD do frontend quản lý.

Kiểm tra: `pnpm test:pages`, `pnpm test:cms-export`, `pnpm build`, `pnpm check:static`. Bài kiểm tra export dùng CMS fixture và khôi phục snapshot nguồn; cần build lại bằng CMS thật trước khi deploy.
