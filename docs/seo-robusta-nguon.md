# Cà phê Robusta trên Google — đối chiếu Early Morning

Ngày 27/12/2026. Phạm vi gồm trang sản phẩm công khai và tài liệu Google. Chưa có số liệu Search Console hay Merchant Center của hai bên.

**Nên ưu tiên một trang Robusta mua được ngay và đồng bộ dữ liệu bán hàng với Google.** [Google Search Central](https://developers.google.com/search/docs/appearance/structured-data/product) khuyến nghị kết hợp dữ liệu có cấu trúc trên trang với nguồn sản phẩm trong Merchant Center để Google đối chiếu thông tin và mở rộng khả năng hiển thị.

## Đọc đúng kết quả tìm kiếm

[Merchant Center](https://support.google.com/merchants/answer/15191080?hl=en) có thể tự gắn `srsltid` vào liên kết sản phẩm để đo lường lượt nhấp. Tham số này không cho biết thứ hạng, vị trí hiển thị hay việc trả tiền quảng cáo. Không cần tự thêm nó vào URL. [Google cho biết](https://support.google.com/webmasters/answer/7576553?hl=en) kết quả còn thay đổi theo thời điểm, địa điểm, thiết bị và lịch sử tìm kiếm.

## Điều đáng học từ Early Morning

- [Trang Robusta 500 g](https://earlymorning.vn/ca-phe-robusta-nguyen-hat-xay-bot-500g) ghi loại hạt và khối lượng ngay đầu tiêu đề. H1 bổ sung dạng hạt hoặc bột. Cạnh nút mua có SKU `R500HAT`, giá 199.000 ₫, trạng thái còn hàng và bốn lựa chọn gồm nguyên hạt, xay phin, pour-over và cold brew. Mô tả giải đáp thêm về thành phần, cách pha, bao bì, bảo quản và hạn dùng. Là Vườn nên trả lời các câu hỏi này bằng thông tin đã xác nhận của từng sản phẩm.
- Trong [HTML gốc](https://earlymorning.vn/ca-phe-robusta-nguyen-hat-xay-bot-500g), canonical trỏ về URL sạch. `Product`, `Offer` và `BreadcrumbList` dùng Microdata, còn `Organization` và `WebSite` dùng JSON-LD. Giá chính là `199000 VND`, có thêm giá phụ bằng 0 trong `priceSpecification`. Nên bỏ giá phụ vô nghĩa khi triển khai. [Google ưu tiên giá tại Offer](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing) nếu cả hai trường cùng khai giá hiện hành.

## Cách thử với Là Vườn

1. **Chọn sản phẩm thật.** Tên trang nêu rõ loại cà phê, quy cách đang bán và thương hiệu. Hiển thị ảnh đúng gói, giá, tồn kho và lựa chọn mua. Dùng cùng dữ liệu WooCommerce để xuất `Product` và `Offer` trong HTML ban đầu. Kiểm tra bằng [Rich Results Test](https://search.google.com/test/rich-results) theo [hướng dẫn trang bán hàng](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing).
2. **Kiểm tra Merchant Center.** Google hỗ trợ [danh sách miễn phí tại Việt Nam](https://support.google.com/merchants/answer/13692890?hl=en). Kiểm tra trạng thái Free listings, mục Products → Needs attention, phí giao hàng và chính sách đổi trả. [Dữ liệu gửi cho Google](https://support.google.com/merchants/answer/13889434?hl=en) cần có ID ổn định, tên, mô tả, URL mua, ảnh, giá, tồn kho, thương hiệu và mã định danh theo trường hợp. Chỉ dùng GTIN do nhà sản xuất cấp. Đủ điều kiện chưa bảo đảm được hiển thị.
3. **Thử từng biến thể thực bán.** Với nhiều SKU trên cùng một trang, dùng [ProductGroup](https://developers.google.com/search/docs/appearance/structured-data/product-variants) có một canonical chung và URL riêng chọn sẵn từng SKU. Mở trực tiếp mỗi URL phải thấy đúng ảnh, giá, tồn kho và thêm được đúng SKU vào giỏ. Trong nguồn Merchant Center, mỗi biến thể có ID riêng và chung [item_group_id](https://support.google.com/merchants/answer/6324507?hl=en). Có thể mô tả cỡ xay bằng [variant_option](https://support.google.com/merchants/answer/17085214?hl=en) cùng tên và mã nhóm. Cỡ xay chưa có trong danh sách thuộc tính `variesBy` mà Google Search hỗ trợ.
4. **Đo riêng hai kênh.** Trong [Search Console](https://support.google.com/webmasters/answer/7576553?hl=en), lọc Việt Nam, truy vấn “cà phê robusta” và trang đích để so lượt hiển thị, lượt nhấp, CTR và vị trí trung bình giữa hai kỳ tương đương. Trong [Merchant Center](https://support.google.com/merchants/answer/14166401?hl=en), theo dõi lượt nhấp miễn phí theo sản phẩm và đơn hàng nếu đã thiết lập đo chuyển đổi.
