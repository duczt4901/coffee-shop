# Checkout COD qua D1 và WooCommerce

## Mức miễn phí khi nhận yêu cầu

Sửa **WooCommerce → Phí giao hàng** trên WordPress. Plugin 2.1.0 trả `storefront.threshold` và `storefront.shippingFee` từ `lavuon_shipping_threshold` và `lavuon_shipping_fee`. Bản dựng đồng bộ sang `home_free_shipping_threshold` và `home_shipping_fee` cho giao diện và Worker. Mặc định, đơn dưới 500.000 ₫ chịu phí 30.000 ₫ một lần. Đơn từ 500.000 ₫ được miễn phí.

Checkout gửi lại ngưỡng `shippingThreshold` và phí dự kiến `shippingFee`. Nếu ngưỡng thay đổi hoặc phí khác mức tính theo tiền hàng hiển thị và chính sách hiện hành, Worker trả 409 `shipping_changed` kèm chính sách mới để khách xem và gửi lại. Yêu cầu đã tiếp nhận được tra theo UUID và nội dung gốc trước khi báo thay đổi. Mức chính sách được tách khỏi dấu nhận diện khi thử lại.

D1 lưu ngưỡng và phí gốc do Worker xác định trong `shippingThreshold` và `shippingBaseFee` khi tiếp nhận đơn. Hàng đợi tính phí theo giá sản phẩm trên máy chủ, ghi vào `shipping_lines[].total` và lưu ngưỡng tại `lavuon_shipping_threshold_vnd`. Tin nhắn Zalo của cửa hàng dùng cùng chính sách. Đơn cũ chưa báo phí vẫn chờ cửa hàng xác nhận nếu dưới ngưỡng.

## Hợp đồng và khôi phục

- Khi khách gửi biểu mẫu hợp lệ, trình duyệt chạy Turnstile trước khi gửi yêu cầu tới Worker. Token chỉ giữ trong bộ nhớ. Mỗi lần gửi lại cần token mới. Thời gian hiển thị trên biên nhận tính từ khi bấm đến khi nhận đúng HTTP 202 và mã yêu cầu.

- Worker nhận cùng JSON tại `POST /api/orders`. Cấu hình checkout và Turnstile không truy cập WordPress. Kiểm tra origin, giới hạn tốc độ, kích thước 16.000 byte, schema, honeypot và Turnstile trước khi ghi. D1 lưu payload đã chuẩn hóa (không chứa token), hostname và trạng thái xử lý. Chỉ trả `202 {"accepted":true,"reference":"<uuid>","orderNumber":"2612290015"}` khi ghi thành công hoặc trùng UUID với cùng payload. Nội dung khác trả 409. Ghi chưa rõ kết quả trả 503 và giữ UUID. Nếu chưa thể trả mã đơn hàng, khách có thể liên hệ cửa hàng để xác minh đơn. Không chờ công việc nền.
- Trình duyệt chỉ lưu UUID và dấu kiểm tra nội dung, không lưu địa chỉ hay số điện thoại vào bản ghi thử lại. Nếu mất kết nối, nhập lại thông tin y hệt nếu cần, gửi lại cùng UUID và Turnstile mới. Mã phiên cũ hoặc nội dung khác phải đối soát. Chỉ xóa phần giỏ tương ứng khi nhận đúng 202 và đúng mã. Chưa xác nhận tồn kho, giá, giao hàng hay số đơn Woo.
- Với đơn mới trên lavuon.cafe, trigger `create_notifications` tạo một tác vụ cho mỗi kênh tự động đã bật trong cùng lần ghi D1. `notify_only` giới hạn người nhận khi chỉ bật Bot nội bộ hoặc chỉ bật ZBS. Trong `waitUntil`, Worker bắt đầu gửi Zalo trước khi gửi UUID vào Queue. Không đợi kết quả Zalo. Cron mỗi phút xử lý tối đa 10 đơn và lấy thêm tối đa 6 dòng thông báo đến hạn. Sau 90 giây không được nhận xử lý, một UUID có thể được phát lại. Consumer xử lý một tin mỗi lượt, một lượt đồng thời. D1 cấp lease 90 giây, đối chiếu token khi kết thúc. Thất bại có giãn cách 1–30 phút, tạm ngừng gọi Woo tối đa 5 phút mỗi lần gặp lỗi kết nối. Lịch đồng bộ địa chỉ giữ nguyên.
- Trước mỗi lần tạo, GET có xác thực đến `wc/v3/lavuon-requests/<uuid>`. Chỉ `available` từ plugin v2 cho phép thử tạo. Trạng thái `created` có ID lấy qua Woo CRUD cho phép đối soát sau mất phản hồi. Dấu `claimed` không đủ chứng minh thành công, không POST lại. PHP giành mã duy nhất trong options trước callback của Woo. Nếu PHP dừng sau ghi đơn nhưng trước lưu ID, kiểm tra thủ công khi đơn chuyển `review`. Không xóa dấu nhận mã, kể cả khi hủy, lỗi hoặc quay lui.
- Trước khi ghi yêu cầu mới, Worker đối chiếu giá, quy cách và khả năng bán với danh mục đã build. Nếu lệch, Worker trả HTTP 409 với `price_changed` hoặc `product_changed`. Yêu cầu đã tiếp nhận gửi lại nguyên nội dung vẫn lấy được biên nhận cũ. Sau khi ghi, consumer tra lại danh mục, Woo tính giá và PHP kiểm tra khả năng bán trước khi tạo `lavuon-review`. Đơn chờ không giữ kho. Cửa hàng cần xác nhận giá và tồn kho thực tế trước khi giao. Dòng hàng sai, hết hàng hoặc biên nhận sai chuyển đối soát. Không có yêu cầu FIFO.

## Các bước ngoài repo khi đã sẵn sàng

Xem [báo đơn cho chủ cửa hàng](zalo-owner.md) để bật Bot nội bộ. [Bot cho người mua](zalo-buyer.md) là tùy chọn độc lập, dùng chung hạn mức. Giữ `ZALO_CUSTOMER_MODE=off` khi chỉ cần thông báo nội bộ.

1. Sao lưu Worker, assets, WordPress, plugin và database. Kiểm kê tác vụ cũ theo [hướng dẫn quay lui](woo-recovery.md). Dùng môi trường tách biệt và khóa riêng. Chưa cấp quyền deploy chỉ vì build đã qua.
2. D1 `lavuon-orders` và Queue `lavuon-orders-queue` đã được tạo. Đối chiếu `pnpm exec wrangler d1 list` với `database_id` của binding `ORDERS_DB` trong `wrangler.jsonc`. Giữ `remote: false` để dev dùng D1 cục bộ. Kiểm tra `pnpm exec wrangler d1 migrations list ORDERS_DB --remote`, sau đó chạy `pnpm exec wrangler d1 migrations apply ORDERS_DB --remote` nếu đúng đích và đúng migration. Kiểm tra lại danh sách sau khi áp dụng.
3. Cài đúng một bản [plugin 2.0.0](../wordpress/lavuon-order-guard.php) trong `wp-content/plugins/lavuon-order-guard/lavuon-order-guard.php` hoặc cập nhật đúng vị trí cũ nếu đã dùng mu-plugin. Xác minh PHP, Woo HPOS, REST key đọc/ghi, quyền đọc và sửa đơn, không cache API. Xác nhận GET trả version 2, chặn truy cập ẩn danh, thử hai POST đồng thời cùng UUID và đối soát sau khi ngắt phản hồi. Worker chỉ chấp nhận cặp hostname và endpoint đã ghim ở dưới. Dùng localhost cho thử nghiệm, không trỏ preview vào Woo thật.
4. Giữ secrets Woo và Turnstile bên dưới. Dùng `pnpm exec wrangler secret put TEN_BIEN` với đúng Worker, không dán giá trị vào chat. Mặc định Zalo tắt, không tạo backlog gửi cho đơn cũ. Trước khi đặt `ZALO_CUSTOMER_MODE=zbs` trên lavuon.cafe, cấu hình OA doanh nghiệp, quyền gửi, chi phí và mẫu ZBS đã duyệt (`ZBS_ACCESS_TOKEN`, `ZBS_TEMPLATE_ID`). Mẫu chỉ xác nhận đã nhận yêu cầu, có tham số `customer_name`, `order_code` (mã đơn hàng công khai). Kiểm tra giới hạn và tên tham số với mẫu thật. Thiết lập gia hạn access token trước khi bật, bản này chưa tự gia hạn. Không ghi URL Bot vào log. Trạng thái sent chỉ xác nhận API nhận tin. [Bot](https://bot.zaloplatforms.com/docs/apis/sendMessage/) · [ZBS](https://zalo.solutions/blog/gui-api/rrzepi6v8x0yrrlhnvlbogkh).
5. Kiểm thử `pnpm test:commerce`, `node --test tests/worker-safety.test.mjs tests/experience-feedback.test.mjs`, `pnpm typecheck`, `pnpm test:styles`, build snapshot, `pnpm check:static`, `pnpm exec wrangler deploy --dry-run`. Kiểm tra riêng với D1/Queue và Woo thử nghiệm, theo dõi độ trễ P95/P99, lỗi hosting kéo dài, thu hồi lease, câu trả lời bị mất, kho, thay đổi giá, gửi tin đúng người và xử lý trạng thái đối soát. Khi được duyệt, deploy Worker và assets cùng phiên bản bằng `pnpm exec wrangler deploy`. Đối chiếu Cron, Queue consumer, KV và secrets. Tránh hai phiên bản nhận đơn song song.
6. Chi phí cần đối chiếu theo lưu lượng thật. Mỗi đơn mới có một lần ghi tiếp nhận, thêm một dòng cho mỗi kênh tự động đang bật, mỗi tác vụ có các lần nhận và hoàn tất riêng. Bình thường một tin Queue mỗi đơn, có thể tăng khi lỗi. Cron mỗi phút có 1.440 lượt/ngày ngoài Cron địa chỉ, khi rảnh mỗi lượt thêm một GET tới Woo và ba câu SQL cho việc đồng bộ bên cạnh hai câu SQL phục hồi. Đo số dòng đọc/ghi gồm chỉ mục, số thao tác Queue, dung lượng lưu và phí tin Bot/ZBS trước khi chọn gói. Bảo vệ dữ liệu D1 và chốt thời hạn lưu với chủ cửa hàng.

## Đối soát

Tra theo mã trong D1, không đưa dữ liệu khách vào log:

```sql
SELECT reference,state,reason,attempts,woo_id,datetime(accepted_at,'unixepoch')
FROM order_requests WHERE state <> 'completed' ORDER BY accepted_at LIMIT 50;
SELECT reference,recipient,state,reason,attempts,message_id
FROM order_notifications WHERE state <> 'sent' LIMIT 50;
```

Kiểm tra `review` và các yêu cầu tồn lâu. So khớp mã, dòng hàng, COD và thông tin đơn Woo kể cả thùng rác. Trường hợp không xác định kết quả gửi Zalo, kiểm tra tin theo người nhận, thời điểm và tracking ID (UUID bỏ gạch nối + c + số lần gửi). Không gửi lại nếu chưa đối soát. Khi phải quay lui, tạm dừng tiếp nhận, kiểm kê và xử lý hết đơn đã nhận, bảo toàn D1, Queue và plugin v2. Giữ cơ chế phục hồi cho đơn tồn cho đến khi hoàn tất rồi mới khôi phục đồng bộ bản cũ. Không tự xóa dữ liệu hay tạo lại đơn.

## Ghi nhận khi chuyển production (lịch sử 17/12/2026)


- Woo REST xác nhận 7 lựa chọn đang bán. Woo bật quản lý kho toàn site nhưng sản phẩm và biến thể đang tắt theo dõi số lượng. Chỉ bật theo từng mặt hàng khi có số tồn thực. Tới lúc đó trạng thái còn hàng không xác nhận được số gói còn.
- Worker chờ tối đa 22 giây cho một POST Woo. Trong phiên bản cũ, trình duyệt chờ tối đa 55 giây cho yêu cầu đặt đơn. Không tự thử lại POST khi mất phản hồi.
- Đơn kiểm thử #480 đã hủy, chưa thu tiền. Woo ghi nhận lỗi gửi thư New order và Cancelled order giống #477 của hệ cũ. Kiểm tra WooCommerce → Orders cho tới khi xác minh được kênh gửi thư. Không gửi thử thêm đơn thật nếu chưa được duyệt.

## Điều kiện vận hành

- Vào WooCommerce → Đơn hàng → Chờ cửa hàng xác nhận. Xác minh đúng biến thể và số lượng còn, giá so với `lavuon_estimate_vnd`, tiền tệ VND, thuế, COD và phí. Dòng giao hàng `other` ghi phí cố định hoặc 0 khi được miễn. Với đơn cũ ghi chờ xác nhận, kiểm tra và bổ sung phí nếu cần. Kiểm tra tổng và gọi khách xác nhận trước khi chuyển sang `on-hold`. Nếu không đáp ứng được yêu cầu, liên hệ khách rồi hủy. Trạng thái chờ không giữ kho. Tránh để hai người duyệt cùng một lượng hàng cuối.
- Đặt biến Worker `CHECKOUT_PAUSED=true` để ngừng nhận yêu cầu cả trên tab đã mở. Thay đổi cổng COD trong Woo không còn điều khiển nút đặt hàng. Theo dõi trực tiếp danh sách đơn vì trạng thái mới có thể không kích hoạt thư Woo mặc định.
- Copy `.dev.vars.example` sang `.dev.vars` cho Woo thử nghiệm HTTPS localhost:8443, chứng thư tin cậy. Chỉ dùng khóa riêng của môi trường đó. Chạy `pnpm dev:api` và `pnpm dev`. Với miền thật, Worker chỉ chấp nhận `WOO_ORDER_ENDPOINT=https://lavuon.cu.ma/wp-json/wc/v3/orders` tại lavuon.cafe. Tạo mới khóa Woo cho tài khoản có quyền tối thiểu đủ đọc sản phẩm/cấu hình và tạo đơn. Giữ `WOO_CONSUMER_KEY`, `WOO_CONSUMER_SECRET` và `TURNSTILE_SECRET_KEY` trong Worker Secrets, thiết lập `TURNSTILE_SITE_KEY` đúng môi trường. Không dùng khóa thử đã lộ, không đưa vào CMS, Git hay biến NEXT_PUBLIC. Miền preview không được gọi Woo thật.
- `ORDER_RATE_LIMITER` 20/phút và `CHECKOUT_CONFIG_RATE_LIMITER` 30/phút. Chỉ log giai đoạn, mã kết quả, thời gian, số lần gửi, UUID tham chiếu và request ID. Không log body, header hay phản hồi Woo đầy đủ.

## Vietnam shipping address catalogue

- The checkout loads `/data/vietnam-addresses.json` from the storefront when the order form mounts. Customers select a province or city, then a ward, commune or special zone in that province and enter the street address. Changing province clears the ward selection. `city`, `ward` and `address` keep the same order API contract.
- The [bundled catalogue](../public/data/vietnam-addresses.json) is a compact snapshot of [Địa Chỉ Việt](https://diachiviet.com/du-lieu-mo/) under CC BY 4.0. It contains the source build date and only the names and administrative codes needed by checkout. The attribution link appears beside the address controls.
- Wrangler provisions the `ADDRESS_CATALOG` KV binding on deploy. The Worker checks the upstream `meta.json` at 21:17 UTC daily, which is 04:17 in Vietnam. It fetches the province and ward tables only for a newer `built` date. The Worker checks the version, counts and province–ward relationships, then stores the entire validated catalogue as one entry.
- An upstream timeout, outage or invalid response leaves KV untouched. A KV miss, older snapshot or read error falls back to the bundled catalogue. If the browser cannot load the catalogue, customers can retry or contact the store. A new catalogue applies to new form loads after cache expiry. It never rewrites addresses already stored in WooCommerce.

## Tra cứu và đồng bộ đơn

1. Giữ plugin Woo REST order guard 2.0.0. Cài thêm [Là Vườn – Đồng bộ tra cứu đơn hàng](../wordpress/lavuon-order-sync/lavuon-order-sync.php) 1.1.0. Plugin tạo bảng có hậu tố `lavuon_order_changes` khi kích hoạt. Woo giữ một dòng phiên bản mới nhất cho mỗi ID, kể cả khi xóa. Các lần ping có xác thực đưa tối đa 25 đơn cũ mỗi lượt vào bảng này đến khi hết. Không tạo đơn Woo từ dữ liệu nhập về.
2. Trước khi push nếu Cloudflare tự deploy, đối chiếu tài khoản, DB `lavuon-orders` và migration chờ. Chạy trong thư mục dự án với đúng cấu hình production.

```powershell
pnpm exec wrangler d1 migrations list ORDERS_DB --remote
pnpm exec wrangler d1 migrations apply ORDERS_DB --remote
pnpm exec wrangler d1 migrations list ORDERS_DB --remote
```

3. Kiểm tra `0004_order_lookup.sql` và `0005_order_numbers.sql` đã áp dụng rồi phát hành Worker và giao diện cùng phiên bản. Giữ binding ORDERS_DB, ORDER_QUEUE, Cron mỗi phút và khóa Woo đọc/ghi hiện tại. Thêm LOOKUP_RATE_LIMITER theo wrangler.jsonc. Không cấu hình Woo production cho preview.
4. Kiểm tra sau phát hành bằng câu lệnh sau. Khi hết thay đổi, online bằng 1, cursor ổn định và checked_at tiến theo lần đọc hoàn tất. GET ẩn danh tới `/wp-json/wc/v3/lavuon-sync` phải bị từ chối. Không ghi nội dung phản hồi có xác thực, mã tra cứu hay số điện thoại vào log.

```powershell
pnpm exec wrangler d1 execute ORDERS_DB --remote --command "SELECT online,cursor,datetime(checked_at,'unixepoch') AS last_sync_utc,waiting_since FROM order_sync WHERE id=1"
```

Mỗi phút Worker gọi một GET có xác thực. Khi có yêu cầu đến hạn hoặc đang ghi Woo, chỉ lấy phiên bản và đánh dấu chờ. Sau khi Woo xác nhận lưu, consumer cuối có thể tiếp tục ngay. Cron kế tiếp cũng thử lại nếu lượt đọc bị ngắt. Đơn chờ đến hạn thử lại hoặc cần đối soát không chặn các đơn khác. Khi rảnh, Worker gửi after bằng mốc D1, nhận tối đa 20 thay đổi trong cùng phản hồi. Mỗi trang được ghi bằng một câu SQL trước khi tăng mốc. Dữ liệu có phiên bản cũ không ghi đè dữ liệu mới. Khi hosting phục hồi, yêu cầu lỗi kết nối được đưa về trạng thái đến hạn. Guard tiếp tục kiểm tra UUID trước khi ghi Woo.

Nếu online bằng 0 kéo dài, kiểm tra hosting, quyền REST, HTTPS, cache và phiên bản plugin. Nếu khôi phục WordPress từ backup khiến phiên bản lùi, tạm ngưng tra cứu và đối soát dữ liệu trước khi lập lại bản sao. Không tự xóa bảng, hạ mốc hoặc phát lại POST tạo đơn. Khi quay lui Worker, giữ nguyên migration, plugin, UUID và lịch sử.

Dùng mã đơn hàng cùng số điện thoại đặt hàng. Worker kiểm tra Turnstile với action `order_lookup`, đúng hostname và tối đa 10 lượt/phút theo IP. Giữ cặp khóa Turnstile hiện tại. Biên nhận cũ vẫn dùng được qua mã đơn hàng. Mã riêng 24 ký tự, UUID và mã Zalo không dùng để tra cứu. Kết quả giới hạn ở thông tin đơn và số tiền. Khi Woo chưa phản hồi, khách có thể xem yêu cầu đã ghi vào D1.

## Số đơn công khai

D1 cần có các migration đến `0005_order_numbers.sql`. Với site đang chạy plugin đồng bộ 1.1.0, phát hành Worker và giao diện mới trước khi nâng plugin lên 1.2.0. Worker mới đọc được cả hai phiên bản. Plugin 1.2.0 bỏ mã riêng mà Worker cũ yêu cầu. Giữ nguyên Worker secrets và plugin Zalo.

- D1 cấp một số duy nhất trong cùng giao dịch ghi yêu cầu. Ngày Việt Nam lấy từ `accepted_at` cộng 7 giờ. Phần đuôi là ID tự tăng của `order_numbers`, có tối thiểu 4 chữ số. Dãy tăng liên tục qua các ngày và không cấp lại số khi xóa đơn. Đơn đã tiếp nhận, kể cả đơn thử, hủy hoặc chờ kiểm tra, đều chiếm số. Gửi lại cùng UUID và cùng dữ liệu dùng lại số đã cấp.
- Migration đánh số đơn web cũ theo thời gian tiếp nhận, cùng giây thì theo rowid. Đơn đã liên kết Woo được đối chiếu theo cặp ID và UUID. Worker gửi tối đa 10 mã mỗi lượt đến `POST wc/v3/lavuon-order-numbers`. API chỉ bổ sung metadata còn thiếu trên đơn khớp, giữ nguyên ID Woo và không tạo đơn. Đơn mới nhận metadata ngay lúc tạo. Bản ghi bị lệch hoặc không tìm thấy được giữ để đối soát và thử lại sau một giờ.
- Kiểm tra số còn chờ bằng `SELECT COUNT(*) FROM pending_order_numbers`. Đối chiếu theo mã khách cung cấp bằng `SELECT n.number,r.state,r.woo_id FROM order_numbers n JOIN order_requests r USING(reference) WHERE n.number='2612290015'`. Chỉ cung cấp mã đơn sau khi xác minh khách.
- Không tự sửa `sqlite_sequence` hoặc xóa bảng đánh số khi quay lui. Đơn được tạo trực tiếp trong Woo ngoài luồng D1 vẫn dùng số Woo.
