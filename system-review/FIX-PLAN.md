# Kế hoạch khắc phục và kiểm soát ngoại lệ

Đề xuất sau [kiểm định](REPORT.md), chưa triển khai vào ứng dụng. Thứ tự dưới đây ưu tiên nguy cơ phát sinh đơn ngoài ý định và sai tiền. Giữ dữ liệu sản phẩm mẫu. Mọi thay đổi nội dung khách nhìn thấy cần đối chiếu nguồn WordPress, ghi vào [hướng dẫn](../docs/wordpress-pages.md) và làm theo [quy ước DOM](../docs/component-naming.md).

## Gói 1 · Định danh giao dịch và báo giá

**COD-01** · Frontend, Worker, plugin. Phân biệt một lần mua có chủ ý với từng lần gửi lại. Lưu tham chiếu giao dịch có thời hạn trước lần POST đầu tiên, phục hồi khi reload và phối hợp giữa các tab cho cùng lần mua. Chuẩn hóa điện thoại và thứ tự dòng hàng nhất quán. Không dùng riêng số điện thoại và giỏ làm khóa vĩnh viễn. Không lưu thông tin người nhận hay token Turnstile thô vào bộ nhớ bền vững để chống trùng.

- Sau timeout, hủy chờ hoặc lỗi đọc phản hồi sau khi đã gửi, chuyển sang trạng thái chưa xác định. Giữ giỏ, không hứa chưa tạo đơn, không tự tạo ID mới. Có cơ chế đối soát giới hạn quyền truy cập hoặc gửi lại đúng giao dịch với cùng ID và xác minh mới. Nếu mất cả dấu vết cục bộ, hướng dẫn kiểm tra với shop trước khi đặt lại.
- Cùng khóa và nội dung phải trả một biên nhận ngay cả khi giá đã đổi hoặc shop tạm ngưng. Khác nội dung phải báo xung đột. Đảm bảo khách có thể chủ động mua thêm một đơn giống hệt sau khi giao dịch trước đã rõ kết quả.
- Nghiệm thu với mất phản hồi sau commit, tải lại, tab thứ hai, định dạng điện thoại khác, gửi song song. Mỗi giao dịch chỉ tạo một đơn, trừ kho một lần và không nhân đôi thông báo.

**COD-02** · Ràng buộc từng mặt hàng, biến thể, số lượng, đơn giá và phí đã hiển thị với lần xác nhận. Máy chủ vẫn định giá độc lập. Với đơn mới, phát hiện chênh lệch trước khi ghi, trả báo giá cập nhật, giữ thông tin khách và đợi xác nhận rõ ràng. Tính cả trường hợp tab cũ chưa gửi trường báo giá mới. Tránh yêu cầu tải lại vô hạn khi catalog chưa đồng bộ.

- Đối chiếu 201 với giao dịch đã xác nhận, bao gồm tiền hàng, phí, tổng và trường hợp phí chưa biết. Nếu lệnh có thể đã ghi nhưng biên nhận mâu thuẫn, chuyển sang đối soát. Không tự gửi lại bằng ID mới.
- Phát lại 200 dùng biên nhận gốc. Xác minh tính hợp lệ theo đơn cũ trước khi xét chính sách hiện tại. Kiểm tra cả tăng, giảm giá, phí bằng 0, phí null và phí thay đổi lúc khách nhập.
- Tách rõ thông báo thay đổi giá, sản phẩm không còn bán và lỗi hạ tầng. Cập nhật [test hiện đang buộc 400](../tests/commerce.test.ts#L292) cùng lúc với hợp đồng mới.

## Gói 2 · Giỏ, đồng thời và hậu xử lý

**COD-03** · Trước POST, xác nhận lại phiên bản giỏ sau khi Turnstile hoàn tất. Khi lựa chọn hoặc giá thay đổi phải yêu cầu kiểm tra lại trước khi gửi. Sau POST, giữ riêng thông tin giao dịch đang xử lý. Không gắn biên nhận vào đơn khác, không xóa dòng vừa được thêm lại. Khi lưu giỏ lỗi, thông báo và đối soát bản cũ lúc khôi phục. Nghiệm thu trên giao diện đầy đủ với drawer, điều hướng, Tab khác, đóng trang, localStorage lỗi và hai yêu cầu đến lệch thứ tự.

**COD-04** · Giữ cờ khi không xác nhận được đơn. Phân biệt chưa đọc được, không đúng nguồn, đã hủy, đã xử lý và cần đối soát. Kiểm tra kết quả cập nhật cờ. Ghi số lần thử, lần thử tiếp theo và lý do. Giãn lần thử với lỗi tạm thời, chuyển lỗi kéo dài cho người phụ trách. Không để 10 đơn lỗi chiếm mọi lượt xử lý. Theo dõi tuổi đơn lâu nhất so với hạn giữ kho. Quá hạn phải kiểm lại tồn trước khi tiếp tục.

- Fixture cô lập gồm 10 đơn lỗi và đơn 11 hợp lệ, một lần đọc lỗi tạm thời, crash sau đổi trạng thái nhưng trước khi xóa cờ, scheduler chạy chồng, khôi phục sau quá hạn và hai khách tranh gói cuối. Đối chiếu đơn, kho, biên nhận và thông báo sau mỗi ca.
- Xác nhận lịch thật chạy khi không có khách mở WordPress. Cần quan sát đơn kẹt và có quy trình xử lý lại không lặp trừ kho. Dùng mailbox thử để kiểm tra gửi thông báo.

## Ma trận ngoại lệ đề xuất

Các tên dưới là nhóm kết quả mong muốn, chưa phải API đang có. HTTP một mình không xác định được liệu đơn đã lưu hay chưa.

| Tình huống | Phản hồi cho khách | Hành vi hệ thống |
| --- | --- | --- |
| Dữ liệu sai trước khi ghi | Nêu trường sai, giữ trường đúng | 400 hoặc 422, không ghi đơn |
| Xác minh chưa đạt | Cho thử lại xác minh | 403, token mới. Phân biệt lỗi dịch vụ xác minh 503 trước ghi |
| Quá giới hạn | Nêu thời gian chờ | 429, tôn trọng Retry-After, không tự gửi dồn |
| Đổi giá, phí hay tồn | Chỉ rõ dòng và số tiền thay đổi | 409, không ghi mới trước xác nhận |
| Cùng ID nhưng nội dung khác | Yêu cầu đối soát giao dịch trước | 409, không ghi đè, không tự đổi ID |
| COD tạm dừng có xác nhận | Thông báo tạm ngưng, giữ giỏ | Chặn đơn mới. Giữ đường khôi phục giao dịch cũ |
| Không chắc kết quả sau POST | Hiển thị đang kiểm tra, tránh gửi thêm | Giữ tham chiếu cũ, đối soát. Bao gồm timeout và biên nhận 201 mâu thuẫn |
| Đã nhận biên nhận hợp lệ | Hiện mã đơn và giá gốc | 201 mới hoặc 200 phát lại, cập nhật giỏ một lần |
| Kho, email hoặc scheduler trục trặc sau ghi | Giữ thông tin đơn đã nhận | Cảnh báo vận hành, đối soát và thử lại bước chưa xong |

## Gói 3 · Vận hành và quy trình phát hành

1. **REL-01** · Sửa ánh xạ test Worker, chạy nguyên trạng qua CI. Kiểm tra đầu vào Git của script CMS, snapshot, test và các component. Build từ checkout sạch. So manifest sau test với build sạch. Tách kỳ vọng offline của storefront và blog.
2. **Độ tin cậy dữ liệu** · Xác thực phiên bản và nội dung địa chỉ trước khi dùng, dự phòng nếu hỏng. Chỉ ghi nhận refresh thành công khi lưu KV thành công. Theo dõi tuổi bản hợp lệ, lỗi đọc, lỗi ghi và dự phòng. Tôn trọng Retry-After ở bước đồng bộ. Thử lỗi nguồn và KV cùng lúc.
3. **Chẩn đoán** · Mã đối chiếu không chứa thông tin người nhận, giai đoạn, kết quả, thời lượng, số lần thử và nguyên nhân đã chuẩn hóa. Cảnh báo khi có đơn chưa rõ kết quả, biên nhận sai, queue không tiến triển, cron trễ và tỷ lệ 429 hoặc 5xx tăng. Kiểm tra log không chứa dữ liệu khách hoặc secret.
4. **Nghiệp vụ phụ** · Đồng bộ quy tắc số điện thoại ở client và API. Sửa nhắc miễn phí khi phí bằng 0. Xác nhận với bên nhận trước khi mở rộng POST báo giá. Kiểm thử tách biệt nháp Zalo và endpoint thật trên staging. Rà quyền truy cập, lưu giữ và xóa dữ liệu ở Woo, bảng biên nhận và hạ tầng.

## Điều kiện chốt lại

- Bản giao sạch vượt build, CI, test hợp đồng và các ca lỗi bổ sung sau khi hiệu chỉnh tiêu chí cho luồng mới. Ghi rõ trường hợp đổi giỏ sau POST không dùng đơn thuần phép so tổng mới với biên nhận cũ.
- Staging cô lập theo [hướng dẫn COD](../docs/cod-checkout.md) xác nhận chống trùng, giá và kho đúng khi cạnh tranh và ngắt kết nối. Thử HPOS và chế độ cũ nếu vẫn hỗ trợ cả hai. Kiểm tra giới hạn, Turnstile, hàng đợi và email thử.
- Phục hồi backup vào môi trường tách biệt, đối chiếu đơn, tồn và khóa chống trùng. Kiểm tra rollback phiên bản khi vẫn còn tab cũ. Ghi nhận thời gian phục hồi, khoảng dữ liệu có thể mất và người xử lý từng cảnh báo.
- Critic kiểm lại độc lập với bằng chứng mới. System Director chỉ duyệt khi các lỗi P0 và P1 đã được giải quyết hoặc có căn cứ kiểm soát rủi ro tương ứng. Không dùng tỷ lệ test qua làm chứng nhận an toàn tuyệt đối.
