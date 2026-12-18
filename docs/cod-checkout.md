# Checkout COD qua WooCommerce REST v3

Production từ 17/12/2026. Worker `11fc3c54` nhận 100% lưu lượng. Theo dõi đơn trong Woo vì máy chủ chưa gửi được email. Xem [đối soát và quay lui](woo-recovery.md).

## Theo dõi tiến độ đặt hàng

Trang thanh toán hiển thị tám bước kể từ lúc gửi form. Trình duyệt kiểm tra thông tin và giỏ hàng, chạy Turnstile rồi gửi một yêu cầu. Worker xác thực, kiểm tra song song ba nhóm (giá và kho, COD và giao hàng, tiền tệ và thuế), tạo đơn rồi đối chiếu biên nhận. Thời gian tổng tính từ lúc bấm nút, bao gồm thời gian mạng. Không cộng thời gian ba nhóm chạy song song. Chỉ cuộn lên đầu trang khi biên nhận hợp lệ.

Khi triển khai, cập nhật cả trang và Worker. Trình duyệt gửi `Accept: application/x-ndjson` cho `POST /api/orders`. HTTP 200 khi mở luồng chỉ cho biết đã bắt đầu truyền dữ liệu. Mỗi dòng tiến độ chứa `step`, `state` và có thể có `duration` (ms). Dòng cuối chứa `status` và `result` tương ứng mã HTTP và nội dung JSON của API cũ. Đọc mã này hoặc trường `status` của log `checkout_order_request` để xác định kết quả. Mất dòng cuối thì giữ mã chờ đối soát và không tự gửi lại. Client cũ vẫn nhận JSON. Trang mới cũng đọc được JSON khi quay lui Worker, khi đó không có thời gian riêng cho từng bước trên máy chủ.

## Luồng dữ liệu

1. Next xuất trang tĩnh. Catalog có `wooId` của sản phẩm cha và ID từng biến thể. Ảnh, giao diện và giỏ `coffee-shop-cart-v1` vẫn nằm phía trình duyệt. Mở hoặc sửa giỏ không yêu cầu WordPress. Mốc gợi ý miễn phí nằm ở [checkout-config.ts](../src/lib/checkout-config.ts).
2. Khi vào thanh toán, `GET /api/checkout-config` trả trạng thái COD, mốc phí, phí dưới ngưỡng và Turnstile site key. Worker cache riêng phần chính sách hiển thị tối đa 60 giây nếu Cache API khả dụng. Kiểm tra lại trực tiếp khi gửi.
3. Form dùng Web Locks và một mã UUID lưu tại `lavuon-cod-pending` trước khi gửi. `POST /api/orders` nhận mã tham chiếu, khách, ghi chú, dòng hàng, đơn giá và quy cách đã hiển thị, phí đã thấy, honeypot và Turnstile. Worker giới hạn tốc độ, origin, JSON 16.000 byte, định dạng và số lượng. Xác minh Turnstile rồi mới gọi Woo.
4. Worker đọc gateway COD, vị trí và phương thức của vùng VN, cấu hình tiền tệ/thuế, gom sản phẩm trong một GET và đọc biến thể theo từng cha. Đối chiếu ID, slug, quy cách, khả năng mua và số lượng kể cả kho cha dùng chung. Nếu giá thay đổi, khách phải duyệt và tự gửi lại. Lỗi trước khi POST không tạo đơn. Giá và tồn vẫn có thể đổi giữa GET và POST.
5. Một POST đến [WooCommerce Orders v3](https://developer.woocommerce.com/docs/apis/rest-api/v3/orders/) với Basic Auth, không theo redirect. Worker chỉ gửi địa chỉ VN, ghi chú, ID hàng và lượng, dòng giao hàng, COD, `on-hold`, `set_paid=false` và metadata `lavuon_reference`. Woo tính tiền hàng. Khi bỏ trống email, bỏ trường `billing.email` vì Woo 11.3.0 từ chối chuỗi rỗng. Hook trong WordPress giữ mã tham chiếu trước khi Woo tạo đơn.
6. Xác nhận khi nhận 201 đúng mã, trạng thái, tiền tệ, từng dòng, phí, thuế và tổng. Gửi lại trình duyệt đúng bốn trường `orderNumber`, `subtotal`, `shippingFee`, `total`. Chỉ trừ phần đã mua nếu giỏ và lựa chọn chưa đổi. Nếu hook báo hết kho trước khi Woo lưu, yêu cầu khách xem lại giỏ. Nếu mất phản hồi, mã đã dùng, dữ liệu không khớp hoặc kết quả chưa rõ, giữ giỏ và mã, không tự gửi lại. Khách liên hệ cửa hàng trước khi bấm xác nhận đã đối soát. Mỗi mã chỉ được thực hiện tối đa một lần khi hook hoạt động. Hai mã khác nhau vẫn có thể đại diện cho cùng ý định mua.
7. Khi chuyển phiên bản, trình duyệt hỗ trợ liệt kê IndexedDB sẽ đọc cờ giao dịch cũ nếu có. Chỉ hiện yêu cầu đối soát, không ghi lại đơn, không xóa dữ liệu cũ. Sau khi cửa hàng xử lý hết và đóng cửa sổ quay lui, bỏ hàm đọc chuyển tiếp trong OrderForm và cờ `lavuon-cod-reviewed`. Tab cũ thiếu reference và displayed bị chặn trước khi gửi Woo.

## Chặn trùng trong WordPress

Production cài [lavuon-order-guard.php](../wordpress/lavuon-order-guard.php) qua Plugins → Add Plugin → Upload Plugin dưới dạng plugin thường, tên “Là Vườn – Woo REST order guard”. Giữ plugin này hoạt động trên mọi máy xử lý REST. Local đã thử dạng mu-plugin. Chỉ dùng một cách cài. Đây là hook cho REST v3, độc lập với plugin COD cũ. GET cổng COD phải có header `X-Lavuon-Order-Guard: 1`. Nếu thiếu header, Worker chặn gửi Woo ngay cả khi cấu hình hiển thị còn cache. Giữ phiên bản hook đồng bộ trên mọi node vì GET và POST là hai request riêng.

Hook chạy sau kiểm tra quyền, áp dụng cho POST tạo đơn có `lavuon_reference`. INSERT IGNORE dựa vào chỉ mục duy nhất của `option_name` trong bảng options hiện có. Mỗi mã đã nhận tạo một dòng `lavuon_ref_<uuid>` không autoload, chỉ lưu thời gian. Giữ cả khi lỗi, timeout hay hủy. Không xóa để thử lại. Dòng này có thể tồn tại mà không có đơn. Kiểm tra dung lượng khi số đơn tăng. Khi sao lưu hoặc khôi phục phải giữ các dòng này cùng dữ liệu đơn.

GET_LOCK của MariaDB/MySQL cho một site tuần tự hóa bước kiểm kho và lưu đơn. Chờ tối đa 5 giây, nhả khóa sau callback Woo. Cần một DB ghi chung, kết nối ổn định, kho trừ đồng bộ ở on-hold và đủ năng lực gửi email trong thời hạn POST. Kiểm thử trên hosting trước khi mở bán. Khóa này không bao phủ các kênh khác và không bảo vệ hai mã khác nhau khỏi việc đặt lại cùng một giỏ. Không dùng để cam kết mỗi khách chỉ có một đơn.

## Ghi nhận khi chuyển production

- Woo REST xác nhận 7 lựa chọn đang bán. Woo bật quản lý kho toàn site nhưng sản phẩm và biến thể đang tắt theo dõi số lượng. Chỉ bật theo từng mặt hàng khi có số tồn thực. Tới lúc đó trạng thái còn hàng không xác nhận được số gói còn.
- Thời hạn đọc cấu hình ở Worker là 16 giây, trên trình duyệt là 20 giây. Khi gửi, Worker dành tối đa 22 giây cho nhóm truy vấn Woo và 22 giây cho POST. Trình duyệt chờ tối đa 55 giây. Không tự thử lại POST khi mất phản hồi.
- Đơn kiểm thử #480 đã hủy, chưa thu tiền. Woo ghi nhận lỗi gửi thư New order và Cancelled order giống #477 của hệ cũ. Kiểm tra WooCommerce → Orders cho tới khi xác minh được kênh gửi thư. Không gửi thử thêm đơn thật nếu chưa được duyệt.

## Điều kiện vận hành

- Dùng WooCommerce VND, tắt thuế, bật quản lý kho, COD không giới hạn theo phương thức. Vùng `WOO_VN_ZONE_ID` phải bao phủ riêng quốc gia VN với duy nhất Free shipping đang bật, điều kiện Minimum order amount đúng 500.000 đồng. Từ ngưỡng đó phí là 0. Dưới ngưỡng phải gọi xác nhận, ghi dòng giao hàng tạm 0 có nhãn chờ xác nhận, trả phí và tổng cuối là null. Nếu Woo đặt miễn phí vô điều kiện, Worker dừng nhận đơn. Kiểm tra cả các vùng ưu tiên cao hơn và nội dung email trước khi mở bán.
- Cổng COD bật/tắt thay công tắc riêng. Nếu có người bán qua kênh khác, cần xác nhận phạm vi ảnh hưởng trước khi đổi. Woo REST v3 tạo đơn quản trị, không chạy toàn bộ checkout storefront. Kiểm tra riêng trừ/hoàn tồn, mua đồng thời món cuối và email. Cần dừng phát hành nếu bị bán vượt tồn không thể chấp nhận hoặc email báo miễn phí khi phí còn chờ.
- Copy `.dev.vars.example` sang `.dev.vars` cho Woo thử nghiệm HTTPS localhost:8443, chứng thư tin cậy. Chỉ dùng khóa riêng của môi trường đó. Chạy `pnpm dev:api` và `pnpm dev`. Với miền thật, Worker chỉ chấp nhận `WOO_ORDER_ENDPOINT=https://lavuon.cu.ma/wp-json/wc/v3/orders` tại lavuon.cafe. Tạo mới khóa Woo cho tài khoản có quyền tối thiểu đủ đọc sản phẩm/cấu hình và tạo đơn. Giữ `WOO_CONSUMER_KEY`, `WOO_CONSUMER_SECRET` và `TURNSTILE_SECRET_KEY` trong Worker Secrets, thiết lập zone ID và `TURNSTILE_SITE_KEY` đúng môi trường. Không dùng khóa thử đã lộ, không đưa vào CMS, Git hay biến NEXT_PUBLIC. Miền preview không được gọi Woo thật.
- `ORDER_RATE_LIMITER` 20/phút và `CHECKOUT_CONFIG_RATE_LIMITER` 30/phút. Chỉ log giai đoạn, mã kết quả, thời gian, số lần gửi, UUID tham chiếu và request ID. Không log body, header hay phản hồi Woo đầy đủ.

## Vietnam shipping address catalogue

- The checkout loads `/data/vietnam-addresses.json` from the storefront when the order form mounts. Customers select a province or city, then a ward, commune or special zone in that province and enter the street address. Changing province clears the ward selection. `city`, `ward` and `address` keep the same order API contract.
- The [bundled catalogue](../public/data/vietnam-addresses.json) is a compact snapshot of [Địa Chỉ Việt](https://diachiviet.com/du-lieu-mo/) under CC BY 4.0. It contains the source build date and only the names and administrative codes needed by checkout. The attribution link appears beside the address controls.
- Wrangler provisions the `ADDRESS_CATALOG` KV binding on deploy. The Worker checks the upstream `meta.json` at 21:17 UTC daily, which is 04:17 in Vietnam. It fetches the province and ward tables only for a newer `built` date. The Worker checks the version, counts and province–ward relationships, then stores the entire validated catalogue as one entry.
- An upstream timeout, outage or invalid response leaves KV untouched. A KV miss, older snapshot or read error falls back to the bundled catalogue. If the browser cannot load the catalogue, customers can retry or contact the store. A new catalogue applies to new form loads after cache expiry. It never rewrites addresses already stored in WooCommerce.

## Kiểm thử

Chạy `pnpm test:commerce`, `pnpm test:products`, `pnpm test:cms`, `pnpm test:pages`, `pnpm test:cms-export`, `node --test tests/experience-feedback.test.mjs` và `node system-review/tools/worker.mjs`. Với Playwright và Chrome, đặt AUDIT_PLAYWRIGHT và AUDIT_CHROME nếu cần rồi chạy `node system-review/tools/checkout.mjs`. Các ca này dùng fixture. Sau khi build bằng CMS_BUILD_SOURCE=snapshot, chạy `pnpm check:static` và `pnpm exec wrangler deploy --dry-run`.

`node scripts/check-orders-api.mjs` mặc định chỉ đọc cấu hình và kiểm tra method trên loopback. Chỉ khi chủ động đặt CREATE_LOCAL_COD_ORDER=yes trên Woo thử nghiệm dùng một lần, script mới gửi một đơn theo fixture. Không chạy lại nếu kết quả chưa rõ. Để kiểm tra gửi đồng thời cùng mã, chỉ trên bản Woo dùng một lần, bật thêm `CHECK_LOCAL_COD_GUARD=yes`. Script gửi song song hai POST, cần một 201 và một 503 `order_uncertain`. Xác minh Woo chỉ lưu một đơn. Kiểm tra tồn trước/sau, hủy, email quản trị và khách, phí thật và giá trị đơn trên Woo thử nghiệm. Không tạo đơn production để kiểm thử khi chưa được duyệt riêng.
