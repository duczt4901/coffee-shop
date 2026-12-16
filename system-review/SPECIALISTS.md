# Bảy đánh giá độc lập · 15/12/2026

Bản tổng hợp từ bảy phiên tách biệt, trước bước phân xử của System Director. Mỗi phiên nhận phạm vi riêng và được yêu cầu tự đọc code, không đọc kết luận của phiên khác. Các dòng tham chiếu ứng với cây làm việc lúc kiểm định. Số tiền là dữ liệu kiểm thử.

## 1. System Architect

- Tab đã mở và Worker triển khai sau có thể lệch catalog. [Form](../src/components/commerce/OrderForm.tsx#L68) gửi mặt hàng và phí. [Worker](../worker/woocommerce-order.ts#L51) dùng giá trên bản triển khai của nó. Kiểm tra hai bản A và B với cùng phí, khác giá.
- [Build](../package.json#L10) cần `scripts/prepare-cms.mjs`, test và chế độ snapshot cần `wordpress/storefront-snapshot.json.gz`. Cả hai cùng `tests/cms-snapshot.test.mjs` chưa được Git theo dõi tại lúc đo. Bản giao chỉ chứa diff của file tracked sẽ thiếu đầu vào. Cần kiểm tra trên checkout sạch của bản giao.
- [Blog](../src/lib/wordpress-blog.ts#L5) vẫn đọc WordPress khi bật. [Snapshot](../scripts/prepare-cms.mjs#L12) chỉ bao phủ storefront. Rà soát ghi nhận ba ảnh wp-* ngoài tham chiếu CMS đang có trong manifest ảnh. [Script](../scripts/generate-image-placeholders.mjs#L18) quét public. Cần so sánh build sạch với build sau fixture trước khi kết luận có dữ liệu thừa trên hosting.
- [KV](../worker/checkout-policy.ts#L34) bắt lỗi ghi, trả policy vừa đọc. [Cron](../worker/index.ts#L116) vẫn có thể báo đã refresh. Phải phân biệt đọc được chính sách với lưu thành công và theo dõi tuổi bản cuối.

## 2. Business Logic Critic

- Ưu tiên bảo toàn giá khách đã duyệt và danh tính giao dịch sau mất phản hồi. Mô phỏng xác nhận giá mới có thể được nhận và khóa đổi sau remount.
- [Mã lỗi](../worker/woocommerce-order.ts#L79) biến 409 thay đổi sản phẩm thành 400 chung. [Test](../tests/commerce.test.ts#L292) đang yêu cầu chính hành vi này. [Mẫu HTML](../src/components/commerce/OrderForm.tsx#L154) chấp nhận một số số điện thoại bị [schema](../src/lib/orders.ts#L12) từ chối, ví dụ số thử 02412345678.
- [Báo giá](../src/app/cung-cap/WholesaleCatalogue.tsx#L116) truyền loại hạt. [Form](../src/components/ui/ContactForm.tsx#L33) giữ loại hạt trong nháp Zalo nhưng hợp đồng POST tùy chọn chỉ có tên và liên hệ. Xác nhận nhu cầu của bên nhận trước khi đổi hợp đồng. [Giỏ](../src/components/commerce/CartDrawer.tsx#L22) có thể khuyên thêm hàng để miễn phí khi phí đã bằng 0. Xác minh ý định khi đóng giỏ mà chưa áp dụng lựa chọn thanh toán một phần.

## 3. Reliability Critic

- Mô phỏng trong RAM cho thấy cùng form chặn bấm đôi, cùng nội dung dùng lại khóa. [useRef và chữ ký thô](../src/components/commerce/OrderForm.tsx#L29) mất tác dụng chống trùng khi remount, dùng tab mới hoặc thay định dạng số điện thoại. Phân biệt retry cùng giao dịch với mua mới có chủ ý.
- [Payload](../src/components/commerce/OrderForm.tsx#L68) được chụp trước xác minh. Giỏ có thể đổi qua [drawer](../src/components/commerce/CartDrawer.tsx#L92). Mô phỏng thay giỏ trong lúc chờ vẫn gửi lựa chọn cũ. Sau POST, phản hồi cần gắn với đúng giao dịch. Lệch giá giữa tab và Worker cũng tái hiện trong mô phỏng.
- [useCart](../src/components/commerce/useCart.ts#L30) chuyển sang RAM khi không ghi được. Sau mua thành công, tải lại có thể đọc giỏ cũ. Yêu cầu thông báo và đối soát khi khôi phục. Hàng đợi lỗi kéo dài cần kiểm tra với thời hạn giữ hàng.

## 4. Exception Control Auditor

- [Lỗi chung](../worker/index.ts#L104) khẳng định chưa lưu và sẽ không trùng. [PHP](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L309) cho phép tiếp tục công việc khi client ngắt. Timeout sau gửi phải là kết quả chưa xác định cho đến khi đối soát.
- [Xử lý nền](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L404) có thể bỏ cờ xử lý khi đọc không ra đơn, hoặc chặn các đơn sau nếu 10 đơn đầu lỗi liên tục. Cần giữ dấu vết và tách đơn lỗi để xử lý tiếp.
- [Log](../worker/checkout-protection.ts#L16) thiếu thông tin phân biệt giai đoạn và nguyên nhân của nhiều lỗi 503. [Client CMS](../src/lib/wordpress.ts#L180) đọc Retry-After nhưng [generator](../scripts/generate-pages.mjs#L72) chờ theo bước 250 ms. Kiểm thử với đồng hồ giả, tôn trọng hạn chờ hoặc chuyển dự phòng rõ ràng.

## 5. Data Integrity Auditor

- Đã đọc [bảng replay](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L139), [InnoDB](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L201) và [giao dịch](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L317). Khóa cùng ID, lưu đơn, giữ kho và ghi biên nhận được thiết kế chung giao dịch. Cần thử ngắt tại từng bước trên các chế độ lưu thực tế.
- Đồng thuận về mất khóa và thiếu báo giá khách đã xem. Tại [finalize_orders](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L398), nhánh đọc lỗi hoặc sai nguồn vẫn có thể xóa cờ. Gặp trạng thái đã chuyển cần kiểm tra hệ quả trên kho trước khi kết luận xử lý xong. 10 đơn lỗi đầu có thể chặn đơn 11. Sau 60 phút giữ kho cần đối soát lại. Chưa chứng minh bán vượt kho.
- [Fixture tích hợp](../tests/woocommerce-order-integration.php#L39) dùng hằng secret thô trong khi [hướng dẫn](../docs/cod-checkout.md#L17) hỗ trợ chỉ cấu hình hash. Dùng bí mật thử nghiệm riêng trên bản cô lập, không hạ chuẩn cấu hình thật để chạy test.

## 6. Defensive Security Auditor

- Đã đối chiếu [giới hạn](../worker/checkout-protection.ts#L28), [xác minh](../worker/checkout-challenge.ts#L11), [xử lý đơn](../worker/index.ts#L55) và [quyền truy cập plugin](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L178). Cần kiểm chứng binding, Turnstile và quyền truy cập thực tế trên staging. Log ứng dụng giới hạn dữ liệu, chưa biết log hạ tầng và thời hạn lưu.
- Kiểm tra quyền đọc, thời hạn giữ, xóa dữ liệu Woo và bảng replay riêng. [Test liên hệ](../tests/contact-form.test.mjs#L38) chỉ kiểm tra HTML với endpoint mẫu. [Worker](../worker/index.ts#L126) không phục vụ /api/contact. Nếu bật POST, xác minh URL HTTPS, đích nhận và xử lý dữ liệu. Chưa phát hiện bằng chứng sự cố dữ liệu trong phạm vi rà soát phòng vệ.

## 7. Failure Testing Engineer

- Dùng Node 22, TypeScript và Worker trong RAM, giả lập mạng, KV và giới hạn. [Schema biên nhận](../worker/woocommerce-order.ts#L17) kiểm tra tổng cộng nhưng không ràng buộc đủ với báo giá của đơn mới. Khi giả lập giá hàng 119.000 và phí 25.000, phản hồi 201 có tiền hàng 1 và tổng 25.001 vẫn được nhận. Các ca phí 2.000.000 hoặc phí và tổng cùng null cũng được nhận. Tổng sai phép cộng, mã trống và tiền lẻ bị chặn.
- Tách 201 mới khỏi 200 phát lại. [Biên nhận cũ](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php#L338) hợp lệ có thể khác chính sách hiện tại. Hồi đáp mất sau ghi, cùng ID dù thay phí được phát lại với một bản ghi giả lập. Không suy diễn thành sự cố Woo thật.

- [Địa chỉ](../worker/address-catalog.ts#L20) dự phòng khi KV ném lỗi. KV có phiên bản hợp lệ nhưng nội dung hỏng hoặc `{}` vẫn được trả 200 và cache 300 giây trong mô phỏng. Chính sách hợp lệ 23 giờ được dùng, đủ 24 giờ kèm lỗi Woo trả 503. Turnstile lỗi, limiter lỗi, redirect, JSON hỏng và timeout đều có phản hồi lỗi có kiểm soát. Remount sau mất phản hồi tái hiện hai bản ghi giả lập.

Bằng chứng đối chiếu thêm của nhóm điều phối nằm trong [chín ca Chrome](checkout.json). Chưa kiểm chứng PHP, cơ sở dữ liệu, email, lịch chạy hay host thật.
