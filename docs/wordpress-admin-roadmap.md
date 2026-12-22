# Kế hoạch tổ chức lại quản trị WordPress cho Là Vườn

**Tiến độ ngày 22/12/2026.** WordPress đã dùng Là Vườn Site Settings 2.0.0. Bảy Page giữ ID và khóa ACF. Quyền lợi, mức miễn phí và 17 câu hỏi đã chuyển nguồn. Bản dựng cũ và bản đồng bộ mới đều hoạt động. Giữ nguyên câu trả lời về phí giao hàng theo yêu cầu của chủ shop. Xem [hướng dẫn vận hành](wordpress-pages.md#quản-trị-phiên-bản-2) để phân biệt nguồn hiện tại và dữ liệu cũ.

**Phần còn lại.** Bản sao tại máy chỉ gồm nội dung công khai, schema, gói plugin trong repo và snapshot. Cần bản sao database và uploads từ hosting cho diễn tập phục hồi đầy đủ. Chưa kết nối dịch vụ chạy bản dựng, tên miền xem trước có kiểm soát truy cập hay triển khai storefront lên Cloudflare. Chưa có buổi nghiệm thu của chủ shop. Tiếp tục giữ các trường cũ để quay lại khi cần.

## 1. Kết quả cần đạt

Một người vận hành có thể vào WordPress để sửa thông tin, biết vị trí nào trên website sẽ thay đổi, xem trước, xuất bản và xác nhận phiên bản đang hiển thị. Ưu tiên dùng hạ tầng hiện có và tránh phát sinh phí định kỳ ngoài tên miền. Giữ giao diện khách hàng, đường dẫn, hiệu ứng, giỏ khách và quy trình tiếp nhận đơn COD hiện tại.

Ba tình huống dùng để đánh giá toàn bộ kế hoạch

1. Chủ shop đổi ngưỡng miễn phí một lần. Benefits, trang sản phẩm, giỏ, checkout và Worker áp dụng cùng một mức cho cùng phiên bản. Đơn đã tiếp nhận vẫn đối soát được theo chính sách lúc gửi.
2. Chủ shop sửa câu trả lời về đổi trả, thấy danh sách nơi đang dùng rồi xem trước FAQ, trang sản phẩm và trang bán sỉ có chọn câu đó. Sắp lại câu hỏi không làm trang khác lấy nhầm câu trả lời.
3. Chủ shop đổi ảnh hero, đọc cảnh báo về tỷ lệ ảnh, xem trước trên điện thoại và xuất bản. Nếu nguồn ảnh lỗi, website tiếp tục phục vụ bản trước và WordPress chỉ rõ chỗ cần sửa.

## 2. Cấu trúc quản trị đích

Giữ menu WordPress quen thuộc. Dùng nhóm **Là Vườn** làm nơi truy cập nhanh nội dung dùng chung và trạng thái website. Mỗi loại dữ liệu chỉ có một nơi ghi chính thức. Các màn hình khác cung cấp liên kết tới nơi sửa.

| Nơi chỉnh sửa | Nội dung | Quy tắc hiển thị |
| --- | --- | --- |
| Trang → Trang chủ, Về chúng tôi, Câu chuyện, Sản phẩm, Hợp tác bán sỉ, Liên hệ, FAQ | Hero, tiêu đề, nội dung, ảnh và CTA riêng của từng trang | ACF chia theo section, thứ tự trùng với trang khách xem. Trang Sản phẩm là trang danh mục. Trang FAQ quản lý lời dẫn và bố cục chung. |
| Là Vườn → Nội dung dùng chung | Liên hệ, điều hướng, footer, biểu mẫu, ảnh giao diện, Quyền lợi, Khám phá Là Vườn | Mở rộng plugin `lavuon-site-settings`. Mỗi nhóm có mô tả nơi sử dụng và nút lưu riêng. |
| Hỏi đáp → Câu hỏi, Nhóm câu hỏi | Câu hỏi, câu trả lời, nhóm, trạng thái, thứ tự | Một bản ghi cho mỗi câu hỏi. Các trang chọn câu bằng tham chiếu. |
| Sản phẩm → Sửa sản phẩm | Giá, tình trạng bán, khối lượng, ảnh chính, gallery, thuộc tính hạt, mô tả | WooCommerce quản lý cả sản phẩm đơn và sản phẩm có biến thể. |
| WooCommerce → Vận chuyển | Điều kiện miễn phí và cách tính phí dưới ngưỡng | Một chính sách có phiên bản, áp dụng chung cho giao diện và xử lý đơn. |
| WooCommerce → Đơn hàng | Tra cứu, xác nhận đơn và xử lý ngoại lệ | Giữ D1, hàng đợi và cơ chế đối soát hiện có. Việc xuất bản nội dung độc lập với quy trình đơn hàng. |
| Bài viết | Soạn nội dung, ảnh, chuyên mục và lưu bản nháp | Chuẩn bị trong WordPress. Giữ tắt đường dẫn công khai, menu, liên kết và sitemap cho đến khi chủ shop mở tính năng. |
| Trang chính sách dài nếu có | Văn bản, ảnh trong bài, liên kết | Dùng trình soạn thảo WordPress với danh sách block được hỗ trợ. |
| Yoast và Cài đặt WordPress | Tên thương hiệu, tagline, SEO, ảnh chia sẻ, breadcrumb | Giữ nguồn hiện tại. Đặt lối tắt ở Là Vườn, tránh tạo bản sao. |
| Là Vườn → Xuất bản website | Thay đổi đang chờ, xem trước, trạng thái cập nhật, bản đang chạy, lịch sử | Phân biệt lưu nội dung tại WordPress và phát hành ra website. |
| Frontend và Worker | Bố cục, animation, breakpoint, kiểm tra dữ liệu, trạng thái giao dịch | Chỉ mở trường biên tập khi chủ shop có nhu cầu chỉnh thường xuyên. |

## 3. Thứ tự triển khai

Ước lượng sơ bộ cho một người triển khai đã quen dự án, tính theo ngày công, chưa gồm thời gian chờ hosting hoặc duyệt nội dung. Chốt lại sau phase 0. Các mốc có thể phát hành độc lập. Chỉ gỡ đường đọc cũ ở phase 7.

| Phase | Công việc | Phụ thuộc | Ngày công |
| --- | --- | --- | --- |
| 0 | Kiểm kê, sao lưu, đối chiếu | Không | 1–2 |
| 1 | Quy ước dữ liệu và màn hình quản trị mẫu | 0 | 2–3 |
| 2 | Nội dung chung, Benefits và vận chuyển | 1 | 3–5 |
| 3 | Thư viện FAQ và chính sách dùng chung | 1, dùng biến phí từ 2 | 3–5 |
| 4 | Biên tập từng trang và media | 1–3 | 3–5 |
| 5 | Danh mục, mô tả dài và kiểm soát dữ liệu bán hàng | 2, 4 | 4–6 |
| 6 | Xem trước, đồng bộ và xuất bản | Bắt đầu khảo sát ở 0, hoàn thiện sau 2–5 | 4–7 |
| 7 | Chuyển hẳn, bàn giao, thu gọn | 6 | 2–3 |
| **Tổng** | **Phạm vi cơ bản, preview theo bản dựng riêng** | | **22–36** |

Phạm vi này giả định hosting hỗ trợ cơ chế kích hoạt bản dựng và máy chạy tác vụ đọc được WordPress. Preview trực tiếp từng phím gõ, thay nền tảng hosting, thêm thanh toán online, đa ngôn ngữ hoặc tính phí nhiều vùng là các dự án riêng.

## Phase 0 · Kiểm kê và thiết lập đường quay lại

**Mục tiêu** là có một bản đối chiếu trước khi thay đổi nơi lưu thông tin.

- Đối chiếu manifest trong repo, cấu hình ACF đang dùng, REST API, snapshot và trang đang phục vụ. Kiểm tra cả dữ liệu bị bộ đồng bộ thay thế, ẩn, lọc hoặc dùng mặc định.
- Lập bảng cho từng trường gồm nguồn, ID, key, nhãn hiện tại, giá trị mẫu, nơi sử dụng, nơi sửa đích, quy tắc khi để trống, cách chuyển và trạng thái. Phân loại giữ, chuyển, gộp, ngừng dùng hoặc chờ xác minh.
- Bắt đầu với Trang chủ 24, Về chúng tôi 28, Câu chuyện 31, Sản phẩm 34, Liên hệ 37, FAQ 40 và Hợp tác bán sỉ 296. Xác minh ID theo môi trường. Đối chiếu Page 293 cũ với plugin thiết lập chung.
- Ghi nhận URL, ảnh, văn bản, thứ tự FAQ, thuộc tính, biến thể, giá, SEO và trạng thái lập chỉ mục. Phân biệt dữ liệu Lorem chủ shop muốn giữ để xem giao diện với thông tin chính thức.
- Sao lưu cơ sở dữ liệu WordPress, uploads, schema ACF, phiên bản plugin, nội dung cấu hình và bản phát hành storefront/Worker. Lưu ở nơi riêng có kiểm soát truy cập. Snapshot frontend chỉ chứa một phần dữ liệu WordPress.
- Xác minh năng lực hosting, giới hạn tài nguyên, đường gọi webhook, khả năng đọc REST từ môi trường build, nơi lưu preview và hạn mức miễn phí. Ghi thời gian một lần đồng bộ, build và triển khai làm mốc so sánh.

**Bàn giao và nghiệm thu.** Có bảng đối chiếu, bản sao có thể khôi phục ở môi trường riêng và danh sách chênh lệch. Mỗi trường đang hiển thị có nguồn xác định. Không đưa dữ liệu khách hàng vào môi trường preview. Nếu thiếu bản sao hoặc không đọc được một nguồn, giữ nguyên nhóm đó và xử lý các nhóm độc lập trước.

## Phase 1 · Thống nhất cách tổ chức dữ liệu và làm một màn hình mẫu

- Tách ba việc dễ bị lẫn khi chuyển đổi. Đổi nhãn quản trị, đổi tên dùng trong frontend và đổi khóa lưu ở WordPress. Ưu tiên hai việc đầu. Giữ khóa lưu ổn định nếu dữ liệu đúng và biên tập viên không cần thấy khóa đó.
- Đặt tên mới theo ý nghĩa. Ví dụ nhóm Hero có tiêu đề, ảnh nền, ảnh thay thế, nhãn nút và đích đến. Tránh tên gắn với thẻ HTML hay thứ tự như `h2_2`. Với tiêu đề gồm hai dòng có chủ ý, giữ thông tin xuống dòng khi chuyển.
- Đặt trách nhiệm chuyển dữ liệu cũ vào bộ đồng bộ. Giao diện đọc cấu trúc đã chuẩn hóa. Quy định rõ thiếu trường, chủ động bỏ trống, giá trị 0, trường không hợp lệ và bản ghi đã gỡ. Không tự khôi phục CTA mà chủ shop đã ẩn.
- Dùng manifest để quản lý schema, xuất JSON ACF và cấu hình plugin khi schema thay đổi. Giá trị biên tập thực tế thuộc WordPress. Đối chiếu trước khi nhập từng nhóm để tránh ghi đè thay đổi trực tiếp trên CMS.
- Thiết kế mẫu nhóm Liên hệ trong plugin đang có. Hiện mô tả nơi sử dụng, trường bắt buộc, ví dụ, lỗi ngay dưới ô, nút lưu nhóm và liên kết xem trang liên quan. Lưu Liên hệ phải giữ nguyên các nhóm khác.
- Thiết lập cách xem bản dựng thử riêng từ snapshot ở giai đoạn này để dùng cho các lần chuyển tiếp theo. Tự động hóa thao tác cho chủ shop ở phase 6.

**Nghiệm thu.** Sửa email mẫu một lần, xem được kết quả dự kiến ở footer và Liên hệ. Xóa giá trị tùy chọn, lưu và mở lại vẫn trống. Snapshot cũ vẫn tạo được giao diện. Cấu hình công khai chỉ xuất các trường đã chọn.

**Quay lại.** Trở về giao diện quản trị và bộ đọc cũ. Giai đoạn này giữ nguyên khóa gốc.

## Phase 2 · Gom nội dung chung và đưa quy tắc giao hàng về đúng nơi

### 2A. Nội dung dùng chung

- Mở rộng plugin hiện có. Giữ liên hệ, menu, footer, biểu mẫu, ảnh và ba card Khám phá Là Vườn. Chia thành tab hoặc trang con, có chỉ dẫn rõ nơi dùng. Giữ FAQ ở nhóm liên kết nhỏ, số điện thoại và Zalo ở hai dòng riêng trong footer.
- Chuyển ba quyền lợi, tiêu đề và nhãn đóng hộp thông tin từ Page 24 tới nhóm Quyền lợi. Mỗi quyền lợi có tên nội bộ ổn định, tiêu đề, nội dung và thứ tự. Hiển thị danh sách nơi dùng gồm Trang chủ và chi tiết sản phẩm.
- Giữ nội dung hiện có, kể cả Lorem. Tách cảnh báo về dữ liệu mẫu khỏi hành vi hiển thị, duy trì quy tắc lọc dữ liệu mẫu trong thông tin SEO.
- Xác định chủ sở hữu nhãn “Khám phá cà phê” hiện lấy từ `about_cta_2` của Page 28. Nếu hai trang phải thay đổi cùng nhau, đưa vào nhóm CTA chung. Nếu hai nơi cần lời kêu gọi khác nhau, tách trường và sao chép giá trị hiện có lần đầu.

### 2B. Chính sách giao hàng

- Kiểm kê vùng vận chuyển, phương thức miễn phí, mã giảm giá và plugin Woo đang hoạt động. Nếu có một phương thức Woo diễn đạt đúng quy tắc toàn quốc, dùng phương thức đó làm nguồn. Nếu cấu hình Woo chưa phù hợp với COD xác nhận thủ công, dùng một thiết lập riêng trong mục WooCommerce. Chỉ cho sửa ở một nơi.
- Chuyển giá trị thực của `home_free_shipping_threshold` sang nguồn mới. Mốc hiện tại là **500.000 ₫, tính cả đơn bằng ngưỡng**. Đề xuất nhãn “Miễn phí giao hàng từ (₫)” để tránh hiểu sai. Dưới ngưỡng, hiển thị cửa hàng xác nhận phí và tổng chưa gồm phí. Không coi phí chưa biết là miễn phí.
- Giữ biến `{free_shipping}` trong nội dung. Trình quản trị hiển thị số tiền xem trước và chỉ dẫn tới nơi sửa. Soát Benefits, FAQ, ghi chú ưu đãi sản phẩm, giỏ, checkout, API cấu hình và dòng vận chuyển trong Woo.
- Gắn phiên bản chính sách với bản phát hành. Lưu được mức đã dùng cho từng yêu cầu mới tại thời điểm tiếp nhận. Nếu chính sách thay đổi khi khách đang mở checkout, hiển thị mức mới và yêu cầu xác nhận thay đổi trước khi tiếp nhận. Đơn đang chờ xử lý vẫn tra cứu được phiên bản cũ.
- Đồng bộ thử nguồn mới song song với nguồn cũ chỉ để so sánh. Khi chuyển chính thức, khóa chỉnh sửa trường cũ và trỏ tới nơi sửa mới. Nếu cấu hình đã chuyển mà dữ liệu mới lỗi, chặn phát hành bản sai, giữ nguyên bản đang chạy.

**Nghiệm thu.** Đối chiếu các đơn 499.999 ₫, 500.000 ₫ và 500.001 ₫. Thử mức khác trên môi trường riêng để phát hiện nơi còn ghi cứng. Kiểm tra đơn đang chờ qua thời điểm đổi ngưỡng. Cùng một lần xuất bản phải cập nhật toàn bộ vị trí liên quan.

**Quay lại.** Khôi phục bản giao diện và Worker tương thích với chính sách cũ. Giữ nguyên lịch sử phiên bản và biên nhận đã tạo. Đối chiếu giá trị mới nhất trước khi mở lại trường cũ.

## Phase 3 · Thư viện câu hỏi và chính sách

- Tạo loại nội dung Hỏi đáp trong WordPress với năm nhóm hiện có gồm Cà phê, Cách pha, Bảo quản, Đặt hàng và Hợp tác. Mỗi câu có tiêu đề, nội dung, nhóm, thứ tự mặc định, trạng thái và mã ổn định. Giữ trang công khai `/faq/` và các liên kết tới nhóm. Tránh sinh thêm trang chi tiết trùng nội dung cho từng câu.
- Chuyển 17 cặp trường của Page 40. Lập ánh xạ `q1`, `q3` đến `q33` sang bản ghi mới. Ví dụ `q25` lấy câu hỏi ở trường 25 và câu trả lời ở trường 26. Lưu mã gốc để có thể chạy lại mà không tạo thêm bản ghi trùng.
- Giữ danh sách và thứ tự thực của `wholesale_faq_selection` trên Page 296. Chuyển lựa chọn FAQ mặc định của trang sản phẩm vào cấu hình trang danh mục. Chỉ thêm tùy chỉnh riêng từng sản phẩm khi có tình huống thực tế.
- Cho phép tìm theo từ khóa, lọc nhóm, chọn và sắp xếp câu theo từng trang. Màn hình sửa một câu hiển thị các trang sử dụng. Khi chuyển sang nháp, cảnh báo những nơi bị ảnh hưởng và yêu cầu chọn câu thay thế nếu mục đó bắt buộc.
- Tách FAQ cuối trang khỏi ba mục dưới nút mua. Đặt hàng và Đổi trả có thể tham chiếu cùng nội dung trả lời với FAQ nhưng giữ nhãn ngắn riêng. Hợp tác bán sỉ giữ hai CTA động theo sản phẩm và khối lượng. Không chuyển liên kết động thành đoạn văn tĩnh.
- Với chính sách dài, quản lý nội dung đầy đủ ở Page chính sách khi có. FAQ chứa phần tóm tắt và liên kết. Chỉ đưa vào thư viện riêng khi đã có nhiều tài liệu cần quản lý.

**Nghiệm thu.** Đối chiếu đủ 17 câu và năm nhóm, đúng thứ tự đã chọn trên từng trang. Thêm, đổi thứ tự, sửa rồi ẩn một câu trên bản thử. Câu khác vẫn đúng, không hiện mã nội bộ, không hỏng liên kết liên hệ hoặc bán sỉ.

**Quay lại.** Dùng bảng ánh xạ để đối chiếu thay đổi sau chuyển đổi. Khôi phục bộ đọc các cặp trường cũ và danh sách lựa chọn đã lưu. Giữ bản ghi mới cho lần chuyển tiếp theo.

## Phase 4 · Tổ chức lại màn hình biên tập từng trang

**Cấu trúc mẫu.** Mỗi trang có phần hướng dẫn ngắn, liên kết xem trước và nhóm nội dung theo thứ tự khách đọc. Trong một nhóm, đặt chữ, ảnh, mô tả ảnh, CTA và đích đến cạnh nhau. Với dữ liệu dùng chung, hiển thị giá trị hiện tại và liên kết đến nơi sửa.

| Thứ tự | Trang | Công việc chính |
| --- | --- | --- |
| 1 | Về chúng tôi | Làm mẫu cho hero ảnh, tiêu đề nhiều dòng, ảnh editorial và CTA. Xác minh sửa chữ không đổi bố cục. |
| 2 | Liên hệ, FAQ | Đặt lời dẫn và nội dung riêng ở Page. Dẫn tới cài đặt liên hệ và thư viện câu hỏi tương ứng. |
| 3 | Hợp tác bán sỉ | Gom hero, catalogue, quyền lợi, tiêu chuẩn, quy trình, CTA và danh sách FAQ đã chọn. Giá và quy cách sản phẩm tham chiếu Woo. |
| 4 | Câu chuyện | Gom ảnh và chữ theo từng chặng. Mô tả tỷ lệ ảnh, điểm lấy nét và khu vực chữ phủ lên ảnh. |
| 5 | Sản phẩm | Tách nhóm nội dung danh mục, nhãn dùng chung cho chi tiết, CTA, ghi chú ưu đãi, FAQ và sản phẩm liên quan. |
| 6 | Trang chủ | Gom video, poster, slogan, CTA, hành trình, quy trình và danh sách sản phẩm nổi bật. Quyền lợi được dẫn sang nhóm chung. |

- Trước khi thay đổi schema, phân biệt nội dung thực với trường cũ không còn hiển thị. Đánh dấu ngừng dùng và ẩn khỏi màn hình chính sau khi đối chiếu mọi nơi đọc.
- Cho phép nhập alt cho ảnh nội dung, đánh dấu ảnh trang trí, cảnh báo ảnh sai tỷ lệ hoặc nặng. Phân biệt alt mặc định trong thư viện với mô tả riêng theo ngữ cảnh khi cần. Video có poster dự phòng.
- Giữ layout, kiểu chữ, màu sắc, vị trí sticky, reveal và điều kiện header trong component Next.js. Không mở thêm tùy chọn thiết kế chưa có nhu cầu.

**Nghiệm thu.** Chủ shop tự thay một ảnh, một heading và một CTA trên trang mẫu. So trước và sau trên desktop, mobile, kiểm tra tên trang, URL, nội dung, anchor, ảnh, metadata và liên kết. Chỉ nhân rộng bố cục quản trị sau khi trang mẫu đạt yêu cầu.

**Quay lại.** Hoàn nguyên từng nhóm ACF hoặc từng trang, giữ nguyên ID Page và attachment. Đối chiếu nội dung sửa mới trước khi phục hồi schema.

## Phase 5 · Danh mục, mô tả dài và dữ liệu bán hàng

1. **Chuẩn hóa màn hình sản phẩm.** Giữ WooCommerce làm nguồn tên, slug, mô tả ngắn, ảnh, gallery, giá và khả năng bán. Giữ Khối lượng làm thuộc tính biến thể hiện có. Xuất xứ, Sơ chế, Giống, Độ cao và Mức rang tiếp tục dùng thuộc tính Woo. Thêm hướng dẫn trong quản trị cho từng vị trí hiển thị.
2. **Kiểm soát dữ liệu thiếu.** Lập quy tắc trường nào bắt buộc, trường nào được ẩn. Cảnh báo biến thể trùng khối lượng, giá sai, ID bị thay, ảnh thiếu và sản phẩm hết toàn bộ biến thể. Bảo toàn ID, slug và cách giỏ nhận diện sản phẩm.
3. **Biên tập dài.** Ưu tiên trình soạn thảo sản phẩm Woo hiện có. Với bài viết và trang chính sách, giới hạn Gutenberg ở heading, đoạn văn, ảnh, danh sách, trích dẫn và liên kết phù hợp. Đối chiếu với bộ lọc HTML của frontend. Cảnh báo block chưa hỗ trợ trước khi phát hành. Thử trên một bài và một sản phẩm có ảnh xen chữ.
4. **Giá và tồn kho.** Phân biệt giá hiển thị trên bản tĩnh, thông tin khách đã thấy, giá Woo và giá được người bán xác nhận. Giữ bước kiểm tra phía máy chủ. Khi Woo thay đổi giá, biến thể hoặc tình trạng bán, đánh dấu website cần đồng bộ và ưu tiên cập nhật danh mục.
5. **Giữ luồng COD.** HTTP 202 hiện là tiếp nhận yêu cầu vào D1. Woo xử lý sau qua hàng đợi. Giữ mã yêu cầu, chống tạo đơn trùng, trạng thái chờ đối soát và xác nhận thủ công. Nếu muốn cam kết tồn kho hoặc giá ngay lúc bấm đặt hàng, cần thiết kế giao dịch riêng và cân nhắc việc phụ thuộc Woo đang trực tuyến.

**Nghiệm thu.** Kiểm tra sản phẩm đơn, nhiều khối lượng, hết một phần, hết toàn bộ, đổi giá khi giỏ đang mở và mua ngay một biến thể. Xác nhận giá và tình trạng trên thẻ, trang chi tiết, giỏ, checkout và Woo. Dùng dữ liệu mô phỏng hoặc môi trường thử cô lập, tắt gửi tin cho khách thật.

**Quay lại.** Khôi phục bộ chuyển đổi catalog và bản giao diện tương thích. Không ghi đè đơn mới, giá mới, dữ liệu kho hoặc thao tác của chủ shop bằng bản sao toàn cơ sở dữ liệu.

## Phase 6 · Xem trước và xuất bản từ WordPress

**Đề xuất ban đầu.** Giữ Next.js xuất tĩnh và Cloudflare. Workflow `Validate static build` hiện kiểm tra bản dựng từ snapshot. Tách bước xuất bản có quyền triển khai khỏi bước kiểm tra đó.

### 6A. Xem trước

1. Chủ shop chọn **Xem trước website**. Hệ thống ghi nhận đúng phiên bản của trang, các nội dung chung, FAQ và catalog liên quan. Với bản nháp, đọc qua kết nối có quyền phù hợp. Không công khai API nháp.
2. Tạo bản dựng riêng, có kiểm soát truy cập, thời hạn và chỉ dẫn rõ đang xem bản thử. Vô hiệu hóa tạo đơn thật, webhook bán hàng và thông báo khách. Không đưa bản thử vào sitemap. Không dùng riêng `noindex` để bảo vệ nội dung nháp.
3. Liệt kê URL bị ảnh hưởng và điểm khác so với bản đang chạy. Phân biệt xem trước dữ liệu đã lưu trên WordPress với bản nháp chỉ nằm trong màn hình biên tập.
4. Nếu hosting chưa hỗ trợ preview bản nháp an toàn, trước hết cung cấp bản xem trước riêng từ dữ liệu đã lưu và chưa phát hành ra storefront. Ghi đúng giới hạn trên nút xem trước. Tách phần preview bản nháp sang mốc tiếp theo.

### 6B. Phát hành

1. WordPress ghi nhận thay đổi khi lưu Page, cài đặt, FAQ, media, sản phẩm hoặc chính sách. Gộp sự kiện liên tiếp, bỏ qua autosave và cập nhật đơn hàng thông thường. Tách sự kiện đổi tồn kho thực sự khỏi hoạt động ghi log đơn.
2. Ban đầu chủ shop bấm **Xuất bản website** một lần cho cả đợt chỉnh sửa. Nút hiển thị danh sách mọi thay đổi sẽ xuất hiện, kể cả cài đặt dùng chung. Chỉ tự động hóa theo từng loại thay đổi sau khi biết giới hạn build và tần suất cập nhật.
3. Tác vụ nhận webhook đã xác minh, lấy dữ liệu mới từ nguồn, đối chiếu schema, kiểm tra nội dung bắt buộc, tài nguyên và liên kết. Nếu nguồn lỗi, không dùng snapshot cũ để báo đã cập nhật thành công. Dùng snapshot dự phòng cho phục hồi có chủ đích.
4. Tạo bản phát hành gắn với phiên bản nội dung, mã nguồn, catalog và chính sách. Nếu nội dung đã đổi kể từ lúc xem trước, hiển thị chênh lệch trước khi phát hành. Không để bản dựng hoàn thành muộn ghi đè bản mới hơn.
5. Phát hành giao diện và Worker tương thích. Xác nhận phiên bản website thực sự đang phục vụ rồi trả kết quả về WordPress. Giữ liên kết tới bản trước và lỗi có hướng xử lý. Trạng thái gồm **Có thay đổi**, **Đang dựng**, **Sẵn sàng xem trước**, **Đang phát hành**, **Đã cập nhật**, **Cần xử lý**.

**Nghiệm thu.** Một người có thể cập nhật từ WordPress mà không cần GitHub hay terminal. Thử mất kết nối CMS, ảnh lỗi, hai lần lưu sát nhau, webhook trùng và bản dựng thất bại. Bản cũ vẫn hoạt động, trạng thái phản ánh đúng phiên bản. Đo thời gian và chi phí thực tế trước khi bật tự động toàn phần.

**Quay lại.** Tắt kích hoạt tự động, dùng quy trình phát hành thủ công đã lưu. Khôi phục cặp storefront và Worker đã biết tương thích. Không đảo ngược dữ liệu D1 hoặc các đơn Woo.

## Phase 7 · Bàn giao và ngừng dùng dữ liệu cũ

- Chạy song song việc đọc và đối chiếu cho từng nhóm. Trong mỗi thời điểm chỉ công bố một nơi chỉnh sửa. Đối chiếu thống kê bản ghi và nội dung đã thay đổi kể từ lần chuyển thử trước khi đổi nguồn.
- Chủ shop tự thực hiện năm việc trên bản thử gồm thay hero, đổi liên hệ, sửa FAQ, cập nhật sản phẩm và đổi ngưỡng giao hàng. Ghi lại mọi bước phải hỏi developer và sửa hướng dẫn hoặc giao diện trước khi bàn giao.
- Bàn giao hướng dẫn một trang “Muốn sửa gì thì vào đâu”, bảng nguồn dữ liệu, danh sách phụ thuộc, quy trình khi phát hành lỗi, vị trí bản sao và thông tin phiên bản. Cập nhật hướng dẫn WordPress, COD và phục hồi theo thay đổi thực tế.
- Đề xuất giữ trường cũ ở chế độ chỉ đọc qua ít nhất hai lần phát hành thành công, bao gồm một lần sửa dữ liệu đã chuyển. Chỉ quyết định xóa sau khi kiểm kê nơi đọc, có bản lưu và phương án phục hồi. Việc xóa vĩnh viễn nằm ngoài phạm vi kế hoạch này.

**Tiêu chí kết thúc.** Cả năm tác vụ do chủ shop hoàn thành. Không còn trường đang dùng mà không xác định được nơi sửa. Một lần phát hành lỗi và một lần phục hồi được diễn tập trên môi trường riêng. So sánh thời gian cập nhật thực tế với mốc phase 0.

## 4. Các mốc ra quyết định

| Mốc | Mặc định đề xuất | Khi nào cần đổi hướng |
| --- | --- | --- |
| Sau kiểm kê | ACF hiện có, REST API và plugin cài đặt riêng | Chỉ mua ACF PRO nếu các thao tác lặp lại, quan hệ hoặc giao diện biên tập thực sự tiết kiệm công đủ để bù phí. |
| Trước chuyển phí | Ưu tiên Woo nếu mô tả đủ chính sách | Khi nhiều vùng, coupon hoặc phương thức có mức khác nhau, bỏ giả định một ngưỡng toàn quốc. Không quảng bá một số tiền cố định sai vùng. |
| Sau màn hình mẫu | Trang có bố cục cố định, từng nhóm ACF đi theo section | Chỉ đầu tư block tùy chỉnh nếu chủ shop cần tự tạo, thêm hoặc đổi thứ tự section thường xuyên. |
| Sau bản dựng thử | Static export, preview riêng và phát hành theo đợt | Nếu cập nhật giá hoặc kho chậm vượt mức chấp nhận, ưu tiên đọc dữ liệu giao dịch động tại Worker. Chỉ cân nhắc đổi nền tảng render nếu vấn đề nằm ở xuất bản nội dung. |

## 5. Căn cứ và tài liệu kỹ thuật

- [Nguồn nội dung và thiết lập WordPress hiện tại](wordpress-pages.md), [danh mục WooCommerce](wordpress-catalog.md), [tiếp nhận COD](cod-checkout.md) và [phục hồi bản phát hành](release-recovery.md).
- [Manifest trường](../wordpress/page-fields.json), [plugin cài đặt](../wordpress/lavuon-site-settings/lavuon-site-settings.php), [đồng bộ snapshot](../scripts/prepare-cms.mjs) và [workflow kiểm tra](../.github/workflows/static-build.yml).
- [ACF REST API](https://www.advancedcustomfields.com/resources/wp-rest-api-integration/) và [WordPress REST API cho loại nội dung tùy chỉnh](https://developer.wordpress.org/rest-api/extending-the-rest-api/adding-rest-api-support-for-custom-content-types/) dùng để xác định dữ liệu công khai cho trang và FAQ.
- [WooCommerce Free Shipping](https://woocommerce.com/document/free-shipping/) mô tả mức tối thiểu, vùng vận chuyển và cách áp dụng coupon cần đối chiếu trước phase 2.
- [WordPress Block Locking](https://developer.wordpress.org/block-editor/how-to-guides/curating-the-editor-experience/block-locking/) và [Next.js Static Export](https://nextjs.org/docs/app/guides/static-exports) là căn cứ cho lựa chọn trình soạn thảo và cơ chế preview.
