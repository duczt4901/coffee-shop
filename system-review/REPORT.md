# Kiểm định hệ thống · 15/12/2026

**System Director kết luận NO-GO cho mở bán COD công khai.** Hai lỗi chặn có thể khiến khách nhận hai đơn cho cùng một lần đặt hoặc phải trả mức giá khác giá đã xác nhận. Không có bằng chứng trong vòng kiểm định này cho thấy khách thật đã gặp các sự cố đó.

Đánh giá cây làm việc tại `aa12338` kèm thay đổi local và file chưa được Git theo dõi. [Kết quả Chrome](checkout.json) có SHA-256 của các đầu vào chính. [Bảy đánh giá độc lập](SPECIALISTS.md) gồm căn cứ file và dòng. [Kế hoạch khắc phục](FIX-PLAN.md) mô tả điều kiện để đổi verdict. Chưa sửa ứng dụng, cấu hình vận hành hay dữ liệu sản phẩm.

## P0 · Hai lỗi chặn

### COD-01 · Thử lại sau mất phản hồi có thể tạo đơn mới

[useOrder](../src/components/commerce/OrderForm.tsx#L68) tạo chữ ký từ biểu mẫu trước chuẩn hóa và [giữ khóa trong ref](../src/components/commerce/OrderForm.tsx#L29). [Worker](../worker/index.ts#L106) báo chưa lưu và cam kết không trùng khi mất phản hồi. [Plugin](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L309) có thể tiếp tục ghi sau khi đứt kết nối, chỉ phát lại theo mã cũ và hash phù hợp.

| Sau lần ghi giả lập đầu bị mất phản hồi | HTTP hai lần | Mã khác nhau | Đơn mô phỏng |
| --- | --- | ---: | ---: |
| Giữ nguyên form và gửi lại | 503 → 200 | 1 | 1 |
| Tải lại trang rồi gửi lại | 503 → 201 | 2 | 2 |
| Chỉ thêm khoảng trắng vào điện thoại | 503 → 201 | 2 | 2 |

Chuỗi thao tác đã tái hiện trong Chrome với các hook thật. Kho mô phỏng ghi trước rồi ném TimeoutError. Đây là bằng chứng mất định danh giao dịch ở client. Cần xác nhận ảnh hưởng tới số đơn, kho và email trên WooCommerce cô lập.

### COD-02 · Thiếu đối chiếu giá khách đã xem

Bản catalog cũ trong bộ nhớ của Chrome tính 199.000 ₫, [Worker](../worker/woocommerce-order.ts#L49) dùng 219.000 ₫, phí giữ nguyên. Phản hồi mô phỏng 201 có tiền hàng 219.000 ₫. [PHP](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L267) đối chiếu giá Woo với Worker. Trường hợp cả hai cùng cập nhật sau khi khách mở tab sẽ thiếu đối chiếu với giá ban đầu. Cần ràng buộc báo giá từng dòng trước khi tạo đơn mới. Giá quyết định vẫn do máy chủ tính.

## P1 · Các điều kiện vận hành chưa đạt

| Mã | Bằng chứng và phân xử |
| --- | --- |
| COD-03 | Trong lúc chờ xác minh, đổi lựa chọn từ 219.000 sang 119.000 ₫. [Payload cũ](../src/components/commerce/OrderForm.tsx#L68) vẫn được POST. Sau POST, phản hồi cho giao dịch cũ có thể hoàn toàn đúng. Ca `switch` chỉ cho thấy lựa chọn hiện tại và biên nhận có thể khác nhau. Cần tách trạng thái và thử qua drawer thật cùng tab thứ hai. |
| COD-04 | [finalize_orders](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L404) chọn 10 đơn cũ nhất. Lỗi kéo dài ở cả 10 có thể chặn đơn 11. Khi đọc không ra đơn hoặc sai nguồn, code vẫn có đường xóa cờ cần xử lý. Thời gian giữ kho là 60 phút khi quản lý kho bật. Đây là rủi ro qua đọc mã, chưa chứng minh bán vượt kho. [WP-Cron mặc định phụ thuộc lượt tải trang](https://developer.wordpress.org/plugins/cron/). Chưa biết host đang chạy lịch nào. |
| REL-01 | [Test Worker](../tests/worker-safety.test.mjs#L24) thiếu ánh xạ import mới. Node 22.16 dừng ở `ERR_UNSUPPORTED_RESOLVE_REQUEST` cho `./checkout-challenge` trước khi chạy bốn ca. Bổ sung ánh xạ challenge và policy tạm trong RAM cho kết quả 4/4, file thật vẫn lỗi. Ngoài ra bản bàn giao chỉ gồm file tracked sẽ thiếu script và snapshot của quy trình build đang sửa. |

## P2 · Ngoại lệ cần kiểm soát

- **Biên nhận** — [11 ca Worker](worker.json) cho thấy tổng sai phép cộng hoặc JSON lỗi bị chặn. Khi phản hồi tạo mới có số tiền sai nhưng phép cộng đúng, Worker vẫn nhận 201 với tổng 25.001 hoặc 2.119.000 thay vì 144.000 ₫. Thử nghiệm chủ động cấp phản hồi bất thường. Gộp kiểm tra này vào COD-02. Biên nhận phát lại 200 phải dựa trên giao dịch gốc.
- **Liên tục dữ liệu** — khi localStorage từ chối ghi, sau mua giỏ còn 1 dòng trong bộ nhớ và trở lại 2 dòng sau reload. Chưa chứng minh phát sinh thêm đơn. KV địa chỉ ném lỗi thì dùng gói dự phòng, nhưng KV có metadata hiện hành kèm JSON hỏng hoặc `{}` vẫn trả 200. Lỗi ghi KV chính sách tạo cả log thất bại và log đã refresh. Khi Woo giả lập mất kết nối, bản 23 giờ còn dùng được, đủ 24 giờ bị từ chối.
- **Khôi phục phía khách** — thay đổi giá hoặc tồn kho bị gộp thành 400, không có đơn được tạo trong ca này. Phí đổi được xử lý tốt hơn với 409, giữ khóa và cập nhật báo giá. Còn lệch quy tắc số điện thoại, nhắc miễn phí khi phí đã bằng 0, cần xác nhận yêu cầu loại hạt nếu bật endpoint liên hệ. Xem [nghiệp vụ và quyền riêng tư](SPECIALISTS.md).
- **Vận hành** — cần phân biệt nguyên nhân 503, kiểm tra log và lưu giữ dữ liệu, tôn trọng Retry-After trong đồng bộ, đối chiếu manifest sau fixture và nêu rõ blog bật vẫn cần kết nối. Các kiểm soát có sẵn gồm giới hạn, Turnstile, Zod, định giá phía máy chủ, kiểm tra InnoDB và rollback. Chưa nghiệm thu cấu hình thực tế.

## Độ phủ và giới hạn

| Nhóm | Kết quả |
| --- | --- |
| Kiểm thử có sẵn đã chọn | 15 commerce chạy TypeScript trong RAM và 46 ca bảo vệ, snapshot, liên hệ, phản hồi UI, catalog và Pages đều qua. Không phải toàn bộ CI. |
| [Chrome với form tối giản](checkout.json) | 2/9 tiêu chí đạt. Thử lại nguyên trạng và đổi phí đạt. 7 tiêu chí còn lại gồm cả yêu cầu mới và dấu hiệu cần xác minh. |
| [Worker trong Node](worker.json) | 6/11 tiêu chí đạt. 5 chưa đạt từ ba nhóm gồm biên nhận, địa chỉ và ghi cache. |
| Bộ worker-safety nguyên trạng | Dừng lúc nạp module. Không cộng bốn ca chạy tạm vào 61 ca ở trên. |

Các ca mô phỏng được chọn để thử điểm yếu, không đại diện cho tỷ lệ lỗi của khách hàng. Chưa chạy PHP/WP-CLI, Woo thật, transaction DB, hook tồn kho, email, cron, phục hồi backup hoặc triển khai Cloudflare. Không có đơn thật được gửi. [Cách chạy lại](README.md).
