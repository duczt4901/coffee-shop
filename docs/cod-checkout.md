# Checkout COD qua WooCommerce REST v3

Bản chờ người bán xác nhận cần plugin 1.1.0, Worker và trang checkout cùng phiên bản. Production ngày 17/12/2026 dùng luồng `on-hold` cũ. Theo dõi đơn trong Woo vì máy chủ chưa gửi được email. Xem [đối soát và quay lui](woo-recovery.md).

## Theo dõi tiến độ đặt hàng

Trang thanh toán hiển thị năm bước. Trình duyệt kiểm tra thông tin và giỏ, chạy Turnstile, gửi yêu cầu để Worker xác thực, chờ Woo tạo đơn, sau cùng đối chiếu biên nhận. Chỉ cuộn lên đầu khi đã nhận mã đơn hợp lệ.

Khi triển khai, cập nhật cả trang và Worker. Trình duyệt gửi `Accept: application/x-ndjson` cho `POST /api/orders`. HTTP 200 khi mở luồng chỉ cho biết đã bắt đầu truyền dữ liệu. Mỗi dòng tiến độ chứa `step`, `state` và có thể có `duration` (ms). Dòng cuối chứa `status` và `result` tương ứng mã HTTP và nội dung JSON của API cũ. Đọc mã này hoặc trường `status` của log `checkout_order_request` để xác định kết quả. Mất dòng cuối thì giữ mã chờ đối soát và không tự gửi lại. Client cũ vẫn nhận JSON. Trang mới cũng đọc được JSON khi quay lui Worker, khi đó không có thời gian riêng cho từng bước trên máy chủ.

## Luồng dữ liệu

1. Next xuất trang tĩnh. Catalog có `wooId` của sản phẩm cha và ID từng biến thể. Ảnh, giao diện và giỏ `coffee-shop-cart-v1` vẫn nằm phía trình duyệt. Mở hoặc sửa giỏ không yêu cầu WordPress. Mốc gợi ý miễn phí nằm ở [checkout-config.ts](../src/lib/checkout-config.ts).
2. `GET /api/checkout-config` lấy Turnstile site key, trạng thái `CHECKOUT_PAUSED` và mốc phí dự kiến ngay tại Worker. Không gọi Woo. Mã 200 của endpoint này không kiểm tra kết nối tới hosting.
3. Form dùng Web Locks và một mã UUID lưu tại `lavuon-cod-pending` trước khi gửi. `POST /api/orders` nhận mã tham chiếu, khách, ghi chú, dòng hàng, đơn giá và quy cách đã hiển thị, phí đã thấy, honeypot và Turnstile. Worker giới hạn tốc độ, origin, JSON 16.000 byte, định dạng và số lượng. Xác minh Turnstile rồi mới gọi Woo.
4. Worker tra ID sản phẩm và biến thể trong catalog đã build, chặn dòng trùng và sai quy cách. Dùng giá catalog và ngưỡng 500.000 ₫ để ước tính. Không dùng giá hay phí do trình duyệt gửi để tính tiền. Không có GET tới Woo khi gửi đơn.
5. Một POST đến [WooCommerce Orders v3](https://developer.woocommerce.com/docs/apis/rest-api/v3/orders/) với Basic Auth, không theo redirect. Worker chỉ gửi địa chỉ VN, ghi chú, ID hàng và lượng, dòng giao hàng, COD, `lavuon-review`, `set_paid=false` và metadata `lavuon_reference`, `lavuon_estimate_vnd`. Woo tính tiền hàng. Khi bỏ trống email, bỏ trường `billing.email` vì Woo 11.3.0 từ chối chuỗi rỗng. Hook trong WordPress giữ mã tham chiếu trước khi Woo tạo đơn.
6. Worker chỉ trả biên nhận sau HTTP 201 khớp tham chiếu, số đơn, trạng thái chờ, COD chưa trả và các dòng hàng. `sellerReview: true` kèm `orderNumber` và `reference` xác nhận đã nhận yêu cầu. Các trường `subtotal`, `shippingFee`, `total` là ước tính để tương thích tab cũ. Trang hiển thị tiền hàng tạm tính mà khách đã thấy. Nếu mất phản hồi, mã trùng hoặc biên nhận không khớp, giữ giỏ và mã để đối soát, không tự gửi lại.
7. Khi chuyển phiên bản, trình duyệt hỗ trợ liệt kê IndexedDB sẽ đọc cờ giao dịch cũ nếu có. Chỉ hiện yêu cầu đối soát, không ghi lại đơn, không xóa dữ liệu cũ. Sau khi cửa hàng xử lý hết và đóng cửa sổ quay lui, bỏ hàm đọc chuyển tiếp trong OrderForm và cờ `lavuon-cod-reviewed`. Tab cũ thiếu reference và displayed bị chặn trước khi gửi Woo.

## Chặn trùng trong WordPress

Cập nhật [lavuon-order-guard.php](../wordpress/lavuon-order-guard.php) trong plugin “Là Vườn – Woo REST order guard” lên 1.1.0 trước khi phát hành Worker và trang. Chỉ cài một bản. Plugin đăng ký `wc-lavuon-review` cùng hook giữ mã. Nếu chưa cài, Woo từ chối status lạ trước khi tạo đơn. Không tự đổi sang `on-hold` để gửi lại.

Hook chạy sau kiểm tra quyền, áp dụng cho POST tạo đơn có `lavuon_reference`. INSERT IGNORE dựa vào chỉ mục duy nhất của `option_name` trong bảng options hiện có. Mỗi mã đã nhận tạo một dòng `lavuon_ref_<uuid>` không autoload, chỉ lưu thời gian. Giữ cả khi lỗi, timeout hay hủy. Không xóa để thử lại. Dòng này có thể tồn tại mà không có đơn. Kiểm tra dung lượng khi số đơn tăng. Khi sao lưu hoặc khôi phục phải giữ các dòng này cùng dữ liệu đơn.

Đơn `lavuon-review` bỏ qua khóa kiểm kho `GET_LOCK` của luồng `on-hold` cũ. Hai yêu cầu khác mã vẫn có thể đại diện cho cùng một lần mua. Khi quay lui, khôi phục Worker và assets cũ cùng `WOO_VN_ZONE_ID`. Giữ plugin mới để quản lý các đơn chờ và bảo vệ đơn `on-hold` cũ.

## Ghi nhận khi chuyển production

- Woo REST xác nhận 7 lựa chọn đang bán. Woo bật quản lý kho toàn site nhưng sản phẩm và biến thể đang tắt theo dõi số lượng. Chỉ bật theo từng mặt hàng khi có số tồn thực. Tới lúc đó trạng thái còn hàng không xác nhận được số gói còn.
- Worker chờ tối đa 22 giây cho một POST Woo. Trình duyệt chờ tối đa 55 giây cho yêu cầu đặt đơn. Không tự thử lại POST khi mất phản hồi.
- Đơn kiểm thử #480 đã hủy, chưa thu tiền. Woo ghi nhận lỗi gửi thư New order và Cancelled order giống #477 của hệ cũ. Kiểm tra WooCommerce → Orders cho tới khi xác minh được kênh gửi thư. Không gửi thử thêm đơn thật nếu chưa được duyệt.

## Điều kiện vận hành

- Vào WooCommerce → Đơn hàng → Chờ cửa hàng xác nhận. Xác minh đúng biến thể và số lượng còn, giá so với `lavuon_estimate_vnd`, tiền tệ VND, thuế, COD và phí. Dòng giao hàng `other` tạm ghi 0. Sửa phí, tính lại tổng và gọi khách xác nhận trước khi chuyển sang `on-hold`. Nếu không đáp ứng được yêu cầu, liên hệ khách rồi hủy. Trạng thái chờ không giữ kho. Tránh để hai người duyệt cùng một lượng hàng cuối.
- Đặt biến Worker `CHECKOUT_PAUSED=true` để ngừng nhận yêu cầu cả trên tab đã mở. Thay đổi cổng COD trong Woo không còn điều khiển nút đặt hàng. Theo dõi trực tiếp danh sách đơn vì trạng thái mới có thể không kích hoạt thư Woo mặc định.
- Copy `.dev.vars.example` sang `.dev.vars` cho Woo thử nghiệm HTTPS localhost:8443, chứng thư tin cậy. Chỉ dùng khóa riêng của môi trường đó. Chạy `pnpm dev:api` và `pnpm dev`. Với miền thật, Worker chỉ chấp nhận `WOO_ORDER_ENDPOINT=https://lavuon.cu.ma/wp-json/wc/v3/orders` tại lavuon.cafe. Tạo mới khóa Woo cho tài khoản có quyền tối thiểu đủ đọc sản phẩm/cấu hình và tạo đơn. Giữ `WOO_CONSUMER_KEY`, `WOO_CONSUMER_SECRET` và `TURNSTILE_SECRET_KEY` trong Worker Secrets, thiết lập `TURNSTILE_SITE_KEY` đúng môi trường. Không dùng khóa thử đã lộ, không đưa vào CMS, Git hay biến NEXT_PUBLIC. Miền preview không được gọi Woo thật.
- `ORDER_RATE_LIMITER` 20/phút và `CHECKOUT_CONFIG_RATE_LIMITER` 30/phút. Chỉ log giai đoạn, mã kết quả, thời gian, số lần gửi, UUID tham chiếu và request ID. Không log body, header hay phản hồi Woo đầy đủ.

## Vietnam shipping address catalogue

- The checkout loads `/data/vietnam-addresses.json` from the storefront when the order form mounts. Customers select a province or city, then a ward, commune or special zone in that province and enter the street address. Changing province clears the ward selection. `city`, `ward` and `address` keep the same order API contract.
- The [bundled catalogue](../public/data/vietnam-addresses.json) is a compact snapshot of [Địa Chỉ Việt](https://diachiviet.com/du-lieu-mo/) under CC BY 4.0. It contains the source build date and only the names and administrative codes needed by checkout. The attribution link appears beside the address controls.
- Wrangler provisions the `ADDRESS_CATALOG` KV binding on deploy. The Worker checks the upstream `meta.json` at 21:17 UTC daily, which is 04:17 in Vietnam. It fetches the province and ward tables only for a newer `built` date. The Worker checks the version, counts and province–ward relationships, then stores the entire validated catalogue as one entry.
- An upstream timeout, outage or invalid response leaves KV untouched. A KV miss, older snapshot or read error falls back to the bundled catalogue. If the browser cannot load the catalogue, customers can retry or contact the store. A new catalogue applies to new form loads after cache expiry. It never rewrites addresses already stored in WooCommerce.

## Kiểm thử

Chạy `pnpm test:commerce`, `pnpm test:products`, `pnpm test:cms`, `pnpm test:pages`, `pnpm test:cms-export`, `node --test tests/experience-feedback.test.mjs` và `node system-review/tools/worker.mjs`. Với Playwright và Chrome, đặt AUDIT_PLAYWRIGHT và AUDIT_CHROME nếu cần rồi chạy `node system-review/tools/checkout.mjs`. Các ca này dùng fixture. Sau khi build bằng CMS_BUILD_SOURCE=snapshot, chạy `pnpm check:static` và `pnpm exec wrangler deploy --dry-run`.

`node scripts/check-orders-api.mjs` mặc định chỉ đọc cấu hình và kiểm tra method trên loopback. Chỉ khi chủ động đặt CREATE_LOCAL_COD_ORDER=yes trên Woo thử nghiệm dùng một lần, script mới gửi một đơn theo fixture. Không chạy lại nếu kết quả chưa rõ. Để kiểm tra gửi đồng thời cùng mã, chỉ trên bản Woo dùng một lần, bật thêm `CHECK_LOCAL_COD_GUARD=yes`. Script gửi song song hai POST, cần một 201 và một 503 `order_uncertain`. Xác minh Woo chỉ lưu một đơn. Kiểm tra tồn trước/sau, hủy, email quản trị và khách, phí thật và giá trị đơn trên Woo thử nghiệm. Không tạo đơn production để kiểm thử khi chưa được duyệt riêng.
