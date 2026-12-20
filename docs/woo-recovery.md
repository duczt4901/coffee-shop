# Đối soát checkout và quay lui

Với bản D1, tra cứu theo [quy trình D1](cod-checkout.md#đối-soát) trước khi áp dụng hướng dẫn cũ dưới đây. Production đã chuyển REST v3 ngày 17/12/2026. Giữ tài nguyên cũ phục vụ quay lui. Xem [hợp đồng checkout](cod-checkout.md).

## Khi khách chưa thấy biên nhận (hệ cũ trước khi dùng D1)

- Giữ giỏ, ghi nhận mã tham chiếu và thời gian. Phân biệt lỗi trước khi gửi và kết quả chưa rõ bằng `orderAttempts` cùng `stage` của sự kiện `checkout_order_request`. Với `order_uncertain`, kể cả khi Woo trả lỗi, không gửi lại POST.
- Bản mới lưu dấu nhận mã ở `{prefix}options` với tên `lavuon_ref_<uuid>`. Dấu nhận không chứng minh Woo đã tạo đơn. Không xóa dấu này hoặc tự gửi lại. Trong Woo, kiểm tra các đơn quanh thời điểm trên, kể cả đơn chờ, lỗi và trong thùng rác. Đối chiếu metadata `lavuon_reference`, hàng, số lượng, tiền và trạng thái. Cần thử khả năng tìm metadata với HPOS trên staging. Nếu không tìm được bằng ô tìm kiếm, kiểm tra metadata của các đơn ứng viên qua quyền quản trị. Không kết luận đơn chưa tạo chỉ vì danh sách trống.
- Đã có đơn thì thông báo số đơn, xác minh tồn kho, email và phí trước khi xử lý. Dưới ngưỡng, dòng giao hàng 0 chỉ là khoản tạm ghi, cần gọi xác nhận. Nếu có nhiều đơn, tạm giữ xử lý để đối soát từng đơn. Chỉ cho khách đặt mới khi đã xác minh không còn yêu cầu đang xử lý hoặc đơn cần giữ. Nút “Tôi đã đối soát với cửa hàng” chỉ gỡ chặn trên trình duyệt.
- Tab cũ hoặc IndexedDB còn giao dịch cần đối soát riêng qua hệ cũ. Giữ dữ liệu và bản ghi phục vụ tra cứu. Không chuyển yêu cầu cũ thành POST v3.

## Điều kiện chuyển đổi

1. Sao lưu WordPress, plugin, hook bảo vệ REST v3 và cơ sở dữ liệu gồm các dấu nhận mã, cấu hình và Worker kèm assets, kiểm thử khôi phục biệt lập. Kiểm kê lại PHP, cron của host và dữ liệu. Lần kiểm tra 17/12 còn lỗi File Manager và phpMyAdmin. Đối chiếu `{prefix}lavuon_checkouts` (cả `needs_review=1` và `2`), đơn HPOS, giữ kho trong `{prefix}wc_reserved_stock` và hàng đợi `lavuon_cod_finalize_orders`. Đơn thử #478 không giao. Không tự đổi trạng thái hay xóa dữ liệu.
2. Trên Woo thử nghiệm dùng khóa mới, xác minh HTTPS, quyền đọc cấu hình, COD, vùng VN và ngưỡng 500.000 ₫. Thử trên/dưới/đúng ngưỡng, đổi giá, mua đồng thời món cuối, trừ kho và hủy hoàn kho, email quản trị/khách, mất phản hồi sau ghi đơn và đối soát theo mã. Kiểm tra độ trễ và hạn mức hosting. Dừng nếu kết quả tiền, kho, phí, email hoặc đối soát sai.
3. Sau khi được duyệt riêng, chuyển cùng lúc Worker và assets. Tránh chạy ngẫu nhiên hai hệ tạo đơn. Theo dõi cấu hình, lỗi, độ trễ và đơn thực nhận. Giữ đường quay lui, bảo vệ bí mật và đối soát hết tác vụ cũ. Không tạo đơn production để thử khi chưa có phép.

## Quay lui và dọn sau nghiệm thu

Với bản chờ người bán xác nhận, đặt `CHECKOUT_PAUSED=true` để tạm ngừng nhận yêu cầu. Giữ nguyên plugin 1.1.0 và mọi mã đã nhận. Khôi phục Worker và assets liền trước cùng `WOO_VN_ZONE_ID` và kiểm tra công tắc COD trong Woo vì Worker cũ dùng cổng này. Tiếp tục xử lý thủ công các đơn `wc-lavuon-review` còn tồn. Không gửi lại đơn khi chuyển phiên bản. Xem [luồng xác nhận của cửa hàng](cod-checkout.md).

Ngày 17/12, Worker `11fc3c54-f447-4af3-ac84-164ed4b483b2` nhận 100%. Bản trước là `752d15bb-cc05-4723-ab68-2d1a15567eb2`. Cả hai cron còn trên Cloudflare. Bản v3 chỉ xử lý cron địa chỉ. Woo vùng 1, phương thức 1 trước khi đổi là Free shipping → No requirement, mức tối thiểu 0. Hiện là Minimum order amount 500000. Chỉ khôi phục quy tắc cũ sau khi đã đưa Worker về bản cũ. Không kích hoạt lại khóa thử đã thu hồi. #477 ở thùng rác còn cờ email chưa xác nhận, #478 chờ thanh toán, #480 đã hủy. Không giao các đơn thử.

Khi có lỗi, tạm dừng nhận đơn, xác định mốc chuyển, đối soát đơn v3 kể cả lần gửi mất phản hồi. Khôi phục đồng bộ Worker, assets, binding, khóa an toàn, plugin và lịch cũ theo bản đã kiểm tra ngay trước phát hành. Phiên ghi nhận lúc audit là `752d15bb-cc05-4723-ab68-2d1a15567eb2`. Không khôi phục đè cơ sở dữ liệu đang bán. Trước khi mở lại phải xử lý các mã v3 còn chờ vì frontend cũ không đọc được chúng.

Giữ `lavuon-order-guard.php` và các dấu nhận mã v3, kể cả khi dọn hệ COD cũ. Chỉ sau phê duyệt dọn riêng và hết cửa sổ quay lui mới gỡ plugin COD, route, hook và cron riêng, `lavuon_cod_policy`, `lavuon_cod_schema`, hằng bí mật cũ, `WOO_ORDER_SECRET`, binding `CHECKOUT_POLICY` và cron ba phút. Kiểm tra lại khóa thử đã lộ để thu hồi theo quyền được cấp. Gỡ đoạn đọc IndexedDB chuyển tiếp sau đối soát. Muốn xóa bảng riêng phải có phê duyệt xóa, bản sao lưu đã thử và không còn giao dịch chờ. Giữ dữ liệu Woo, Action Scheduler dùng chung, plugin Cài đặt Là Vườn, KV và lịch địa chỉ.
