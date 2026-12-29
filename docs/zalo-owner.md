# Báo đơn cho chủ Là Vườn qua Zalo

Worker `coffee-shop` đọc cấu hình khi chạy. Trong [Cloudflare](https://dash.cloudflare.com/), vào **Workers & Pages → coffee-shop → Settings → Variables and Secrets**. Bấm **Deploy** sau mỗi lần chỉnh. Cấu hình `keep_vars` giữ biến trên Dashboard khi phát hành lại. Không đưa khóa vào WordPress, mã nguồn, biến Next.js hoặc nhật ký.

## Ghép bằng điện thoại và Dashboard

1. Dùng [Bot riêng](https://bot.zaloplatforms.com/docs/create-bot/). Bật thông báo trên điện thoại. Giữ `ZALO_OWNER_ENABLED=false` và `ZALO_CUSTOMER_MODE=off` trong lúc ghép.
2. Lưu ba [Secret](https://developers.cloudflare.com/workers/configuration/secrets/) khác nhau trên Worker. Dùng token Bot Manager cấp cho `ZALO_BOT_TOKEN`. Với `ZALO_WEBHOOK_SECRET`, Zalo cho phép 8–256 ký tự. Nên dùng 64 ký tự ngẫu nhiên. Kênh biên nhận khách hàng cần tối thiểu 32 ký tự. Tạo `ZALO_PAIR_CODE` gồm 12 chữ và số ngẫu nhiên. Bấm **Deploy**.
3. Trong Zalo Bot Manager → Thiết lập chung, kiểm tra [Webhook URL](https://bot.zaloplatforms.com/docs/apis/setWebhook/) là `https://lavuon.cafe/api/zalo/webhook`. Secret Token phải trùng với `ZALO_WEBHOOK_SECRET`. Nếu đã xác minh thành công, giữ nguyên. Tránh ghi đè URL của hệ thống khác.
4. Nhắn riêng cho Bot từ tài khoản nhận báo đơn. Gõ `/id`, một dấu cách, rồi giá trị `ZALO_PAIR_CODE`. Không gửi khóa webhook hay Bot Token. Bot trả ID của cuộc trò chuyện chỉ khi nhận đúng mã trong tin nhắn riêng mới, tối đa 5 phút. Worker không tự đăng ký người nhận.
5. Lưu riêng phần ID vào Secret `ZALO_CHAT_ID`, xóa `ZALO_PAIR_CODE`, đổi Text `ZALO_OWNER_ENABLED` thành `true`, giữ `ZALO_CUSTOMER_MODE=off` rồi **Deploy**. Khi đổi người nhận, tắt báo đơn, bỏ ID cũ và ghép lại bằng mã mới.

Trong Observability → Events, tìm `zalo_pair_replied` khi API nhận phản hồi. Kiểm tra `zalo_pair_code_mismatch` nếu sai mã, `zalo_pair_expired` nếu tin cũ, `zalo_pair_unconfigured` nếu thiếu khóa hoặc sai định dạng và `zalo_pair_reply_failed` hoặc `zalo_pair_unavailable` nếu gửi lỗi. Khi không có sự kiện, kiểm tra [webhook](https://bot.zaloplatforms.com/docs/apis/testWebhook/) và trạng thái triển khai. Worker đã bỏ polling. Lệnh cục bộ `pnpm zalo:owner` chỉ dành cho Bot thử nghiệm chưa có webhook.

## Mẫu tin trong WordPress

Vào [WooCommerce → Thông báo Zalo](https://lavuon.cu.ma/wp-admin/admin.php?page=lavuon-zalo). Nhập văn bản thường và giữ nguyên dấu ngoặc nhọn của biến, chẳng hạn `Số gói: {quantity}`. Bấm **Lưu mẫu tin**. Mẫu trống sẽ trở về mặc định.

| Biến | Nội dung |
| --- | --- |
| `{order_time}` | Giờ nhận yêu cầu trong D1 (`accepted_at`), hiển thị theo múi giờ Việt Nam, ví dụ 15:19 29/12/2026. Gửi trễ vẫn giữ mốc này. |
| `{order_id}`, `{order_url}` | Mã yêu cầu trên website và đường dẫn danh sách đơn WooCommerce. Bot báo ngay lúc tiếp nhận, khi chưa chắc đã có số đơn WooCommerce. |
| `{products}`, `{quantity}` | Sản phẩm, quy cách, số lượng từng dòng và tổng số gói. |
| `{subtotal}`, `{shipping_fee}`, `{total}` | Tiền hàng, phí dự kiến và tổng tạm tính. Khi phí chưa rõ, tổng ghi rõ chưa gồm phí. |
| `{customer_name}`, `{phone}`, `{email}`, `{address}` | Họ tên, SĐT, email và địa chỉ giao hàng của người đặt. Email trống hiển thị “Không cung cấp”. |
| `{notes}` | Ghi chú tùy chọn. Ghi chú là văn bản của khách, có thể chứa đường dẫn không đáng tin cậy. |

Worker đọc `GET /wp-json/wc/v3/lavuon-zalo-template` bằng quyền WooCommerce khi gửi báo đơn nội bộ. Không đọc cho ZBS hoặc biên nhận của khách. Khi WordPress lỗi, quá hạn hoặc tin vượt [2.000 ký tự](https://bot.zaloplatforms.com/docs/apis/sendMessage/), Bot dùng mẫu dự phòng. Khi không đối chiếu được giá hoặc sản phẩm, Bot chỉ nhắc kiểm tra yêu cầu.

## Vận hành

Plugin Zalo 1.2.0 chỉ trả biến `{order_time}` cho Worker gửi header `X-Lavuon-Order-Time: 1`. Worker cũ vẫn nhận mẫu có phân cách nhưng tiêu đề chưa có thời gian. Worker áp dụng bố cục mới khi WordPress trả về đúng mẫu mặc định cũ. Nếu đã tùy chỉnh, mẫu riêng vẫn được giữ. Để dùng bố cục mới sau khi cập nhật plugin, xóa nội dung mẫu và bấm **Lưu mẫu tin**. Mỗi dòng phân cách nằm ngoài `{products}` để các sản phẩm luôn liền nhau. Bot dùng `text_styles` cho tiêu đề và giá trị, với URL WooCommerce ở dòng cuối. Tin dự phòng khi WordPress không phản hồi vẫn ẩn thông tin người đặt.

- Chỉ báo yêu cầu COD mới từ lavuon.cafe sau khi D1 ghi nhận. Đơn có thể chưa xuất hiện ngay trong WooCommerce. Mẫu mặc định của WordPress có thông tin liên hệ người đặt. Kiểm tra đúng người nhận nội bộ. Khi không đọc được mẫu hoặc mẫu không hợp lệ, Worker dùng mẫu dự phòng bỏ thông tin liên hệ và ghi chú.
- Kiểm tra [hạn mức Bot Basic](https://bot.zaloplatforms.com/). Khi hết hạn mức hoặc không rõ kết quả gửi, [đối soát](cod-checkout.md#đối-soát) dòng `owner` ở trạng thái `review`. Lỗi bị từ chối rõ ràng có thể thử lại, tối đa 5 lần. Trạng thái `sent` nghĩa là API đã nhận tin. Để dừng báo đơn, đặt `ZALO_OWNER_ENABLED=false`.
- Chỉ dùng `ZALO_CUSTOMER_MODE=buyer_bot` sau khi cấu hình [webhook cho khách](zalo-buyer.md). Chế độ `zbs` cần OA, mẫu được duyệt, kiểm tra phí và gia hạn token theo [quy trình COD](cod-checkout.md). Giữ `off` khi chưa sẵn sàng. Biến cũ `ZALO_NOTIFICATIONS` chỉ có tác dụng nếu cả hai biến điều khiển mới đều vắng mặt.
