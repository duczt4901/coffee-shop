# Kết nối Zalo Bot cho người mua

Mặc định tắt. Chế độ `buyer_bot` chỉ trả lời người chủ động gửi mã trong chat riêng sau khi đặt hàng. Khách không cần dùng Zalo để hoàn tất đặt hàng. Kênh báo đơn cho [chủ cửa hàng](zalo-owner.md) hoạt động độc lập. Cả hai luồng dùng chung một webhook.

## Chuẩn bị cùng chủ cửa hàng

1. Chủ cửa hàng mở Zalo Bot Manager bằng tài khoản Zalo đã xác thực, tạo Bot riêng tên **Bot Là Vườn Coffee** theo [hướng dẫn Zalo](https://bot.zaloplatforms.com/docs/create-bot/). Kiểm tra [hạn mức Basic](https://bot.zaloplatforms.com/) trước khi mở cho khách. Tại thời điểm triển khai thử, mỗi Bot tương tác tối đa 50 người dùng và gói cho phép gửi tối đa 3.000 tin mỗi tháng. Không tự chuyển sang gói trả phí.
2. Sao chép liên kết chia sẻ chính thức của Bot. Mở từ điện thoại thứ hai để chắc chắn liên kết dẫn đến đúng cuộc trò chuyện. Worker hiện chấp nhận đường dẫn HTTPS trực tiếp trên `zalo.me` gồm chữ, số, dấu gạch dưới, gạch ngang và dấu gạch chéo. Nếu Zalo cấp định dạng khác, kiểm tra trước khi cập nhật danh sách cho phép. Không thay bằng Zalo cá nhân, không chèn mã đơn hay token vào liên kết.
3. Giữ riêng Bot Token do Zalo cấp. Nếu chưa có khóa webhook, dùng trình quản lý mật khẩu tạo khóa ngẫu nhiên 64 ký tự chữ và số. Giữ khóa đã xác minh nếu đủ 32–256 ký tự. Không gửi các khóa qua chat, chụp màn hình, lưu trong Git hoặc đưa vào biến `NEXT_PUBLIC`.

## Kết nối khi đã sẵn sàng

1. Kiểm tra bản sao lưu D1 và đúng cơ sở dữ liệu `lavuon-orders` trên Cloudflare. Chạy `pnpm exec wrangler d1 migrations list ORDERS_DB --remote`. Khi đã xác nhận các migration đến `0003_notification_channels.sql` cần áp dụng, chạy `pnpm exec wrangler d1 migrations apply ORDERS_DB --remote` rồi kiểm tra lại danh sách. Migration bổ sung cột, chỉ mục và trigger, giữ nguyên các đơn đã tiếp nhận.
2. Phát hành Worker và giao diện cùng bản theo [quy trình checkout](cod-checkout.md). Giữ `ZALO_CUSTOMER_MODE=off` đến khi xác minh webhook. Trong Cloudflare, chọn Worker `coffee-shop`, đặt các biến sau dưới dạng Secret để giữ qua lần deploy sau. Có thể dùng `pnpm exec wrangler secret put TEN_BIEN` và nhập ở dấu nhắc riêng.

| Tên | Giá trị |
| --- | --- |
| `ZALO_BOT_TOKEN` | Bot Token của cửa hàng |
| `ZALO_WEBHOOK_SECRET` | Khóa webhook ở trên, từ 32 đến 256 ký tự |
| `ZALO_BOT_URL` | Liên kết công khai đã kiểm tra, sẽ được gửi cho trình duyệt |

3. Dùng chung [webhook](https://bot.zaloplatforms.com/docs/apis/setWebhook/) đã xác minh trong [hướng dẫn ghép chủ cửa hàng](zalo-owner.md). Nếu thiết lập lần đầu, vào Thiết lập chung trên Zalo Bot Manager và đặt URL `https://lavuon.cafe/api/zalo/webhook` cùng Secret Token trùng với `ZALO_WEBHOOK_SECRET`. Địa chỉ cũ `/api/zalo/receipt` vẫn nhận biên nhận. Không thay webhook của hệ thống khác.

4. Đặt `ZALO_CUSTOMER_MODE` thành `buyer_bot` trên cùng Worker. Chỉ kiểm thử với đơn mới được phép tạo. Trên biên nhận, mở **Nhận xác nhận qua Zalo**, sao chép mã, mở Bot và gửi riêng mã đó. Kiểm tra nhận một tin, gửi lại mã và xác nhận không phát sinh tin thứ hai. Đối chiếu `order_notifications` theo [hướng dẫn D1](cod-checkout.md#đối-soát). Hủy đơn thử trong WooCommerce.

## Các giới hạn cần biết

- Mã riêng dùng một lần trong 15 phút tính từ lúc D1 nhận đơn. Người có mã có thể nhận tin, nên chỉ gửi vào đúng Bot. Bot không kiểm tra chủ số điện thoại. Mã không xuất hiện trong link, log nghiệp vụ hay tin phản hồi. Mã hết hạn chưa dùng vẫn có thể còn trong D1 theo thời hạn lưu đơn.
- Worker xác thực [webhook](https://bot.zaloplatforms.com/docs/webhook/), bỏ qua nhóm, tin của Bot, mã sai, đã dùng hoặc hết hạn. D1 thu hồi mã và tạo dòng giao nhận trong cùng giao dịch. Worker chỉ dùng Chat ID của cuộc trò chuyện đó trong bộ nhớ để [phản hồi](https://bot.zaloplatforms.com/docs/apis/sendMessage/).
- Tin xác nhận đã nhận yêu cầu, chưa xác nhận tồn kho, thanh toán hoặc giao hàng. Không gửi tên, số điện thoại, địa chỉ hoặc ghi chú. Bot Basic gửi văn bản, không có thẻ OA. `sent` chỉ xác nhận API nhận tin. Kiểm tra `review` với `buyer_bot_quota`, `buyer_bot_rejected`, `buyer_bot_uncertain` hoặc `zalo_uncertain` khi bị ngắt. Không gửi lại tự động. Khi hết hạn mức, đặt `ZALO_CUSTOMER_MODE` thành `off` để ẩn lựa chọn trên biên nhận mới. Đơn vẫn đi qua D1 và WooCommerce.
