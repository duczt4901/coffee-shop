# Kiểm thử WooCommerce COD ngày 16/12/2026

WordPress 7.2, WooCommerce 11.3.2, PHP 8.4.28, MariaDB 10.11.20 InnoDB trên máy cục bộ. Plugin 1.2.0, schema 4. Site tạm dùng dữ liệu giả, cơ sở dữ liệu riêng chỉ lắng nghe loopback. WordPress chặn HTTP bằng `pre_http_request`, chặn thư bằng `pre_wp_mail`, PHP tắt `mail`. WP-Cron và tiến trình chạy nền qua HTTP bị tắt. MariaDB đã báo `Shutdown complete` sau lần kiểm tra cuối.

## Kiểm tra lặp lại được

PHP lint thành công cho [plugin](../../wordpress/lavuon-cod-orders/lavuon-cod-orders.php) và [bài tích hợp](../../tests/woocommerce-order-integration.php). Chạy `wp eval-file tests/woocommerce-order-integration.php` trên site riêng, đồng bộ bằng `wp wc hpos sync`, chuyển kho qua lệnh `wp wc hpos disable` hoặc `enable`, rồi chạy lại trên tiến trình mới. Cả HPOS và chế độ posts đều trả mã thoát 0.

| Ca kiểm tra | Kết quả ở cả hai chế độ |
| --- | --- |
| Xác thực, tạm ngưng, dữ liệu bị rút ngắn khi làm sạch, báo giá cũ | Từ chối trước ghi. Thay đổi phí trả chính sách công khai, không lộ số liệu hàng đợi. |
| Phát lại khi ngừng bán, thay đổi giá và sửa tổng đơn sau mua | Trả đúng biên nhận ban đầu. Khác nội dung trả 409. Sửa trực tiếp số tiền hoặc tổng mâu thuẫn trả 503. |
| Biến thể có thuộc tính riêng và taxonomy chung | Thiếu hoặc sai nhãn **Khối lượng** trả 409. Nhãn đúng giữ và trừ một đơn vị kho cha. Phát lại khi đã hết hàng trả 200. |
| Woo bỏ qua giữ kho hoặc ném lỗi khi lưu dòng hàng sau khi có ID | 503. Kiểm tra SQL sau lỗi lưu không còn đơn, dòng hàng, bản ghi giao dịch hay giữ kho. Gửi lại cùng ID thành công. |
| Mười dòng lỗi rồi đến đơn hợp lệ | Chín dòng đã lỗi bốn lần chuyển sang đối soát, một dòng chờ thử lại. GET có xác thực cho thấy tuổi ít nhất 300 giây và chín đơn cần người xử lý. Đơn kế tiếp vẫn tiến triển. |
| Khóa từ kết nối khác, lỗi đọc tạm thời và mất cập nhật kết quả sau chuyển trạng thái | Bỏ qua khóa đang bận. Sau khi đọc lại và chạy nhiều lượt, tồn giảm từ 8 xuống 6, giữ kho về 0, một sự kiện New Order và một lần gọi thư quản trị cho đơn đó. |
| Giữ kho hết hạn | Khi còn hàng, Woo giữ lại và chuyển trạng thái. Khi khách khác đã giữ hết hàng, đơn trước chuyển sang `stock_unavailable`. Hai biên nhận vẫn tra cứu được. |
| Sai nguồn, hủy và lỗi gửi thư | Sai nguồn chuyển kiểm tra thủ công. Đơn đã hủy không mở lại. Thử lại `mail_unconfirmed` không phát lại thư hay trừ thêm kho. Xác nhận gửi riêng giúp hoàn tất. |
| Ép SQL giảm kho khớp 0 dòng | Đơn thử HPOS 158 và posts 174 chuyển `stock_unconfirmed`. SQL đọc tồn vẫn bằng 4, giữ 2, trạng thái `pending`, `stock_verified=0`, không phát thông báo New Order. |
| Ghi hủy từ kết nối DB thứ hai ngay trước khóa dòng đơn | Đơn thử HPOS 159 và posts 175 giữ `cancelled`, chuyển kiểm tra thủ công, không phát thông báo New Order. Đây là mô phỏng trực tiếp lần ghi trạng thái. |

## Hai tiến trình PHP đồng thời

Chạy thêm một kịch bản tạm ngoài repo, mỗi chế độ tạo hai sản phẩm đơn giản có tồn 1. Hai tiến trình WP-CLI độc lập gọi REST nội bộ cùng lúc. Cho cùng ID, hai tiến trình đợi nhau ngay trước khi gửi. Với ID riêng, hai tiến trình đợi nhau tại `woocommerce_before_order_object_save`. Đọc giữ kho trước khi chạy hai lượt hậu xử lý, đếm thông báo và đối chiếu số giao dịch hoàn tất, tồn và giữ kho.

| Lưu đơn | Cùng ID | Hai ID tranh đơn vị cuối |
| --- | --- | --- |
| HPOS | 201 và 200, cùng đơn 183 | 201 đơn 185 và 409 |
| Posts | 201 và 200, cùng đơn 178 | 201 đơn 180 và 409 |

Mỗi sản phẩm giữ 1 trước xử lý. Sau xử lý mỗi sản phẩm có đúng một giao dịch hoàn tất, tồn 0, giữ 0. Mỗi chế độ có tổng cộng hai sự kiện thông báo cho hai đơn.

## Giới hạn và vận hành

Đã chạy thủ công Action Scheduler bằng `wp action-scheduler run --hooks=lavuon_cod_finalize_orders --batch-size=1 --batches=1`. CLI ghi hoàn thành tác vụ 38 dù dòng tổng kết in 0. Truy vấn bảng Action Scheduler xác nhận hai lượt hoàn thành tính cả lần thử trước và một lượt kế tiếp đang chờ. Truy vấn cuối không còn dòng `needs_review` bằng 1 hoặc 2.

Chưa xác nhận lịch tự chạy trên máy chủ, thư đến hộp nhận, tích hợp plugin của môi trường thật, khôi phục backup hay luồng HTTP qua Worker và Turnstile. Lỗi ghi kết quả dùng bộ lọc SQL, không ngắt nguồn máy chủ. Cần kiểm tra các điều kiện triển khai theo [hướng dẫn đối soát](../../docs/woo-recovery.md).
