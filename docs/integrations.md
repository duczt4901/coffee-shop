# Các kết nối cần hoàn tất

Danh sách duy nhất để theo dõi kết nối nghiệp vụ. Cập nhật trạng thái, đích nhận và bước kiểm chứng ở đây mỗi khi nối thêm dịch vụ; không lưu token, mật khẩu hoặc dữ liệu khách hàng trong tài liệu.

## GA4

Đã chuẩn bị trên website các liên kết từ bài viết đến sản phẩm và tư vấn. Khi khách cho phép, `navigation_click` và `quote_click` dùng `placement=guide` bên trong chuyên mục. Chưa liên kết tài khoản Google ngoài GA4. Xem [hướng dẫn đối chiếu truy vấn và đơn theo trang đích](seo-landing-pages.md).

1. Luồng Web của `https://lavuon.cafe` dùng mã `G-JXNZSSB3G4`. Trong [Google Analytics](https://analytics.google.com/), vào Admin → Data streams → Web → chọn luồng → Enhanced measurement → ⚙️.
2. Giữ **Enhanced measurement** bật. Vào **Page views → Show advanced settings** và tắt **Page changes based on browser history events** vì website đã tự gửi lượt xem khi chuyển trang. Khuyến nghị chỉ giữ thêm **Scrolls**, tắt **Form interactions**, **Site search**, **Outbound clicks**, **File downloads** và **Video engagement** để hạn chế thu tự động dữ liệu ngoài các sự kiện đã chọn. Nhấn **Save**. [Lượt xem trang](https://developers.google.com/analytics/devguides/collection/ga4/views) và [các sự kiện tự động](https://support.google.com/analytics/answer/9216061?hl=en).
   - Website đặt `send_page_view: false` bằng `gtag("set", …)` trước `gtag("js", …)`, đồng thời giữ cờ này trong `config`. Chỉ đặt trong `config` có thể khiến thẻ liên kết gửi lượt đầu trước khi nhận cấu hình.
   - Khi kiểm tra, đếm sự kiện `page_view` trong cả URL lẫn nội dung các yêu cầu `collect` vì Google tag có thể gửi nhiều sự kiện cùng lúc. Mở trang sản phẩm → Mua ngay → đổi số lượng → Quay lại phải có tổng cộng 3 lượt khi đã đồng ý. Đổi số lượng không tạo lượt mới. Tải lại trang tạo thêm 1 lượt.
3. Build production mặc định dùng mã trên khi biến `NEXT_PUBLIC_GA4_MEASUREMENT_ID` chưa khai báo. Đặt biến thành chuỗi rỗng để tắt, sau đó build và triển khai lại. Bản preview luôn tắt. Mã thật chỉ tải Google tag trên `lavuon.cafe` khi khách đồng ý. Khách có thể rút quyền ở footer. Khi thử local, dùng mã giả trong `.env.local` và chặn kết nối Google.
4. Worker đã khai báo `GA4_MEASUREMENT_ID` trong `wrangler.jsonc`. Nếu đổi luồng, cập nhật cả mã Worker và frontend. Để đo đơn COD hoàn tất, áp dụng lần lượt `0006_analytics.sql` và `0007_checkout_type.sql` cho D1 `lavuon-orders` trước khi triển khai Worker. Bản ghi cũ giữ nguồn thanh toán trống. Trong luồng Web, tạo khóa bí mật Measurement Protocol và lưu vào secret Worker `GA4_API_SECRET`. Không đưa khóa này vào frontend hay Git. [Hướng dẫn Measurement Protocol](https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events).
5. Đối chiếu Realtime sau khi cho phép. Thử từ chối ở trình duyệt mới và rút quyền khi đã đồng ý. Theo dõi riêng `order_accepted` (yêu cầu được tiếp nhận), `generate_lead` (form tư vấn gửi thành công) và `purchase` (đơn WooCommerce ở trạng thái `completed` với số tiền hoàn bằng 0). Cửa hàng cần dùng `completed` khi đã thu COD để chỉ số này phản ánh tiền đã thu. Hoàn tiền sau khi đã gửi sự kiện cần đối chiếu trong WooCommerce.

Trong Quản trị → Định nghĩa tùy chỉnh, tạo các phương diện phạm vi sự kiện cho `placement`, `topic`, `product`, `action`, `field`, `reason`, `attempt`, `destination`, `channel`. Dùng Khám phá → Phễu để lập ba báo cáo.

| Báo cáo | Các bước | Phân tích |
| --- | --- | --- |
| Qua giỏ | `view_item` → `add_to_cart` → `begin_checkout` → `order_accepted` → `purchase` | `checkout_type` là `cart` từ lúc thêm vào giỏ. |
| Mua ngay | `view_item` → `buy_now` → `begin_checkout` → `order_accepted` → `purchase` | `checkout_type` là `buy_now` từ lúc bấm mua. Chỉ tính sản phẩm đặt riêng. Để phân nhóm trong báo cáo GA4, đăng ký `checkout_type` làm phương diện tùy chỉnh ở phạm vi sự kiện. |
| Bán sỉ | `quote_click` → `contact_form_view` → `generate_lead` | Lọc `topic` là `ban-si` hoặc `mau-thu`. So sánh nguồn và phương tiện của phiên. |
| Thanh toán mobile | `begin_checkout` → `address_open` (city) → `address_select` (city) → `address_select` (ward) → `checkout_submit` → `order_accepted` | Tách theo loại thiết bị và xem `checkout_error` theo `reason`. |

Worker lưu mã khách GA4 và mã rút quyền riêng trong D1 tối đa 30 ngày, tách khỏi thông tin đơn. Khi nhận yêu cầu rút quyền, Worker xóa liên kết đang chờ của trình duyệt đó. Nếu mất mạng, trình duyệt thử gửi lại yêu cầu khi có mạng hoặc khi vào lại trang. Việc rút quyền không xóa sự kiện đã gửi trước đó.

## Trạng thái hiện tại

Frontend vẫn là Next static export. Ngày 18/11/2026 đã đọc thành công Store API của `lavuon.cu.ma`: bốn sản phẩm, đúng giá/slug/thuộc tính và ảnh. `pnpm build` lấy catalog và mirror ảnh trước khi xuất trang; snapshot `src/data/products.ts` dùng chung cho UI, giỏ và Worker. Đồng thời lấy 179 text field ACF, 43 vị trí ảnh và Yoast từ 6 Pages vào `src/data/page-content.ts` / `src/data/page-images.ts`; ảnh được mirror cục bộ khi build. Đã nhập các nhóm ACF ảnh và lưu ảnh cảnh mới trên Trang chủ. Frontend tạm noindex/nofollow; WordPress đã bật Discourage search engines. Xem [catalog WooCommerce build-time](wordpress-catalog.md) và [nội dung trang](wordpress-pages.md). Blog vẫn opt-in qua biến riêng; báo cáo [headless-wordpress.md](headless-wordpress.md) ghi trạng thái lịch sử ngày 14/11. Xem trạng thái checkout local dưới đây.

| Trạng thái | Hạng mục | Điểm nối / cấu hình | Cần chốt và nghiệm thu |
|---|---|---|---|
| Một phần | Domain website | `src/data/db.json` → `https://lavuon.cafe`; Cloudflare custom domain/DNS/TLS | Canonical được cấu hình; DNS, TLS và www redirect chưa được kiểm chứng. Rebuild static sau khi đổi. |
| Đã nối catalog và nội dung trang / blog tùy chọn | WordPress/WooCommerce | `scripts/generate-products.mjs`, `scripts/generate-pages.mjs`, `src/lib/wordpress.ts`; `WOOCOMMERCE_API_BASE_URL` build-time | Catalog, media, ACF và Yoast được đồng bộ khi build. Sửa trong Pages → Coffee-shop fields / Yoast → Save, rồi rebuild/deploy. Blog dùng `WORDPRESS_API_BASE_URL` riêng. |
| Tư vấn qua Zalo Bot | Trang Liên hệ và footer | Worker dùng `ZALO_BOT_TOKEN`, `ZALO_CHAT_ID`, khóa Turnstile và binding `CONTACT_RATE_LIMITER` | GET /api/contact trả khóa công khai. POST xác minh lượt gửi rồi chuyển tin nhắn văn bản đến chat chủ cửa hàng. |
| Production 17/12/2026 | Đơn WooCommerce | Worker, hook `lavuon-order-guard.php`, `WOO_ORDER_ENDPOINT`, `WOO_CONSUMER_KEY`, `WOO_CONSUMER_SECRET` | Dùng khóa mới theo môi trường. Nghiệm thu giá, tồn kho, email và mất phản hồi theo [hướng dẫn COD](cod-checkout.md). |
| Bản chờ cửa hàng xác nhận | Checkout | `/thanh-toan/`, `GET /api/checkout-config`, `POST /api/orders`, Turnstile và hai bộ giới hạn tốc độ | Cập nhật plugin bảo vệ 1.1.0 trước. Worker đọc cấu hình cục bộ, dùng `CHECKOUT_PAUSED` và chỉ gửi một POST Woo với trạng thái `lavuon-review`. Người bán xác minh trước khi duyệt. |
| Production 17/12/2026 | COD và giao hàng | Cổng COD, `WOO_VN_ZONE_ID` | Vùng VN miễn phí từ 500.000 ₫. Dưới ngưỡng chờ xác nhận qua điện thoại. |
| Lỗi gửi thư trên hosting | Email đơn hàng | WooCommerce → Settings → Emails | Cấu hình người nhận thông báo đơn mới và xác nhận email đến hộp thư thật. Thư đơn mới và hủy đơn #480 đều lỗi như #477. Cần tra đơn trực tiếp trong WooCommerce. |
| Một phần | Liên hệ/social | `src/data/contact.ts`: Zalo/điện thoại `0356597539`, dùng trong giỏ, footer và trang liên hệ | Đã gắn `https://zalo.me/0356597539` theo số client cung cấp; chưa xác minh tài khoản Zalo. Email, Facebook và địa chỉ vẫn chờ thông tin thật. |
| Một phần | Hosting / rebuild | Cloudflare Static Assets + Worker; `out/`; `.github/workflows/static-build.yml` | Cloudflare Builds nối `duczt4901/coffee-shop`, production branch `main`, build `pnpm run build`, deploy `pnpm exec wrangler deploy`; đã kiểm tra trong dashboard. API công khai có mặc định trong prebuild, không cần secret. Không đưa secret vào `NEXT_PUBLIC_*`. |

## Cách hoàn tất một kết nối

1. Chốt đích nhận và hợp đồng request/response trước khi bật control.
2. Cấu hình trên staging; rebuild nếu biến dùng trong static HTML/client bundle.
3. Kiểm tra thành công, lỗi, timeout, submit lặp và refresh; không gửi dữ liệu khách thật khi test.
4. Chỉ đánh dấu **Đã kết nối** khi đã xác minh đích nhận thực sự lưu/nhận dữ liệu; ghi ngày và bằng chứng không chứa thông tin nhạy cảm.
5. Ghi cách rollback và cập nhật dòng tương ứng trong bảng này.
