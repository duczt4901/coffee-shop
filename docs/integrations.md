# Các kết nối cần hoàn tất

Danh sách duy nhất để theo dõi kết nối nghiệp vụ. Cập nhật trạng thái, đích nhận và bước kiểm chứng ở đây mỗi khi nối thêm dịch vụ; không lưu token, mật khẩu hoặc dữ liệu khách hàng trong tài liệu.

## Trạng thái hiện tại

Frontend vẫn là Next static export. Ngày 18/11/2026 đã đọc thành công Store API của `lavuon.cu.ma`: bốn sản phẩm, đúng giá/slug/thuộc tính và ảnh. `pnpm build` lấy catalog và mirror ảnh trước khi xuất trang; snapshot `src/data/products.ts` dùng chung cho UI, giỏ và Worker. Đồng thời lấy 179 text field ACF, 43 vị trí ảnh và Yoast từ 6 Pages vào `src/data/page-content.ts` / `src/data/page-images.ts`; ảnh được mirror cục bộ khi build. Đã nhập các nhóm ACF ảnh và lưu ảnh cảnh mới trên Trang chủ. Frontend tạm noindex/nofollow; WordPress đã bật Discourage search engines. Xem [catalog WooCommerce build-time](wordpress-catalog.md) và [nội dung trang](wordpress-pages.md). Blog vẫn opt-in qua biến riêng; báo cáo [headless-wordpress.md](headless-wordpress.md) ghi trạng thái lịch sử ngày 14/11. Theo dõi phiên bản triển khai trong Git/Cloudflare Builds; thanh toán chưa tích hợp.

| Trạng thái | Hạng mục | Điểm nối / cấu hình | Cần chốt và nghiệm thu |
|---|---|---|---|
| Một phần | Domain website | `src/data/db.json` → `https://lavuon.cafe`; Cloudflare custom domain/DNS/TLS | Canonical được cấu hình; DNS, TLS và www redirect chưa được kiểm chứng. Rebuild static sau khi đổi. |
| Đã nối catalog và nội dung trang / blog tùy chọn | WordPress/WooCommerce | `scripts/generate-products.mjs`, `scripts/generate-pages.mjs`, `src/lib/wordpress.ts`; `WOOCOMMERCE_API_BASE_URL` build-time | Catalog, media, ACF và Yoast được đồng bộ khi build. Sửa trong Pages → Coffee-shop fields / Yoast → Save, rồi rebuild/deploy. Blog dùng `WORDPRESS_API_BASE_URL` riêng. |
| Soạn tin Zalo / endpoint tùy chọn | Form tư vấn toàn site | `NEXT_PUBLIC_CONTACT_ENDPOINT` (build-time, để trống mặc định) | Chỉ dùng URL HTTPS tuyệt đối, không kèm thông tin đăng nhập hay fragment. Nếu trống hoặc sai, khách tự gửi bản nháp qua Zalo. Loại hạt từ `?hat=` đi vào bản nháp. POST form-urlencoded chỉ có `name` và `contactInfo` cho đến khi thống nhất hợp đồng với bên nhận. Bên nhận xác thực, xử lý spam và hiển thị kết quả. |
| Đã có trong repo / chờ cấu hình hosting | Đơn hàng WooCommerce | Bộ nối WordPress, `WOO_ORDER_ENDPOINT` và `WOO_ORDER_SECRET` | Cài bộ nối và cấu hình secret trên staging. Xác nhận một đơn đúng biến thể và giá xuất hiện trong WooCommerce, thử lại cùng ID và kiểm chứng backup. Xem [triển khai COD](cod-checkout.md). |
| Đã có trong repo / chờ nghiệm thu staging | API checkout | `/thanh-toan/`, `GET /api/checkout-config`, `POST /api/orders`; `ORDER_RATE_LIMITER`, Workers Logs | Worker đối chiếu snapshot catalog và gửi yêu cầu ghi đơn sang WooCommerce. Kiểm tra `429`, `503`, retry và request log trên staging trước khi mở COD. |
| Đã có trong repo / chờ cấu hình hosting | Bật nhận COD và phí giao hàng | WooCommerce → Đặt hàng Là Vườn | Tùy chọn riêng cho `lavuon.cafe` gồm bật nhận đơn, ngưỡng miễn phí và phí cố định. Phí để trống dưới ngưỡng nghĩa là chờ cửa hàng xác nhận. |
| Chờ nghiệm thu | Email đơn hàng | WooCommerce → Settings → Emails | Cấu hình người nhận thông báo đơn mới và xác nhận email đến hộp thư thật. Khi email chậm, tra đơn trực tiếp trong WooCommerce. |
| Một phần | Liên hệ/social | `src/data/contact.ts`: Zalo/điện thoại `0356597539`, dùng trong giỏ, footer và trang liên hệ | Đã gắn `https://zalo.me/0356597539` theo số client cung cấp; chưa xác minh tài khoản Zalo. Email, Facebook và địa chỉ vẫn chờ thông tin thật. |
| Một phần | Hosting / rebuild | Cloudflare Static Assets + Worker; `out/`; `.github/workflows/static-build.yml` | Cloudflare Builds nối `duczt4901/coffee-shop`, production branch `main`, build `pnpm run build`, deploy `pnpm exec wrangler deploy`; đã kiểm tra trong dashboard. API công khai có mặc định trong prebuild, không cần secret. Không đưa secret vào `NEXT_PUBLIC_*`. |

## Cách hoàn tất một kết nối

1. Chốt đích nhận và hợp đồng request/response trước khi bật control.
2. Cấu hình trên staging; rebuild nếu biến dùng trong static HTML/client bundle.
3. Kiểm tra thành công, lỗi, timeout, submit lặp và refresh; không gửi dữ liệu khách thật khi test.
4. Chỉ đánh dấu **Đã kết nối** khi đã xác minh đích nhận thực sự lưu/nhận dữ liệu; ghi ngày và bằng chứng không chứa thông tin nhạy cảm.
5. Ghi cách rollback và cập nhật dòng tương ứng trong bảng này.
