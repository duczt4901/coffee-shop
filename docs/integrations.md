# Các kết nối cần hoàn tất

Danh sách duy nhất để theo dõi kết nối nghiệp vụ. Cập nhật trạng thái, đích nhận và bước kiểm chứng ở đây mỗi khi nối thêm dịch vụ; không lưu token, mật khẩu hoặc dữ liệu khách hàng trong tài liệu.

## Trạng thái hiện tại

Frontend vẫn là Next static export. Ngày 18/11/2026 đã đọc thành công Store API của `lavuon.cu.ma`: bốn sản phẩm, đúng giá/slug/thuộc tính và ảnh. `pnpm build` lấy catalog và mirror ảnh trước khi xuất trang; snapshot `src/data/products.ts` dùng chung cho UI, giỏ và Worker. Đồng thời lấy 179 text field ACF, 43 vị trí ảnh và Yoast từ 6 Pages vào `src/data/page-content.ts` / `src/data/page-images.ts`; ảnh được mirror cục bộ khi build. Đã nhập các nhóm ACF ảnh và lưu ảnh cảnh mới trên Trang chủ. Frontend tạm noindex/nofollow; WordPress đã bật Discourage search engines. Xem [catalog WooCommerce build-time](wordpress-catalog.md) và [nội dung trang](wordpress-pages.md). Blog vẫn opt-in qua biến riêng; báo cáo [headless-wordpress.md](headless-wordpress.md) ghi trạng thái lịch sử ngày 14/11. Xem trạng thái checkout local dưới đây.

| Trạng thái | Hạng mục | Điểm nối / cấu hình | Cần chốt và nghiệm thu |
|---|---|---|---|
| Một phần | Domain website | `src/data/db.json` → `https://lavuon.cafe`; Cloudflare custom domain/DNS/TLS | Canonical được cấu hình; DNS, TLS và www redirect chưa được kiểm chứng. Rebuild static sau khi đổi. |
| Đã nối catalog và nội dung trang / blog tùy chọn | WordPress/WooCommerce | `scripts/generate-products.mjs`, `scripts/generate-pages.mjs`, `src/lib/wordpress.ts`; `WOOCOMMERCE_API_BASE_URL` build-time | Catalog, media, ACF và Yoast được đồng bộ khi build. Sửa trong Pages → Coffee-shop fields / Yoast → Save, rồi rebuild/deploy. Blog dùng `WORDPRESS_API_BASE_URL` riêng. |
| Soạn tin Zalo / endpoint tùy chọn | Form tư vấn toàn site | `NEXT_PUBLIC_CONTACT_ENDPOINT` (build-time, để trống mặc định) | Chỉ dùng URL HTTPS tuyệt đối, không kèm thông tin đăng nhập hay fragment. Nếu trống hoặc sai, khách tự gửi bản nháp qua Zalo. Bản nháp dùng loại hạt từ `?hat=` và nội dung thử hạt nếu có `mau-thu=1`, mặc định là báo giá sỉ với nhóm hạt hợp lệ. POST form-urlencoded chỉ có `name` và `contactInfo` cho đến khi thống nhất hợp đồng với bên nhận. Bên nhận xác thực, xử lý spam và hiển thị kết quả. |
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
