# Kế hoạch biên tập từng trang Là Vườn Coffee

**Phạm vi.** Lập kế hoạch từ [bản rà soát 12 URL và năm thương hiệu](coffee-content-benchmarks.md), [hướng dẫn WordPress](wordpress-pages.md) và [dữ liệu sản phẩm](../src/data/products.ts). Các mẫu câu bên dưới ghi lại phương án trước khi triển khai.

**Bản biên tập đầu tiên, 22/12/2026.** Đã cập nhật lời dẫn, gợi ý chọn hạt, mô tả bốn gói mẫu, nội dung cho quán và các câu hỏi dùng chung. Bản dựng dùng nguồn dữ liệu ghi trong [hướng dẫn WordPress](wordpress-pages.md). Giữ ngưỡng 500.000 ₫, q25 và luồng COD hiện có. Bài viết vẫn đóng. Chờ chủ shop xác nhận phiếu mục 5 để bổ sung công thức, quy cách giao hạt hoặc xay, tư liệu về người làm, điều kiện lấy sỉ và lịch giao.

**Mục tiêu.** Người mua lần đầu phân biệt được hai gói có cùng giá, biết dạng cà phê mình nhận và chọn cỡ phù hợp. Chủ quán biết mình có đủ điều kiện lấy sỉ, cần cung cấp gì để hỏi giá và có thể thử hạt thế nào. Người muốn tìm hiểu thương hiệu biết Vườn trực tiếp làm gì.

**Giả định để sắp xếp bản đầu.** Khách pha tại nhà đi theo lối chính. Chủ quán có đường riêng từ menu, Trang chủ và từng gói. Nếu ưu tiên sỉ, chuyển lời mời dành cho quán lên ngay sau mở đầu và để danh mục sỉ là bước tiếp theo. Nếu cân bằng, dùng hai lối “Chọn cho nhà” và “Chọn cho quán” ngay sau quyền lợi. Chưa có quyết định đổi bố cục.

**Cách đọc.** Mỗi phần ghi nơi sửa và vị trí dự kiến. Có ba nhóm việc, gồm chỉnh chữ trong nguồn hiện có, bổ sung dữ kiện do người bán xác nhận, và thay đổi cần giao diện hoặc hệ thống đơn hàng hỗ trợ. Phần cuối tài liệu phân biệt ba nhóm này để có thể làm từng đợt.

## 1. Chia việc cho từng trang

| Nơi khách đến | Câu hỏi trang phải trả lời | Hành động chính | Nội dung chuyển sang nơi khác |
| --- | --- | --- | --- |
| Trang chủ | Vườn bán loại cà phê nào hợp với mình? | Xem một dòng hạt hoặc chọn lối dành cho quán | Quy trình dài về Câu chuyện, tiểu sử về Về chúng tôi |
| Danh mục | Các gói khác nhau ở đâu? | Mở đúng gói để xem giá và quy cách | Công thức đầy đủ về chi tiết |
| Chi tiết | Mình nhận gì, nên mua cỡ nào, pha thế nào? | Chọn gói và mua | Điều kiện hợp tác đầy đủ về Bán sỉ |
| Giỏ và thanh toán | Mình đã chọn gì, phải trả bao nhiêu và bước kế tiếp là gì? | Gửi yêu cầu COD | Tư vấn hạt về chi tiết hoặc Liên hệ |
| Bán sỉ | Vườn có đáp ứng nhu cầu quán mình không? | Hỏi giá hoặc hỏi mẫu với đủ thông tin | Kiến thức chung về giống, pha phin và máy về FAQ |
| Về chúng tôi | Ai làm ra sản phẩm và vì sao mình nên tin họ? | Xem cách Vườn làm hoặc chọn hạt | Các chương chế biến về Câu chuyện |
| Câu chuyện | Quyết định nào ở vườn, nơi sơ chế và chỗ rang ảnh hưởng tới ly của mình? | Xem gói minh họa cho từng ví dụ | Tiểu sử về Về chúng tôi |
| FAQ | Mình đang vướng điều gì? | Tự giải quyết hoặc đi đúng nơi cần hỗ trợ | Thông số từng lô về sản phẩm |
| Liên hệ | Cần gặp ai và gửi gì? | Gọi, nhắn hoặc soạn yêu cầu phù hợp | Chính sách dài về FAQ |

### Quy ước biên tập

- Nội dung thương hiệu xưng “Vườn”, gọi người đọc là “bạn”. Đoạn cho quán ưu tiên “quán mình”, tên món, lượng dùng và lịch nhận. Khi hiển thị đơn, dùng từ trực tiếp như “Đã nhận yêu cầu”, “Chờ xác nhận”, “Thanh toán khi nhận hàng”.
- Dòng đầu tiên của mỗi gói nêu được một nét vị và cách uống. Dùng từ quen thuộc trước, thuật ngữ như “Natural”, “Washed”, “Honey” đi kèm mô tả tiếng Việt khi xuất hiện lần đầu. Tránh biến cảm nhận hương vị thành khẳng định có thêm nguyên liệu.
- Mỗi đoạn chỉ cần một ý có thể kiểm tra. Giữ một câu giàu cảm xúc ở đầu trang thương hiệu, dành phần sau cho con người, công việc hoặc trải nghiệm cụ thể. Các giới hạn độ dài bên dưới là gợi ý khi viết bản đầu.
- Không suy từ tên “Là Vườn” ra quyền sở hữu vườn, quan hệ trực tiếp với nông hộ, nơi rang hoặc chứng nhận. Chỉ dùng ảnh, tên người, tên quán và nhận xét có quyền công bố. Alt mô tả điều nhìn thấy, ảnh trang trí để alt rỗng.
- Dữ liệu giá, tồn, khối lượng và ngưỡng phí chỉ nhập một lần ở nguồn tương ứng. Không chép chúng thành con số cố định trong lời quảng cáo. Giữ nguyên câu phí giao hàng đã được dặn để yên.

## 2. Trình tự làm và điều kiện hoàn thành

| Đợt | Công việc | Bàn giao và dấu hiệu hoàn thành |
| --- | --- | --- |
| 0 · Xác nhận sự thật | Chốt ưu tiên bán lẻ và sỉ, các dòng bán thật, hình thức nhận hàng, vai trò của Vườn, điều kiện hỗ trợ quán. Đánh dấu từng mục là đã xác nhận, minh họa, hoặc chờ. | Một phiếu mỗi dòng hạt, một bảng chính sách chung, một phiếu bán sỉ và ghi chép về người làm. Không dùng dữ liệu minh họa làm lời hứa. |
| 1 · Gỡ mâu thuẫn | Rà quyền lợi xuất xứ dùng chung, FAQ đặt hàng, tên mục trong FAQ, dạng giao, điều kiện xin mẫu và lời xác nhận COD. | Cùng một gói không mang hai nguồn gốc. Đọc FAQ xong khách đi đúng luồng. Nhãn nào còn thiếu xác nhận được ghi trong bản thảo nội bộ. |
| 2 · Viết một gói mẫu | Chọn dòng bán thật có đủ thông tin. Viết thẻ, phần mua, mô tả, công thức và câu hỏi sau mua. Đối chiếu cách hiển thị ở trang chủ, danh mục, bán sỉ và sản phẩm liên quan. | Người chưa biết cà phê nói được vị, dụng cụ, thứ nhận được, cỡ và giá. Sau khi đạt, nhân sang các gói còn lại và trường hợp hết hàng. |
| 3 · Hoàn thiện đường mua và hỏi sỉ | Biên tập danh mục, giỏ, thanh toán. Viết điều kiện sỉ, trang liên hệ, mẫu tin, câu hỏi và câu trả lời tương ứng. Có thể làm phần sỉ song song với đợt 2 khi đã đủ chính sách. | Người mua phân biệt được tổng đã gồm phí hay chưa. Chủ quán biết có thể xin mẫu thế nào và thông tin nào sẽ được gửi. |
| 4 · Viết câu chuyện và Trang chủ | Viết Về chúng tôi từ tư liệu thật, Câu chuyện từ một lô hạt cụ thể, rồi rút phần đáng đọc nhất cho Trang chủ và ba thẻ Khám phá. | Ba trang có ba nhiệm vụ khác nhau. Mỗi lời mời dẫn đúng tới phần đã hứa. |
| 5 · Duyệt toàn bộ | Soát chữ, giá, ảnh, alt, tên trang, mô tả tìm kiếm, điểm đến CTA, trạng thái còn/hết hàng và liên kết nội bộ trên bản xem trước riêng. | Danh sách nội dung được duyệt, phần còn chờ và các thay đổi giao diện cần triển khai sau. Chỉ lên lịch xuất bản sau khi có quyết định riêng. |

## 3. Bản thảo cấu trúc theo trang

### 3.1. Trang chủ · `/` · Page 24

| Thứ tự đề xuất | Nội dung và độ dài | Xử lý phần cũ |
| --- | --- | --- |
| 1. Mở đầu | Giữ “Chậm một chút, đậm một ngày.” và “Khám phá cà phê”. Nếu ảnh và tiêu đề chưa chỉ rõ mặt hàng, dùng một câu ngắn nêu cà phê rang và cách uống chính đã xác nhận. | Giữ hero có media. Tránh thêm nhiều lời mời cạnh tranh ở màn đầu. |
| 2. Quyền lợi | Ba thông tin ngắn áp dụng được cho mọi gói. Ưu tiên “Chọn hạt theo cách pha”, ngưỡng miễn phí từ trường chung và COD. Phần mở rộng cần giải thích cụ thể cách dùng thông tin này. | Bỏ tên một tỉnh khỏi quyền lợi chung khi sản phẩm có nhiều xuất xứ. Xuất xứ từng gói do WooCommerce cấp. |
| 3. Chọn theo ly thường uống | Tận dụng khối “Một tách quen…” làm đoạn dẫn khoảng 30–45 từ. Mở bằng “Bạn thường pha gì vào buổi sáng?”. Dưới mỗi lựa chọn có một gợi ý hạt. | Rút hai đoạn cảm xúc dài. Nếu chưa sửa giao diện, viết gợi ý bằng chữ ở khối cũ, dùng đường vào danh mục đang có. |
| 4. Những gói nên thử | Cho khách xem tối đa bốn thẻ có vị, cách pha, giá gắn với cỡ và tình trạng. Dùng chung thẻ với danh mục. | Đưa danh sách lên sớm hơn. Cảnh túi có thể dẫn vào dãy thẻ nếu không làm đường đến sản phẩm dài thêm. |
| 5. Người và nơi làm | Một chi tiết đã kiểm chứng, một ảnh có chú thích, khoảng 50–80 từ. Dẫn tới “Gặp người làm cà phê” khi trang đích có tư liệu. | Gộp lời giới thiệu và trích dẫn nếu cùng một ý. Chỉ ghi lời dẫn của người thật khi được phép. |
| 6. Hành trình | Giữ bốn ảnh nếu mỗi ảnh giải thích được một bước. Mỗi ảnh một chú thích ngắn về việc đã làm và tác dụng. | Gộp vai trò của gallery và phần quy trình. Giữ một nút đến Câu chuyện. Nếu giữ hai nút, nút thứ hai phải tới một chương riêng có thật. |
| 7. Dành cho quán | Một câu về chọn hạt theo món và dụng cụ. Nút “Tìm hạt cho quán” tới `/cung-cap/`. | Dùng lại nội dung giới thiệu bán sỉ trong Khám phá. Không chép cả bốn bước hợp tác lên Trang chủ. |

**Nguồn.** `hero_slogan`, `home_journey_*`, `process_*`, `bag_*` thuộc Page 24. Nút mở danh mục `about_cta_2`, đoạn dẫn `about_h2_7/8`, `about_p_5/6` và ảnh giới thiệu đang nằm ở Page 28. Khi viết bản đầu, sửa tại nguồn hiện hữu. Đổi thứ tự khối, đổi đích nút hoặc thêm liên kết theo gu cần giao diện hỗ trợ. Đối chiếu [Trang chủ](../src/app/page.tsx) và [khối mở đầu](../src/app/HomeOpeningSections.tsx).

### 3.2. Danh mục · `/san-pham/` · Page 34

1. **Đầu trang.** Giữ tiêu đề ngắn. Thay câu dẫn chung bằng một chỉ dẫn dùng được ngay, ví dụ “Thích ly đậm uống cùng sữa hay một tách nhẹ có hương trái cây? So sánh vị và cách pha ngay dưới mỗi gói.”
2. **Dãy sản phẩm.** Tên dòng → vị chính và dụng cụ → khối lượng → giá gắn với cỡ. Gói nhiều giá dùng “Từ [giá] / [cỡ tương ứng]”. Gói một cỡ dùng giá thật kèm cỡ. Nếu một biến thể hết, giá đầu tiên phải ứng với cỡ còn bán. Hết toàn bộ vẫn hiện sản phẩm và trạng thái, tránh hiện giá 0 ₫.
3. **Phần tư vấn cuối trang.** Thay ba lời giới thiệu chung bằng ba hoàn cảnh. Chẳng hạn “Pha phin đen”, “Thêm sữa và đá”, “Thích vị thanh khi pha tay”. Mỗi dòng dẫn đến gói có thật. Nếu hai cách pha dùng chung hạt, giải thích khác biệt khi thêm sữa hoặc thay cách chiết xuất.
4. **Lối ra.** Với bố cục hiện tại, giữ nút về dãy thẻ khi đoạn tư vấn đã đưa ra lựa chọn rõ. Khi từng dòng có đường dẫn thẳng, bỏ nút vòng lại đầu trang hoặc dùng “Nhờ Vườn chọn giúp” dẫn tới Liên hệ.

**Nguồn.** `products_h1_1`, `products_p_1`, `products_h2_2/3`, `products_li_1…3`, `products_reveallink_1`. Tên, mô tả ngắn, giá và cỡ đến từ WooCommerce. [Thẻ sản phẩm](../src/components/commerce/ProductCard.tsx) hiện chưa in vị hoặc dụng cụ. Muốn hiển thị cần thay đổi cách đọc dữ liệu sau khi chốt nội dung. Giữ slug và mã biến thể khi chỉ sửa lời giới thiệu.

### 3.3. Chi tiết từng gói · `/san-pham/[slug]/`

| Vị trí | Nội dung cần soạn | Không lặp lại |
| --- | --- | --- |
| Cạnh tên và giá | Một câu 15–25 từ về vị, độ đậm và cách uống phù hợp. Nêu rõ giao hạt, bột hay nhận xay theo yêu cầu sau khi xác nhận. | Không mở bằng lịch sử vùng trồng. |
| Chọn gói và mua | Giá, cỡ, số lượng, quyền lợi. Có thể thêm một dòng ước tính số lần pha với định lượng rõ ràng. | Không tự viết giá hoặc tình trạng kho vào mô tả. |
| Ba mục dưới nút mua | Giữ Đặt hàng & giao nhận, Đổi trả và hỗ trợ, Hợp tác bán sỉ. Hai lựa chọn sỉ tiếp tục phân biệt yêu cầu báo giá và mẫu thử. | Không chép ba mục này xuống cuối trang. |
| Thông tin hạt | Giữ xuất xứ, sơ chế, giống, độ cao, mức rang và khối lượng đã xác minh của gói. | Tránh gắn một tỉnh cho tất cả hạt. |
| Mô tả sau bảng | Khoảng 90–150 từ, chia 2–3 đoạn. Mở bằng vị khi uống theo cách phổ biến, tiếp đến một quyết định chọn hoặc rang hạt, kết bằng cách thử khác. Mỗi ảnh xen giữa phải minh họa đúng ý liền kề. | Bỏ đoạn đọc lại sáu dòng thông số. |
| Cách pha và độ tươi | Một công thức do người pha xác nhận, gồm dụng cụ, lượng cà phê, nước, độ xay, thời gian và một mẹo điều chỉnh. Ghi cách tìm ngày rang trên túi nếu đúng thực tế. | Không lấy thông số của hãng tham chiếu làm công thức Là Vườn. |
| Cuối trang | Giữ Khám phá, FAQ dùng sau mua, Sản phẩm khác. Gói thay thế cần nêu điểm khác. Khi gói hết hàng, ưu tiên gợi ý thay thế gần thông báo hết hàng nếu bố cục cho phép. | Không gắn nhãn “Tương tự” khi chưa có quy tắc so sánh. |

**Phiếu biên tập theo dữ liệu đang dựng.** Bốn ví dụ sau dùng để thử khả năng phân biệt. Chưa xác nhận tên thương mại, vùng trồng, gu vị hay quy cách chính thức.

| Mã mẫu | Dòng trên thẻ | Trọng tâm mô tả riêng | Dữ liệu phải hỏi lại |
| --- | --- | --- | --- |
| 17 · Robusta | Lâm Đồng · Chocolate và hạt rang · Phin đen, espresso | Hậu vị khi uống đen, khác gì dòng pha sữa | Vùng cụ thể, gu rang, công thức phin |
| 19 · Arabica | Cầu Đất · Hương hoa, trái cây · Pha tay, espresso | Vị thay đổi khi ly nguội, lựa chọn cho người thích thanh | Giống, cảm nhận vị chua, công thức pha tay |
| 21 · Large Pack | Di Linh · Vị caramel · Phin | Giải thích sơ chế Honey và gợi ý khi hết hàng. Kiểm tra vì sao tên gói lớn lại có cỡ 200 g. | Quy cách còn bán, tên dòng, có gói thay thế nào |
| 23 · Grand Pack | Đắk Nông · Vị cacao · Phin sữa đá | Vị khi pha cùng sữa, cách chia nhỏ để dùng dần. Bỏ “tiết kiệm” khi thiếu mốc so sánh. | Xác nhận xuất xứ và lý do chọn so với mã 17 cùng cỡ, cùng giá mẫu |

**Nguồn.** WooCommerce quản lý tên, mô tả ngắn, mô tả dài, thuộc tính, ảnh và biến thể. Page 34 quản lý nhãn chung và chọn FAQ cuối trang. Nếu chỉ cần mô tả dạng giao, có thể dùng mô tả ngắn. Nếu khách được chọn hạt hoặc độ xay cho từng gói, cần thiết kế cách ghi nhận qua giỏ, đơn COD và WooCommerce. [Catalog hiện chỉ phân biệt biến thể theo khối lượng](wordpress-catalog.md). Chưa hứa một lựa chọn mà đơn hàng chưa lưu được.

### 3.4. Giỏ hàng, `/thanh-toan/` và xác nhận

| Thời điểm | Thông tin ưu tiên |
| --- | --- |
| Giỏ | Tên, gói, số lượng, giá, trạng thái và phần còn thiếu để đạt ngưỡng khi phù hợp. Nút “Tiến hành thanh toán” phải khớp cách hướng dẫn trong FAQ. |
| Trước khi đặt | Giữ “Tạm tính”, “Phí giao hàng”, “Tổng tiền”. Khi phí chưa xác định, chú thích “Chưa gồm phí giao hàng”. Khi đủ ngưỡng, thể hiện miễn phí. Không thêm đoạn giới thiệu thương hiệu. |
| Vừa gửi | Dùng “Đã nhận yêu cầu đặt hàng” và mã yêu cầu. Giải thích cửa hàng sẽ xác nhận tồn kho, giá và phí. Chỉ nêu giờ gọi khi có lịch thật. |
| Chưa rõ kết quả | Hướng dẫn kiểm tra hoặc gửi lại cùng mã. Tránh lời mời tạo đơn mới. Hướng dẫn liên hệ cần nêu mã nào phải cung cấp. |

**Nguồn.** [Giỏ](../src/components/commerce/CartDrawer.tsx), [biểu mẫu đặt hàng](../src/components/commerce/OrderForm.tsx) và [quy ước COD](cod-checkout.md). Các trạng thái giao dịch do ứng dụng quản lý. Giữ ngưỡng hiện hành 500.000 ₫, tính cả đơn bằng ngưỡng, từ WooCommerce → Phí giao hàng. Không đề xuất thay đổi phép tính hay quy trình xác nhận.

### 3.5. Hợp tác bán sỉ · `/cung-cap/` · Page 296

**Mục tiêu.** Sau khi đọc, người mua cho quán biết Vườn có đáp ứng thực đơn, lượng dùng và lịch nhận của mình không. Giữ ngôn ngữ cụ thể như cà phê sữa, phin, máy, kg mỗi tháng, ngày giao. Chỉ bổ sung nhánh cho đại lý, nhà hàng, văn phòng hoặc nhãn riêng nếu Vườn thực sự nhận.

| Khối | Nội dung đề xuất | Điều kiện và nguồn |
| --- | --- | --- |
| Mở đầu | Một câu xác định khách hàng và loại hạt. Hai nút “Xem danh mục cà phê sỉ” và “Hỏi báo giá”. | `wholesale_eyebrow`, `wholesale_title_1/2`, `wholesale_catalogue_cta`, `wholesale_quote_cta`. Giữ đường dẫn hiện tại. Không hứa có bảng giá nếu chỉ báo riêng. |
| Điều kiện bắt đầu | Nêu mức nhập lần đầu, cách ghép các gói, điều kiện thử và khu vực giao. Nếu đã biết mức tối thiểu, đưa ngay gần nút hỏi giá. | Viết trong câu dẫn hoặc FAQ trước. Khi cần đưa lên đầu, thay đổi bố cục sau. Xác nhận sỉ có quy cách khác bán lẻ hay không. |
| Danh mục | Giữ so sánh theo vị, thiết bị, quy cách và nút theo từng dòng. Thêm tình huống sử dụng như “cho món chủ lực pha sữa” khi đã thử. | [Danh mục sỉ](../src/app/cung-cap/WholesaleCatalogue.tsx) lấy gói còn bán từ WooCommerce. Không dùng khối lượng bán lẻ để suy ra mức tối thiểu đặt sỉ. |
| Vì sao hợp tác | Bốn ý, mỗi ý một lợi ích cụ thể cùng bằng chứng. Có thể là chọn theo món, tư vấn thiết bị, cách nhận mẫu, lịch cung ứng. Chỉ giữ dịch vụ có thật. | `wholesale_benefit_1…4_*`. Mục 3 và mô tả mục 4 còn đi vào accordion chi tiết sản phẩm. Nếu điều kiện mẫu chưa chốt, dùng “Trao đổi về mẫu thử” khi Vườn thực sự nhận yêu cầu. |
| Quy trình | 1. Cho biết món, dụng cụ, lượng dùng. 2. Chọn gói và nhận thông tin giá. 3. Thử mẫu nếu áp dụng. 4. Chốt lịch giao và cách đặt lại. | `wholesale_step_1…4_*`. Điều chỉnh vị trí báo giá và thử mẫu theo thực tế. Mỗi bước ghi kết quả khách nhận được. |
| Khối sáu thông số | Chuyển thành “Điều kiện lấy sỉ” hoặc gộp với khối điều kiện đầu trang. Chỉ giữ một bản. Dùng bảng hạt để khách tra thông số kỹ thuật. | `wholesale_standards_title/intro` điều khiển tiêu đề và lời dẫn. Sáu nhãn trong [trang sỉ](../src/app/cung-cap/page.tsx) đang cố định. Chỉ sửa tiêu đề trong ACF sẽ làm phần dưới sai ngữ cảnh. |
| Hỏi đáp | Quán mới mở chưa biết sản lượng thì sao? Được lấy nhiều dòng trong một đơn không? Mẫu thử gồm những gì và ai chịu phí? Đặt lại trước bao lâu? Khi đổi lô có báo trước không? | Chọn 3–5 câu đã có đáp án rõ. Giữ q31 nếu còn hữu ích. Bỏ q3, q9, q11 khỏi lựa chọn trang sỉ, giữ chúng trong thư viện. Ưu tiên câu giải quyết ngoại lệ thay vì lặp điều kiện đầu trang. |
| Liên hệ | Nêu người tiếp nhận, thông tin cần gửi, kết quả báo giá dự kiến và giờ phản hồi nếu có. Phân biệt “Soạn yêu cầu báo giá” với “Mở Zalo”. | `wholesale_contact_*`. Liên kết trực tiếp tới Zalo và biểu mẫu soạn tin đang có hai hành vi khác nhau. |

**Tin nhắn gợi ý cho quán.** Đây là mẫu cho người dùng bổ sung, không phải thông tin tự gửi.

> Chào Vườn, mình muốn [hỏi giá / hỏi mẫu] cho [dòng hạt]. Quán ở [khu vực], bán chủ yếu [món], pha bằng [dụng cụ]. Quán dùng khoảng […] kg/tháng hoặc bán […] ly/ngày. Mình muốn biết quy cách, chi phí và lịch nhận gần nhất.

Giữ sẵn dòng hạt, cỡ khi có, tên, số điện thoại và đúng mục đích từ trang trước. Cho phép “đang chuẩn bị mở quán” khi chưa biết sản lượng. Không bắt khách trả lời cả kg và số ly. [Mẫu hiện tại](../src/components/ui/ContactForm.tsx) chỉ có tên, số điện thoại và nội dung soạn sẵn chỉ đọc. Trước khi bổ sung trường, dùng lời nhắc để khách tự thêm thông tin trong Zalo. Đừng đặt chỗ trống không thể điền vào tin tự tạo.

### 3.6. Về chúng tôi · `/ve-chung-toi/` · Page 28

Giữ ba khối hiện có và đổi nhiệm vụ của từng khối. Dự kiến 180–280 từ cho cả trang, ưu tiên chi tiết cụ thể và ảnh có nguồn.

| Phần | Câu hỏi phỏng vấn để viết | Vị trí |
| --- | --- | --- |
| Mở đầu | Là Vườn là ai, đang làm gì và ở đâu? Một câu đủ nhận diện. | `about_h1_1/2` |
| Con người và cái tên | Ai bắt đầu, vì sao tên Là Vườn, một chuyện nhỏ nào giải thích quyết định đó? Nếu không muốn nêu tên cá nhân, giới thiệu vai trò của đội ngũ. | Khối đầu `about_h2_5/6`, `about_p_4`. Ưu tiên ảnh người thật được phép dùng. |
| Phần việc của Vườn | Hạt từ đâu, ai trồng, ai sơ chế, ai rang, ai đóng gói? Nêu rõ một công đoạn Vườn chịu trách nhiệm và cách kiểm tra. | Khối giữa `about_h2_3/4`, `about_p_3`. Ảnh đúng nơi và công đoạn. |
| Lý do khách quay lại | Một lựa chọn đã thay đổi ly cà phê ra sao? Ai thường uống dòng này? Kết bằng lời mời đi tiếp. | Khối cuối `about_h2_1/2`, `about_p_1`. `about_cta_1` có thể đổi thành “Theo hành trình của hạt” vì nút dẫn tới Câu chuyện. |

Nếu chưa có tư liệu, giữ bản ngắn giới thiệu vai trò có thể chứng minh, tạm hoãn trích dẫn, giải thưởng, mốc năm và tên nông hộ. Đối chiếu cả mô tả thẻ `site_explore_about_description` để không hứa gặp người trồng và rang khi trang chưa giới thiệu họ.

### 3.7. Câu chuyện của hạt · `/cau-chuyen/` · Page 31

Chọn một lô hoặc vùng có hồ sơ đủ rõ làm mạch kể. Nếu chỉ có kiến thức phổ thông, đặt lời mở là hành trình điển hình của hạt cà phê và phân biệt những đoạn minh họa với việc Vườn trực tiếp làm. Mỗi chương khoảng 50–90 từ, một ảnh đúng chủ đề, một ý khách có thể nhớ.

| Chương | Nội dung mới hoặc rút gọn | Nguồn |
| --- | --- | --- |
| Mở đầu | Nêu hạt nào, ở đâu và điều người uống sẽ nhận ra ở cuối câu chuyện. Nếu chỉ kể một vùng, nói rõ phạm vi ngay tại đây. | `story_eyebrow_1`, `story_h1_*`, `story_lede_1` |
| Vùng trồng | Dùng một vùng thật và ảnh có chú thích. Chỉ nêu độ cao và mùa vụ khi có dữ liệu của vùng, tránh lấy con số minh họa làm thông số của mọi gói. | `story_p_1`, `story_strong_1`, `story_span_1` |
| Thu hái | Kể cách lựa quả hoặc tiêu chí nhận nguyên liệu. Xác minh các mốc số năm, số ngày đang dùng và vai trò của đối tác. | `story_p_2`, `story_strong_2`, `story_span_2` |
| Sơ chế | Mô tả ngắn hai cách có trong danh mục. Đặt hai gói minh họa cạnh nhau, phân biệt cảm nhận lúc uống với nguyên nhân kỹ thuật. | `story_p_3/4`. Muốn bấm thẳng vào gói ở giữa chương cần đích liên kết thật và giao diện hỗ trợ. |
| Rang và pha | Nêu một lựa chọn mức rang cho một cách pha. Có thể dùng ảnh mẻ rang hoặc lời người phụ trách nếu đã xác nhận. | `story_p_5`, `story_lede_4` |
| Trong tách | Hướng dẫn một thử nghiệm nhỏ, chẳng hạn nếm khi nóng và khi nguội. Kết bằng các gói liên quan. | `story_lede_5`, `story_brewingnote_1`. Tiêu đề và nút dãy sản phẩm cuối đang dùng `featured_*` của Page 24. |

### 3.8. Câu hỏi thường gặp · `/faq/` · Page 40 và thư viện Hỏi đáp

Giữ năm nhóm và 17 bản ghi hiện có. Thêm câu chỉ khi giải quyết một thắc mắc thật chưa được trả lời. Mỗi câu trả lời nên mở bằng câu trả lời trực tiếp, theo sau là điều kiện hoặc thao tác tiếp theo. Giữ mã tham chiếu khi biên tập.

| Nhóm | Việc cần làm |
| --- | --- |
| Cà phê · q1, q3, q5, q7 | Tách vai trò giới thiệu các dòng, so sánh vị, giải thích xuất xứ và giúp người mới chọn. q5 sửa tên mục từ “Về sản phẩm” thành “Thông tin hạt cà phê”. |
| Cách pha · q9, q11, q13, q15 | Dùng ví dụ phin và espresso theo gói thật. q13 trả lời Vườn bán dạng gì trước khi giải thích nên mua dạng nào. q15 hướng dẫn đổi từng yếu tố khi vị quá đắng hoặc nhạt. |
| Bảo quản · q17, q19, q21 | Phân biệt đóng kín sau mở, nơi để và cách đọc thông tin trên túi. Chỉ ghi hạn dùng, ngày rang hoặc thời gian khuyến nghị đã đối chiếu bao bì. |
| Đặt hàng · q23, q25, q27, q29 | Sửa q23 theo COD. Giữ nguyên q25 về phí. q27 chỉ cách liên hệ khi muốn đổi thông tin. q29 nêu tình huống được hỗ trợ, giấy tờ hoặc ảnh cần gửi, kênh tiếp nhận và thời hạn đã xác nhận. |
| Hợp tác · q31, q33 | q31 dẫn đúng tới yêu cầu sỉ. q33 hướng dẫn chuẩn bị thông tin để tư vấn vị và dụng cụ. Thêm câu riêng cho quán sau khi có chính sách thật. |

**Bản nháp q23**

> Chọn gói và số lượng, rồi bấm Mua ngay hoặc vào giỏ và chọn Tiến hành thanh toán. Điền thông tin giao hàng và bấm Đặt hàng. Vườn sẽ gọi xác nhận tình trạng hàng, phí giao và tổng tiền. Bạn thanh toán khi nhận hàng.

**Chọn câu theo nơi dùng.** Page 34 đang dùng q17, q25, q29 ở cuối trang. Đề xuất đổi lựa chọn cuối sang q13, q15, q17 khi câu trả lời đã phù hợp. Việc bỏ chọn q25 và q29 ở cuối không xóa câu hay sửa nội dung dưới nút mua. Hai bản ghi này vẫn bắt buộc. Page 296 đang chọn q31, q3, q9, q11. Thay dần ba câu chung sau khi duyệt nội dung sỉ. Page 40 giữ `faq_title_1…5` và phần dẫn. Nội dung từng câu sửa trong thư viện. Với câu trả lời văn bản thuần, dùng tên mục rõ ràng, chưa hứa gắn được liên kết trong đoạn.

### 3.9. Liên hệ · `/lien-he/` · Page 37

1. **Mở đầu.** Tận dụng `contact_intro_1` cho lời hướng dẫn ngắn, gợi ý kênh phù hợp và giờ phản hồi đã xác nhận. Hiện đoạn chứa Lorem bị ẩn.
2. **Mua tại nhà.** Gợi ý gửi món thường uống, dụng cụ, gu đậm hay thanh, có máy xay hay không. Ưu tiên kênh thực sự có người tư vấn.
3. **Hỏi về đơn.** Nhắc chuẩn bị mã yêu cầu, vấn đề cần hỗ trợ và ảnh nếu hàng có lỗi. Không đưa chi tiết đơn hay thông tin riêng của khách lên nội dung công khai.
4. **Hỏi sỉ hoặc mẫu.** Giữ bối cảnh từ trang trước và hiển thị yêu cầu khách đã chọn. Nêu rõ bước sao chép, mở Zalo và tự gửi. Khi chỉ mới soạn tin, không thông báo shop đã nhận.
5. **Thông tin liên lạc.** Giữ từng kênh thành một dòng. Xác định địa chỉ là nơi tiếp khách, điểm nhận hàng hay địa chỉ liên hệ trước khi mời khách ghé. Chỉ dùng email bổ sung nếu có người phụ trách.

**Nguồn.** Page 37 quản lý nhãn, lời dẫn và email bổ sung. `site_phone`, `site_zalo_url`, `site_email`, `site_address_*` thuộc Cài đặt → Là Vườn → Liên hệ. Trường `site_contact_*` dùng cho mẫu tư vấn ở chân trang. Kiểm tra cả khi người dùng tới trực tiếp và khi có yêu cầu báo giá từ sản phẩm.

### 3.10. Menu, chân trang, Khám phá và Bài viết

- **Menu và chân trang.** Giữ liên kết chính cho giới thiệu, câu chuyện, danh mục và bán sỉ. FAQ ở nhóm nhỏ cùng Liên hệ. Điện thoại, Zalo và email lấy từ cùng nguồn. Không nhập lại từng kênh vào các đoạn dài khi có thể dẫn tới mục tương ứng.
- **Khám phá Là Vườn.** Mỗi thẻ một lời hứa cụ thể. “Về Là Vườn” giới thiệu đội ngũ. “Câu chuyện của hạt” giải thích từ quả đến tách. “Hợp tác bán sỉ” cho biết cách hỏi hạt cho quán. Tối đa một câu mỗi thẻ. Giữ điểm đến đã có và kiểm tra ảnh, alt, nhãn nút trong `site_explore_*` và `site_image_explore_*`.
- **Bài viết.** Tiếp tục để bản nháp, không có mục menu, đường dẫn từ trang khác hay sitemap. Có thể lưu tư liệu về pha phin, cách chọn cỡ và phân biệt sơ chế. Ưu tiên xuất bản phần hữu ích ngay trong mô tả sản phẩm và FAQ khi đã được duyệt.
- **Tìm kiếm và chia sẻ.** Sau khi chốt tên, soát tiêu đề, mô tả, ảnh chia sẻ của từng trang trong Yoast và nội dung hiển thị thực tế. Với sản phẩm, ưu tiên tên dòng, vùng và cách pha đã xác nhận. Trang sỉ chỉ nói tới giá, mẫu, hỗ trợ khi có thật. Giữ trạng thái lập chỉ mục hiện tại và các đường dẫn cũ.

## 4. Bảng phân việc trước khi đặt lịch triển khai

| Việc | Có thể làm bằng nguồn hiện có khi được duyệt | Cần công việc khác nếu mở rộng |
| --- | --- | --- |
| Quyền lợi | Biên tập lời hứa dùng chung, giữ biến `{free_shipping}` và nguồn ngưỡng hiện tại. | Muốn vùng trồng thay đổi theo từng gói thì hiển thị thuộc tính của chính gói. |
| Sản phẩm | Viết mô tả ngắn, dài, hướng dẫn pha và giải thích dạng giao. Chọn lại câu hỏi cuối trang. | Thẻ thêm vị, cách pha, giá theo cỡ. Chọn độ xay cho từng gói là thay đổi nghiệp vụ nếu cần lưu vào đơn. |
| Trang chủ | Rút lời dẫn, thống nhất chú thích, bỏ lời hứa chưa có bằng chứng. | Đổi thứ tự, ẩn khối cố định, thêm lối theo gu hoặc lối riêng cho quán. Không xóa chữ bắt buộc để giả lập ẩn khối. |
| Bán sỉ và liên hệ | Viết lại lời dẫn, mô tả hỗ trợ, trình tự và lựa chọn FAQ. | Thay sáu thông số cố định, thêm thông tin nhu cầu vào tin nhắn, chuyển khách tới đúng biểu mẫu theo kênh. |
| Thương hiệu và câu chuyện | Dùng ba khối giới thiệu hiện có và nội dung theo chương. | Thêm đường dẫn giữa chương tới sản phẩm, thay đích CTA khi cần. |
| Thanh toán | Biên tập hướng dẫn ở q23 và hỗ trợ ở q27, q29. | Đổi lời trạng thái trong giỏ, checkout và biên nhận cần sửa ứng dụng. |

**Những chỗ dễ sửa nhầm.** `products_h2_2/3` còn đặt tên phần Sản phẩm khác ở chi tiết. `featured_reveallink_1` và `featured_em_3` dùng lại ở các dãy sản phẩm. `faq_h1_1` và `faq_title_4` đi vào chi tiết. `home_benefit_3_description` xuất hiện ở nội dung giao nhận. Phần sỉ dùng `wholesale_contact_cta`, `wholesale_benefit_3_title/description`, `wholesale_benefit_4_description` trong khối mua. Duyệt các vị trí đi kèm trước khi đổi một câu. Bảng này ghi nguồn để chuẩn bị, không yêu cầu tạo thêm trường ACF ngay.

## 5. Phiếu thông tin chủ shop

Có thể trả lời ngắn từng dòng, ghi “chưa chốt” hoặc gửi tài liệu sản phẩm, ảnh bao bì, bảng giá và quy định đang sử dụng. Chỉ cần dữ liệu sản phẩm và thông tin được phép dùng, không cần gửi thông tin riêng của khách.

| Ưu tiên | Phần cần cung cấp | Nếu chưa có |
| --- | --- | --- |
| Trước khi chốt bố cục | Khách chính trong 3–6 tháng đầu, món họ hay uống hoặc mô hình quán muốn phục vụ. | Tạm đặt bán lẻ trước, có lối cho quán. |
| Trước khi viết thẻ | Dòng nào bán thật, tên, điểm khác biệt, nơi trồng, cách sơ chế, mức rang, cách pha, dạng giao, cỡ, hình thức yêu cầu xay. | Bốn dòng trong bản dựng chỉ dùng làm ví dụ. Không đổi tên, gộp hàng hay tạo biến thể. |
| Trước khi viết công thức | Dụng cụ, số gram, nước, độ xay, thời gian, dấu hiệu pha đúng, cách đọc ngày rang và hạn dùng. | Chờ thử một công thức trên đúng gói. Không công bố thời hạn hoặc công thức phỏng đoán. |
| Trước khi viết sỉ | Loại khách, điều kiện nhập lần đầu và đặt lại, báo giá, mẫu thử và phí, hỗ trợ kỹ thuật, giao hàng và thay lô. | Chỉ mời khách trao đổi nhu cầu. Không hứa có mẫu miễn phí, thử tại quán hoặc giao theo lịch cố định. |
| Trước khi duyệt chăm sóc khách | Phạm vi giao, thời điểm gọi, mốc giao dự kiến, đổi trả, kênh hỗ trợ và giờ trả lời. | Nêu quy trình xác nhận hiện có, giữ lời hứa về thời gian ở trạng thái chờ. |
| Trước khi viết thương hiệu | Người làm và vai trò, địa điểm, lý do tên gọi, công đoạn tự làm hoặc hợp tác, một câu chuyện thật, hình nào được phép dùng. | Chỉ nói về sản phẩm đã kiểm chứng, không dựng lời chứng thực. |

**Mẫu trả lời nhanh cho một dòng hạt**

> Tên gói — …
>
> Khách hay mua và món thường pha — …
>
> Vùng, giống, sơ chế, rang — …
>
> Hương vị đặc trưng và điểm khác gói gần nhất — …
>
> Dạng giao, loại xay hỗ trợ và cỡ gói — …
>
> Công thức đã pha thử, ngày rang và hướng dẫn trên túi — …

## 6. Tiêu chí duyệt bản nội dung sau này

- Người mới từ Trang chủ chọn được hạt theo món. Họ giải thích được vì sao chọn một trong hai dòng Robusta cùng giá, cỡ nào đang bán và nhận hạt hay bột.
- Mỗi gói có một nguồn xuất xứ thống nhất ở thẻ, trang mua, bảng hạt, mô tả, danh mục sỉ và ảnh. Thẻ hết hàng vẫn có ích và không mời mua một gói không còn bán.
- Đọc q23 xong khách thấy đúng tên nút và biết COD là gửi yêu cầu, có cuộc gọi xác nhận. Câu q25 vẫn giữ nguyên. Dưới, bằng và trên ngưỡng miễn phí đều có lời giải thích phù hợp.
- Một người mở quán biết điều kiện lấy sỉ, cách hỏi mẫu và bước nào thực sự gửi tin. Không phải nhập lại tên hạt đã chọn. Khi chưa có số kg, họ vẫn có cách trình bày nhu cầu.
- Nội dung Về chúng tôi nhận diện được người hoặc đội ngũ. Câu chuyện có ví dụ liên quan đến một sản phẩm cụ thể. Ảnh, chú thích, câu dẫn và cam kết đã được chủ shop cho phép.
- Soát cả màn hình hẹp lẫn rộng để phân biệt tiêu đề, giá, quy cách và trạng thái. Đối chiếu các CTA dùng chung ở mọi nơi xuất hiện. Không có liên kết tới bài viết chưa mở, trang nháp hoặc nơi nhận yêu cầu chưa hoạt động.
- Sau khi triển khai, nếu có dữ liệu, so sánh lượt mở sản phẩm từ danh mục, thêm gói vào giỏ, yêu cầu COD đã nhận và yêu cầu sỉ đủ thông tin. Tách lượt bấm mở Zalo khỏi số tin thực sự nhận được.
