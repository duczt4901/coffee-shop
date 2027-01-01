# Phát hành và phục hồi storefront

## Kiểm tra bản giao

Trước khi phát hành, lưu ID phiên bản Worker đang phục vụ và bản sao lưu WordPress/WooCommerce đã kiểm tra. Xác nhận trạng thái migration D1, hàng đợi và quyền truy cập bản khôi phục. Chạy truy vấn chỉ đọc dưới đây trước và sau phát hành. Kiểm tra từng đơn cần đối soát trong WooCommerce trước khi thao tác lại. Không đưa thông tin khách hàng vào log.

```sql
SELECT 'orders' AS source, state, COUNT(*) AS total FROM order_requests GROUP BY state
UNION ALL SELECT 'notifications', state, COUNT(*) FROM order_notifications GROUP BY state
UNION ALL SELECT 'older_than_15min', 'outstanding', COUNT(*) FROM order_requests
  WHERE state IN ('pending','processing') AND accepted_at < unixepoch()-900
UNION ALL SELECT 'analytics', 'queued', COUNT(*) FROM ga_purchases;
```

Nếu số đơn treo tăng hoặc mất khả năng tra cứu, dừng nhận đơn mới và kiểm tra Worker, Queue, cron, Woo trước khi quyết định rollback. Giữ nguyên D1 và mã tham chiếu để tránh tạo lại đơn. Khi khôi phục Worker, đối chiếu lại các secret thay đổi kể từ phiên bản đó. Kiểm tra cả header và meta noindex sau triển khai.

1. Dùng checkout mới của đúng commit trên máy build. Chạy `node scripts/check-release-inputs.mjs` trước khi sinh dữ liệu. Lệnh chỉ đọc Git, báo tên tệp sửa, thiếu hoặc chưa được theo dõi trong các thư mục đầu vào, rồi so ba tệp dữ liệu storefront với snapshot. Không mang theo `.env*`, `.dev.vars`, `.next`, `out` hoặc cache media từ máy phát triển.
2. Dùng Node 22.12 trở lên và phiên bản pnpm ghi trong `package.json`. Chạy `pnpm install --frozen-lockfile`. Workflow [Validate static build](../.github/workflows/static-build.yml) kiểm tra kiểu, ESLint, CMS, Worker, checkout và danh mục. Giữ kết quả cùng SHA của commit.
3. Để kiểm tra storefront khi không có WordPress, đặt `CMS_BUILD_SOURCE=snapshot`, bỏ các biến ghi đè nguồn WooCommerce và ID Page, để trống `WORDPRESS_API_BASE_URL`. Chạy `pnpm build` và `pnpm check:static`. Snapshot bao gồm catalog, Pages, Yoast và media cục bộ. Blog dùng API riêng. Khi bật blog, lỗi đọc bài viết hoặc chuyên mục làm build dừng.
4. CI ghi SHA-256 của `src/data/image-placeholders.json` và `src/data/responsive-images.json` sau khi khôi phục snapshot sạch. Sau các test và lần build cùng snapshot, hai mã phải trùng. `pnpm test:cms-export` dùng máy chủ loopback và bản sao trong `output/`. Chỉ dùng `out/` của lần build phát hành đã qua kiểm tra. Nếu có cấu hình CMS riêng trong GitHub, CI chạy thêm một lượt build với cấu hình đó.

Khi thay đổi nội dung, làm theo [hướng dẫn đồng bộ WordPress](wordpress-pages.md). Kiểm tra phiên bản dữ liệu trước khi phát hành. Đồng bộ Pages, cài đặt site và media tôn trọng `Retry-After` theo giây hoặc ngày HTTP, tối đa ba lần đọc. Nếu thời gian chờ vượt 30 giây, dừng đọc. Chế độ `auto` có thể dùng snapshot cùng nguồn khi dịch vụ tạm lỗi. Chế độ `live` báo lỗi. Không phát hành thay đổi giá hoặc nội dung nếu build đã dùng bản dự phòng cũ.

## Diễn tập phục hồi ở môi trường tách biệt

- Ghi thời điểm sự cố, người phụ trách và lần sao lưu gần nhất đã kiểm tra. Giữ lại bản phát hành, snapshot, phiên bản Worker, plugin và cấu trúc bảng tương ứng. Ngăn môi trường thử gửi email thật, nhận thanh toán hoặc gọi dịch vụ sản xuất.
- Khôi phục cơ sở dữ liệu và media vào bản thử riêng. So mã đơn, trạng thái, tiền hàng, phí, tồn, mã đối soát và giao dịch cũ còn mở với biên nhận. Khoanh vùng các đơn từ sau thời điểm sao lưu. Đối soát đơn chưa rõ kết quả trước khi xử lý lại. Thực hiện [kiểm tra COD](cod-checkout.md) với hộp thư thử.
- Thử tab còn mở bằng bản cũ và tab mới sau rollback. Phát lại cùng giao dịch phải nhận cùng biên nhận, không trừ kho hoặc gửi thông báo thêm. Khi chưa bảo đảm tương thích, tạm dừng nhận đơn mới và giữ khả năng đối soát đơn cũ.
- Ghi thời gian đến khi dịch vụ dùng lại được, khoảng thời gian dữ liệu có thể thiếu, các chênh lệch và người xử lý. Chỉ khôi phục mã giao diện từ bản đã kiểm tra. Việc ghi đè dữ liệu WooCommerce đang vận hành cần kế hoạch riêng cho đơn mới phát sinh.
