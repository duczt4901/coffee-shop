# Đối soát đơn COD WooCommerce

Áp dụng cho [plugin 1.2.0](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php) và [luồng COD](cod-checkout.md). Phụ trách cửa hàng xác minh giao dịch, tồn kho và thông báo. Kỹ thuật phụ trách lịch chạy, cơ sở dữ liệu và thao tác đưa đơn trở lại hàng đợi. Ghi người trực và kênh cảnh báo trước khi mở bán.

## Cài đặt và giám sát

- Sao lưu toàn bộ cơ sở dữ liệu WooCommerce, gồm bảng `{prefix}lavuon_checkouts`, kho, giữ kho, Action Scheduler và dữ liệu đơn. Thử phục hồi riêng theo [quy trình phát hành](release-recovery.md). Cài plugin trước Worker mới. Kiểm tra `wp option get lavuon_cod_schema` trả về `4`. Plugin nâng cấp bằng `dbDelta` khi kích hoạt hoặc khi nạp phiên bản mới. Giữ nguyên các dòng cũ. Dừng nhận đơn mới nếu thấy `schema_upgrade_failed`.
- Triển khai Worker gửi `quote.sizeLabels` cùng thời điểm nâng cấp. Đơn biến thể mới cần một thuộc tính **Khối lượng** xác định và nhãn khớp tên giá trị trong WooCommerce. Worker cũ thiếu nhãn sẽ gặp 409 cho biến thể mới. Đơn có biên nhận vẫn được tra cứu với cùng ID và nội dung gốc.
- Dùng InnoDB và kiểm thử với phiên bản WooCommerce đang cài. Bản kiểm thử dùng WooCommerce 11.3.2 với cơ chế giữ kho xuyên suốt lúc chuyển trạng thái. Kiểm tra lại nếu có plugin điều chỉnh số lượng, thời hạn giữ, trạng thái được tính vào tồn, mã đơn, email hoặc tự commit trong lúc lưu. Bật quản lý kho ở cửa hàng và trên mặt hàng cần giới hạn, tắt bán vượt tồn cho các mặt hàng đó.
- Cấu hình lịch hệ thống của máy chủ chạy `wp cron event run --due-now --path=<wordpress>` mỗi phút bằng tài khoản vận hành WordPress. Trong **WooCommerce → Status → Scheduled Actions**, lọc `lavuon_cod_finalize_orders`, nhóm `lavuon-cod`. Khi ngừng truy cập web, kiểm tra liên tiếp ít nhất hai lượt hoàn thành và có lượt kế tiếp. Nếu trễ, kiểm tra nhật ký cron, tác vụ lỗi, kết nối DB và dung lượng máy chủ. Sau khi khắc phục, có thể chạy một lượt đến hạn bằng `wp action-scheduler run --hooks=lavuon_cod_finalize_orders --batch-size=1 --batches=1`.
- GET có xác thực của Worker nhận thêm `queueHealth.oldestSeconds` cho đơn tự động lâu nhất và `queueHealth.manual` cho số đơn cần người kiểm tra. Khi làm mới chính sách, Worker ghi `checkout_queue_attention` nếu tuổi đạt 180 giây hoặc có đơn cần người kiểm tra, và `checkout_queue_health_unavailable` nếu thiếu số liệu. Hai trường chỉ dùng để giám sát, không được đưa vào cấu hình công khai hoặc KV. Cấu hình cảnh báo từ log cho cả hai sự kiện và khi mất các lượt làm mới theo lịch. Việc có log chưa xác nhận có người nhận cảnh báo.
- Plugin yêu cầu giữ kho 60 phút. Đọc hạn thực tế trong bảng `{prefix}wc_reserved_stock` vì bộ lọc WooCommerce có thể rút ngắn thời gian. Log `oldest_minutes` xuất hiện từ phút 50 nếu tác vụ vẫn chạy. Ưu tiên xử lý ngay đơn gần hết hạn. Khi thời gian giữ còn dưới 30 giây hoặc đã hết, plugin yêu cầu Woo kiểm tra và giữ lại trước khi đổi trạng thái.

## Đọc hàng đợi

Thay `wp_` bằng tiền tố của đúng site. Câu lệnh chỉ đọc sau dùng thời gian UTC cho hàng đợi.

```sql
SELECT order_id, needs_review, attempts, last_reason, next_attempt_at, stock_verified,
       TIMESTAMPDIFF(SECOND, created_at, UTC_TIMESTAMP()) AS age_seconds
FROM wp_lavuon_checkouts
WHERE needs_review IN (1, 2)
ORDER BY created_at, order_id
LIMIT 100;
```

`needs_review=0` là đã đối soát, `1` là chờ tự động, `2` là chờ người xử lý. Mỗi lượt có tối đa 10 lần xử lý, khóa riêng từng đơn. Trước khi gọi Woo, plugin ghi `running` và hẹn thử lại. Lỗi tạm thời được thử sau 1, 2, 4, 8 phút. Lỗi lần thứ năm chuyển sang kiểm tra thủ công. Nếu lần thứ năm bị ngắt trước khi lưu kết quả, lượt đến hạn sau 16 phút ghi `interrupted`.

| Dấu hiệu | Việc cần làm |
| --- | --- |
| `order_unreadable`, `wrong_source`, `unexpected_status` | Đối chiếu ID, kho lưu đơn HPOS hoặc posts, nguồn `lavuon-cod`, phương thức COD và trạng thái. Không gán lại ID, tạo đơn thay thế hoặc tự mở đơn đã hủy. |
| `stock_unavailable`, `pending_stock_mismatch`, `stock_mismatch`, `hold_unconfirmed` | So ghi chú Woo, tồn thực tế, số lượng giữ của mọi đơn cùng sản phẩm, cờ giảm tồn và `_reduced_stock` từng dòng. Kiểm tra cả biến thể dùng kho sản phẩm cha. Xác nhận phương án giao hoặc hủy với cửa hàng nếu hết hàng. |
| `stock_unconfirmed` | Đọc trạng thái thật trong DB và kiểm tra có thao tác đồng thời hay không. Plugin khóa dòng đơn, kiểm tra lại `pending`, khóa kho theo ID quản lý và so mức giảm thực trước khi ghi `stock_verified=1` cùng giao dịch chuyển trạng thái. Khi lỗi, xác nhận rollback và kiểm tra cache. Nếu đơn đã chuyển trạng thái trước lúc nâng cấp hoặc được sửa tay, có thể thiếu bằng chứng này. Không tự sửa cờ, không đặt lại trạng thái để trừ kho lần nữa. Chuyển cho kỹ thuật đối chiếu lịch sử và bản sao lưu. |
| `mail_unconfirmed` | Kiểm tra người nhận New Order, hàng đợi gửi thư, nhật ký SMTP và hộp thư. Nếu đã gửi, kiểm tra cờ xác nhận của Woo. Chỉ gửi lại thông báo riêng lẻ khi chắc chắn chưa gửi. Tác vụ chỉ kiểm tra cờ, không đổi trạng thái lần nữa để phát thư. Cờ thành công của Woo chưa chứng minh thư vào hộp nhận. |
| `woo_exception`, `interrupted`, `result_write_failed` | Đọc lại trạng thái thực, kho và thư trước khi xử lý. Nếu trạng thái đã chuyển, lượt sau sẽ kiểm tra lại tác dụng phụ. Giữ cờ khi chưa xác minh đủ. |
| `queue_unavailable`, `queue_read_failed`, `claim_failed`, `queue_exception` | Kiểm tra schema, quyền ghi, InnoDB, kết nối và khóa DB. Đối chiếu lại từng đơn bị gián đoạn. |
| `receipt_unconfirmed` | Giữ nguyên mã giao dịch. Kiểm tra nguồn đơn, mã đơn, cấu trúc và phép tính trên biên nhận. Dòng phiên bản 2 còn đối chiếu với `_lavuon_receipt_digest` trên đơn lúc tạo. Dòng phiên bản 1 cũ không có mã băm độc lập. Đối chiếu backup nếu cần. Không dựng lại biên nhận từ giá hiện hành hoặc tổng đã sửa sau khi mua. |

## Đưa một đơn đã xác minh trở lại hàng đợi

1. Xử lý nguyên nhân, lưu bằng chứng nội bộ gồm ID đơn, lý do, số lượt, trạng thái và người duyệt. Tránh ghi dữ liệu khách, mã bí mật, nội dung yêu cầu hoặc token vào log. Giữ nguyên khóa chống trùng, biên nhận, thông tin kho và trạng thái Woo.
2. Với đơn đang chờ tự động, kiểm tra `next_attempt_at` và để tác vụ chạy. Với đơn chờ người xử lý, sau khi kiểm tra đúng nguồn, kho và thư, kỹ thuật thay ID, lý do và số lần thử dưới đây bằng giá trị vừa đọc. Chỉ cập nhật một dòng đang ở đúng trạng thái đã kiểm tra.

```sql
UPDATE wp_lavuon_checkouts
SET needs_review = 1, attempts = 0, next_attempt_at = NULL, last_reason = 'operator_retry'
WHERE order_id = <ID_DON> AND needs_review = 2
  AND attempts = <SO_LAN_THU> AND last_reason = '<LY_DO_DA_DOC>';
```

3. Nếu số dòng thay đổi khác 1, dừng và đọc lại. Theo dõi lượt kế tiếp. Đơn hợp lệ còn `pending` phải có đủ giữ kho trước khi chuyển `on-hold`. Đơn đã xử lý hoặc hủy được kiểm tra lại. Không chuyển về `pending`, gọi trừ kho bằng tay hoặc xóa cờ trực tiếp. Chỉ kết thúc khi có `processed` hoặc `cancelled`, tồn và thư đã khớp. Nếu lỗi tái diễn, giữ đơn ở diện đối soát và chuyển cho phụ trách cửa hàng.

## Kiểm thử

Chỉ dùng một WordPress cục bộ dùng riêng cho kiểm thử, hàng đợi trống, VND, tắt thuế, bật quản lý kho, plugin đã kích hoạt, khóa kiểm thử riêng. Chặn HTTP, mail và tiến trình cron tự động ngay khi khởi động môi trường. Chạy `wp eval-file tests/woocommerce-order-integration.php --path=<wordpress>` cho từng chế độ lưu đơn. Bài thử thay đổi thiết lập COD, tạo sản phẩm, đơn và lỗi giả. Không chạy trên site thật. Thử thêm hai tiến trình đồng thời, lịch máy chủ không có truy cập web và hộp thư thử riêng trước khi phát hành.
