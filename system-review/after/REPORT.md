# Tái kiểm hệ thống COD · 16/12/2026

**System Director duyệt GO cho bản local `b775628` trong phạm vi đã thử. Mở bán COD công khai ở mức INCOMPLETE, chưa duyệt phát hành.**

Hội đồng không còn tái hiện được P0/P1 của COD-01 đến COD-04 trên bản kiểm thử. Chưa có căn cứ để bảo đảm an toàn tuyệt đối. Hai điểm cần theo dõi riêng gồm

- **REL-01 · P1 có điều kiện** nếu giao thiếu 13 tệp chưa được Git theo dõi. Bản sao kiểm thử đã có đủ tệp. Cần kiểm lại chính commit sẽ phát hành. Lệnh deploy trực tiếp từ workspace không tự bảo đảm điều kiện này.
- **P2 khi tạm ngưng COD** nếu khách mất phản hồi ngay trước khi đóng nhận đơn. Woo có thể phát lại biên nhận, còn [form](../../src/components/commerce/OrderForm.tsx) khóa gửi khi `enabled=false` và hiện liên hệ cửa hàng. Kiểm tra đường đối soát này trên staging, giữ mã gốc, tránh yêu cầu khách đặt mới.

## Phạm vi bằng chứng

Mốc gốc là `aa12338` cùng các chỉnh sửa cục bộ. [Báo cáo trước sửa](../REPORT.md) và [kế hoạch ba gói](../FIX-PLAN.md) được giữ lại. Dùng dữ liệu minh họa để thử tính nhất quán của giá, quy cách, kho và biên nhận. Không đánh giá tính xác thực của ảnh hay thông tin sản phẩm mẫu.

| Phép thử | Trước sửa | Sau sửa | Giới hạn |
| --- | --- | --- | --- |
| Trình duyệt | [2/9](../checkout.json) | [19/19](checkout.json) | Chrome 158, hook React và Worker thật, form tối giản, giả Turnstile, cấu hình và Woo |
| Worker | [6/11](../worker.json) | [11/11](worker.json) | Node 22.16, giả nguồn, KV và các binding |
| Checkout đầy đủ | [Mốc giao diện cũ](../../design-review/review-cycle/after/checkout-filled-390.jpg) | [390 và 1440 px](full/checkout.json) | Trang Next xuất tĩnh, API mô phỏng, hai lượt gửi cùng mã cho mỗi cỡ màn hình |
| WooCommerce | Đọc mã | [HPOS và lưu đơn kiểu cũ](woo.md) | WordPress và MariaDB dùng riêng, chặn thư và mạng ngoài |
| Kiểm tra repo | Lỗi nạp module trong bộ Worker | 211/211 ca `tests/*.test.mjs`, 35 module CSS, kiểm tra kiểu và ESLint theo phạm vi CI đạt | Một số bộ bên dưới chạy trùng các ca này |

Các con số của Chrome thuộc hai bộ tiêu chí khác nhau. Ca `switch` sau sửa so biên nhận với giỏ lúc gửi, giữ giỏ mới và yêu cầu cảnh báo. Tỷ lệ đạt của bộ thử không đo xác suất thành công khi vận hành.

## Đối chiếu bảy đánh giá độc lập

| Phạm vi | Tình huống và kết quả tái kiểm |
| --- | --- |
| Nghiệp vụ | Trước sửa, mất phản hồi và 409 ở lượt thử lại có thể mở đường tạo hai đơn. [Nhật ký](../../src/lib/checkout-attempt.ts) giữ trạng thái chưa rõ. Ca `late-original` có hai POST cùng ID, một đơn. Mã biến thể cùng giá nhưng khác khối lượng bị chặn ở [Worker](../../worker/woocommerce-order.ts) và Woo. Ca `lost-twice` khôi phục đúng phí khi hai lần mất phản hồi. |
| Độ tin cậy | Khóa giữa các tab từ trước Turnstile, kiểm lại giỏ trước POST. Khi giỏ đổi sau POST, giữ dấu xác nhận cho tới khi khách chủ động đối soát. `tabs-edited` thử cả đổi ghi chú ở tab B, chỉ một POST. `storage` thử lỗi ghi localStorage và tải lại. |
| Kiểm thử lỗi | Đã tái hiện chuỗi 409 → 201 → 201 với hai mã trước khi sửa. Kiểm lại trong bộ nhớ cho thấy 409 đến trước đơn gốc vẫn chặn địa chỉ mới. Chrome thử riêng mất phản hồi, tải lại, sửa số điện thoại, sửa địa chỉ, đặt thêm có chủ đích và hai tab. |
| Ngoại lệ | [Form](../../src/components/commerce/OrderForm.tsx) giữ giỏ khi mã lỗi lạ hoặc biên nhận sai. Với `lost-bad-fee`, hai lần phát lại sai phí sau 503 đều bị chặn. Đối chứng độc lập trong bộ nhớ nhận biên nhận đúng ở lượt thứ tư và dọn giỏ một lần. |
| Toàn vẹn dữ liệu | [Plugin](../../wordpress/lavuon-cod-orders/lavuon-cod-orders.php) đối chiếu dòng hàng đã lưu, chênh lệch tồn thật và cờ xác minh trong giao dịch. [Bộ thử PHP](../../tests/woocommerce-order-integration.php) gây lỗi lưu dòng bị Woo giữ lại, lệnh trừ kho không tác động dòng nào, hủy đồng thời, hàng đợi kẹt, giữ kho hết hạn và thông báo chưa xác nhận. Xem [kết quả và giới hạn](woo.md). |
| Kiểm soát phòng vệ | Kiểm tra lại dữ liệu sau làm sạch trong PHP. Worker giới hạn thông tin trả về và ghi mã đối chiếu, giai đoạn, số lượt, kết quả, thời gian. [Form liên hệ](../../src/components/ui/ContactForm.tsx) chỉ gửi tên và số điện thoại tới URL HTTPS hợp lệ. Cần xác nhận tên miền với bên nhận trước khi bật. |
| Kiến trúc | [Kiểm tra đầu vào](../../scripts/check-release-inputs.mjs) chặn bản giao thiếu file. Tách fixture khỏi storefront, kiểm tra snapshot và manifest ảnh. Worker đọc tuổi hàng đợi qua GET có xác thực và ghi cảnh báo khi đơn tự động chờ từ 180 giây, cần kiểm tra thủ công hoặc thiếu số liệu. |

## Bản build và cách đối chiếu

- [Đối chiếu tệp và SHA-256](verification.json) xác nhận bản sao `b775628` sạch trước và sau build. Cả 450 tệp đầu vào trùng từng byte với workspace, gồm 13 tệp chưa được Git theo dõi tại gốc. So theo đường dẫn trong `src`, `worker`, `wordpress`, `public`, `migrations`, `scripts`, `tests`, `.github/workflows`, các tệp cấu hình build, ESLint, `.gitignore`, package và lockfile. Cả 21 mã SHA-256 trong báo cáo Chrome khớp. PHP được ghi mã để đối chiếu phiên bản, có bộ kiểm thử riêng.
- Bản sao Git riêng dưới `output/reliability-20261215` lấy đầu vào đang có trên máy, gồm file chưa được theo dõi. Không stage hoặc commit vào repo làm việc. Bản sao dùng pnpm 10.14.0, phụ thuộc từ lockfile offline, snapshot ngày 13/12 và tắt blog. Đã loại ba đường dẫn ảnh của fixture cũ khỏi hai manifest. Không sửa giá, ảnh hay quy cách mẫu.
- Kiểm thử CMS đạt 5 + 21, thương mại 25 + 5, sản phẩm 16, Pages 4. Export fixture kiểm tra 17 HTML và 5 URL. Build storefront kiểm tra 15 HTML và 11 URL. Hai manifest ảnh trùng khớp trước và sau. Kết quả cục bộ trên Windows, chưa chạy GitHub Actions của commit phát hành.
- [Cách chạy các kịch bản](../README.md) và [quy trình phát hành](../../docs/release-recovery.md). Ảnh checkout minh họa [trước khi gửi](full/checkout-filled-390.jpg), [phí thay đổi](full/checkout-shipping-changed-390.jpg), [biên nhận](full/checkout-receipt-390.jpg) và [desktop](full/checkout-receipt-1440.jpg). Không có đơn hàng thật trong ảnh.
- Cập nhật kiểm thử video theo component hiện hành, mô phỏng đúng DOM khi bỏ qua hiệu ứng mở trang và đưa ngưỡng ẩn header về 80% theo tài liệu. [Đối chiếu các nội dung hiển thị](../../docs/wordpress-pages.md) không thay schema ACF.

## Điều kiện còn phải nghiệm thu

1. Đưa đầy đủ đầu vào vào bản giao chính thức, chạy CI từ checkout mới. Không phát hành riêng các file đang được Git theo dõi. Xác nhận tương thích khi nâng cấp schema plugin lên 4, tab cũ, Worker mới và khi rollback.
2. Trên staging tách biệt, chạy xuyên suốt trình duyệt → Cloudflare → Woo, gồm hai tab, ngắt kết nối, đổi phí, tranh tồn, Turnstile, hạn mức, KV thật và cache của host. Web Locks và IndexedDB chỉ bảo vệ trong cùng môi trường lưu trữ. Xóa dữ liệu, đổi thiết bị hoặc tự xác nhận đã đối soát vẫn cần quy trình của cửa hàng.
3. Xác minh cron khi WordPress không có lượt xem, hộp thư thử, người nhận cảnh báo khi hàng đợi ngừng tiến triển và khi mất cron. Log chỉ là tín hiệu. Diễn tập [đối soát Woo](../../docs/woo-recovery.md), phục hồi backup và đo thời gian khôi phục cùng số đơn có thể thiếu.
4. Kiểm tra quyền, thời hạn lưu và xóa dữ liệu, tên miền nhận liên hệ, bản nháp Zalo và hai trường POST. Thống nhất với bên nhận trước khi thêm loại hạt. Không thay đổi cấu hình hay dữ liệu site đang chạy trong vòng kiểm định này.
