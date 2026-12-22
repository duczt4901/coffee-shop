# Là Vườn Coffee · Rà soát nội dung bán lẻ và bán sỉ

**Ưu tiên đầu tiên là giúp khách phân biệt bốn dòng hạt.** Một người pha phin sữa có thể gặp hai lựa chọn Robusta 1 kg cùng giá 389.000 ₫ mà chưa biết vì sao nên chọn gói nào. Một chủ quán đọc được quy trình bốn bước nhưng vẫn chưa biết có thể thử bao nhiêu hạt và bắt đầu nhập từ mức nào. Cả hai vấn đề đều có thể giải quyết trong các trang đang có.

Ngày 22/12/2026, đối chiếu phần chữ chính trong HTML công khai của 12 URL trên [lavuon.cafe](https://lavuon.cafe/) với bản dựng từ WordPress. Cả 12 URL đều trả HTTP 200 và khớp nội dung sau khi chuẩn hóa khoảng trắng. Với giỏ, thanh toán và biểu mẫu tương tác, đối chiếu thêm mã giao diện. Không gửi tin, tạo đơn hay thay đổi nội dung. Chữ minh họa, địa chỉ, email và hình mẫu được xem là dữ liệu tạm. Các đề xuất dưới đây xét nhiệm vụ của từng phần khi có dữ liệu chính thức.

Các đối chiếu ở cuối tài liệu dùng dấu hiệu hoạt động thực tế, phạm vi phân phối và độ phù hợp với sản phẩm Là Vườn. Chưa có dữ liệu doanh thu, tỷ lệ mua của các hãng hay số liệu hành vi khách Là Vườn. Thứ tự đề xuất dựa trên nguy cơ hiểu sai khi mua.

## 1. Những chỗ dễ làm khách hiểu nhầm nhất

| Ưu tiên | Điều khách thấy | Đề xuất biên tập |
| --- | --- | --- |
| 1 | [Grand Pack](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta-1000g/) có dòng “Cà phê từ Lâm Đồng” ngay trên nút mua, nhưng bảng hạt và mô tả ghi Đắk Nông. | Gỡ tuyên bố vùng trồng cố định khỏi quyền lợi dùng chung. Dùng xuất xứ riêng của từng sản phẩm tại nơi mua. Chỉ giữ lời hứa chung có thể áp dụng cho mọi gói. |
| 2 | [FAQ](https://lavuon.cafe/faq/#dat-hang) hướng dẫn đặt qua nút Zalo trong giỏ. [Giỏ hàng](../src/components/commerce/CartDrawer.tsx) dẫn tới [thanh toán COD](../src/components/commerce/OrderForm.tsx). | Cập nhật câu **Tôi có thể đặt cà phê bằng cách nào?** (`q23`). Phân biệt gửi yêu cầu, cửa hàng gọi xác nhận và thanh toán khi nhận. Giữ nguyên câu về phí giao hàng (`q25`). |
| 3 | FAQ giải thích nên mua hạt hay bột, nhưng trên cả bốn trang mua, khách chỉ thấy lựa chọn khối lượng hoặc một cỡ cố định. | Xác nhận dạng giao thực tế. Nếu chỉ bán hạt, nêu “Nguyên hạt · Cần máy xay” ngay cạnh khối lượng. Nếu có xay, ghi rõ cách yêu cầu, dụng cụ và dạng nào có thể đặt. |
| 4 | [Danh mục](https://lavuon.cafe/san-pham/) cho cả ba cỡ 200 g, 500 g và 1.000 g trên cùng thẻ với một giá 119.000 ₫. Dòng Large Pack cũng có 200 g. | Gắn giá với cỡ, chẳng hạn “Từ 119.000 ₫ / 200 g”. Đưa vùng trồng, vị và cách pha lên cùng thẻ. Để khối lượng làm nhiệm vụ phân biệt cỡ gói. |
| 5 | [Trang sỉ](https://lavuon.cafe/cung-cap/) đề nghị cho biết dụng cụ, menu và kg/tháng. [Biểu mẫu](../src/components/ui/ContactForm.tsx) chỉ hỏi tên và số điện thoại, có thể mang theo tên hàng, cỡ và mục đích. | Giữ dữ liệu chuyển sang từ sản phẩm. Bổ sung câu hỏi ngắn trong mẫu tin, cho phép khách ước lượng số ly/ngày. Nói rõ tin phải được khách gửi tiếp trong Zalo. |

Mẫu cho câu đặt hàng, theo luồng hiện tại

> Chọn gói cà phê và số lượng, rồi bấm Mua ngay hoặc vào giỏ và chọn Tiến hành thanh toán. Điền địa chỉ và bấm Đặt hàng. Vườn sẽ gọi xác nhận còn hàng, phí giao và tổng tiền. Bạn thanh toán khi nhận hàng.

## 2. Giữ, rút gọn và bổ sung theo trang

| Trang | Nên giữ | Phần thừa hoặc đặt chưa đúng chỗ | Phần cần bổ sung |
| --- | --- | --- | --- |
| [Trang chủ](https://lavuon.cafe/) | Slogan “Chậm một chút, đậm một ngày.”, nút Khám phá cà phê, quyền lợi, hình ảnh vùng trồng | Lời giới thiệu, hành trình, quy trình và cảnh túi đều đi trước danh sách sản phẩm. Hai nút kể chuyện cùng dẫn tới đầu một trang. | Ngay sau quyền lợi, cho khách chọn theo ly thường uống. Gói phần kể chuyện thành một đoạn dẫn và một chi tiết thật. Đưa khách mở quán tới trang sỉ bằng một lời mời ngắn. |
| [Sản phẩm](https://lavuon.cafe/san-pham/) | Bốn thẻ, khối lượng và trạng thái hết hàng | Ba dòng cuối nói chung rằng có nhiều cỡ, biết nguồn gốc và có hai giống. Nút cuối đưa về đầu danh sách mà chưa gợi ý được gói cụ thể. | Đưa cách pha và vị vào mỗi thẻ. Tận dụng phần cuối để trả lời “Tôi thích cà phê sữa đá, nên chọn gói nào?” bằng liên kết thẳng tới gói đó. |
| [Chi tiết sản phẩm](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta/) | Lời dẫn về vị, thông tin hạt, ảnh xen chữ, hai nút mua, tư vấn sỉ | Đoạn văn lặp độ cao, giống và xuất xứ từ bảng. Hai trong ba câu FAQ cuối lặp thông tin giao hàng và đổi trả đã có dưới nút mua. | Giữ bảng cho thông số, dành đoạn văn cho vị khi uống đen, thêm đá hoặc sữa. Thêm dạng giao, cách xem ngày rang và một công thức đã pha thử. Chọn FAQ cuối theo việc dùng cà phê sau khi nhận. |
| [Về chúng tôi](https://lavuon.cafe/ve-chung-toi/) | Giọng kể nhẹ nhàng, gần gũi | Cả ba đoạn nói nhiều về cảm giác chậm lại và tình yêu cà phê. Thẻ “Về Là Vườn” hứa giới thiệu người chăm vườn, chọn và rang hạt, nhưng trang đích chưa cho gặp ai. | Kể một người có thật, vai trò của họ, một nơi cụ thể, một quyết định chọn hạt và lý do. Phân biệt việc Vườn tự làm với việc do đối tác thực hiện. |
| [Câu chuyện](https://lavuon.cafe/cau-chuyen/) | Trình tự trồng, hái, sơ chế, rang và pha | Trang chủ và trang này cùng kể hành trình. Các mốc thời gian canh tác chưa cho biết đâu là kiến thức chung và đâu là thực tế của một lô cụ thể. | Giữ hành trình dài ở đây. Ở đoạn sơ chế, đặt hai ví dụ từ hạt đang bán, giải thích khách sẽ cảm nhận gì và dẫn tới đúng sản phẩm. |
| [Hợp tác bán sỉ](https://lavuon.cafe/cung-cap/) | Danh mục có vị, cách pha và báo giá theo sản phẩm. Đây là phần bán hàng rõ nhất hiện tại. | Phần “Thông tin từng dòng hạt” chỉ nhắc lại tên sáu thông số. Ba câu FAQ về giống và cách pha phù hợp hơn với bán lẻ. | Thay phần liệt kê bằng điều kiện bắt đầu hợp tác. Dành FAQ cho mẫu thử, mức nhập, lịch giao, đổi mẻ và hỗ trợ quán. |
| [FAQ](https://lavuon.cafe/faq/) | Năm nhóm, 17 câu, có đường dẫn hỗ trợ | Một số câu nhắc tới “Về sản phẩm” trong khi trang chi tiết gọi là “Thông tin hạt cà phê”. Hướng dẫn đặt hàng đã cũ. | Sửa tên mục, dẫn thẳng tới gói phù hợp, nêu thời gian xử lý đơn, phạm vi giao và điều kiện hỗ trợ khi đã xác nhận. Dùng câu hỏi thật từ trao đổi với khách để bổ sung dần. |
| [Liên hệ](https://lavuon.cafe/lien-he/) và chân trang | Điện thoại, Zalo, email và địa chỉ | Khối chính lặp nhiều thông tin chân trang. Tư vấn tại nhà, tra đơn và báo giá cùng đi vào lời mời chung. | Nêu ai nên dùng kênh nào, giờ phản hồi và thông tin cần chuẩn bị. Chỉ ghi nhận khách ghé trực tiếp nếu địa điểm có tiếp khách. |
| [Thanh toán](https://lavuon.cafe/thanh-toan/) và giỏ | Tạm tính, phí, tổng, chú thích khi chưa có phí, xác nhận COD và mã yêu cầu | Không cần lặp đầy đủ ba quyền lợi hay kể thêm chuyện thương hiệu tại bước này. | Giữ lời giải thích cửa hàng sẽ gọi. Nếu có mốc xử lý thực tế, cho biết khi nào khách nên chờ cuộc gọi và dùng mã nào khi hỏi về đơn. |

## 3. Mẫu nội dung rút từ bốn sản phẩm

Các dòng sau chỉ minh họa cách biên tập [dữ liệu WooCommerce hiện có](../src/data/products.ts). Chưa đổi tên hàng, đường dẫn, giá hoặc nội dung trên website.

| Gói hiện tại | Dòng phân biệt đề xuất trên thẻ | Điều cần giải thích ở trang chi tiết |
| --- | --- | --- |
| [Robusta](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta/) | **Robusta Lâm Đồng** · Đậm vị chocolate và hạt rang · Phin hoặc espresso | Gợi ý cho người uống đen đậm. So sánh với dòng Đắk Nông khi pha sữa. |
| [Arabica](https://lavuon.cafe/san-pham/trung-toan-coffee-arabica/) | **Arabica Cầu Đất** · Hương hoa, trái cây chín · Pha tay hoặc espresso | Giữ chi tiết vị thay đổi khi nguội. Nêu một cách pha khởi đầu giúp cảm nhận độ chua và ngọt. |
| [Robusta Large Pack](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta-500g/) | **Robusta Di Linh** · Sơ chế Honey, vị caramel · Pha phin | Giữ trạng thái tạm hết hàng. Nếu giới thiệu gói thay thế, nói rõ điểm khác về vị và mức rang. |
| [Robusta Grand Pack](https://lavuon.cafe/san-pham/trung-toan-coffee-robusta-1000g/) | **Robusta Đắk Nông** · Vị cacao rõ khi pha sữa đá · Gói 1 kg | Thay “tiết kiệm” bằng lý do chọn cho người pha nhiều phin. Gói Robusta Lâm Đồng 1 kg cũng có giá 389.000 ₫. |

**Một cách giải thích cỡ gói.** Nếu pha 20 g mỗi lần, gói 200 g được khoảng 10 lần pha, 500 g được 25 lần, 1 kg được 50 lần. Đây là phép tính minh họa cho khách tự cân đối lượng dùng. Công thức từng hạt cần người rang thử với đúng dụng cụ trước khi công bố.

**Ví dụ mở đầu trang chủ.** Giữ slogan. Dòng dưới có thể là “Bạn thường uống phin đen, sữa đá hay cà phê pha tay? Chọn một gói theo ly bạn vẫn pha mỗi sáng.” Dẫn từng gợi ý tới đúng gói. Người dùng espresso có thể chọn theo vị đậm hoặc thanh ngay trong danh mục.

**Ví dụ kết nối câu chuyện với sản phẩm.** “Ở gói Robusta Lâm Đồng, quả được phơi nguyên trái. Với Arabica Cầu Đất, Vườn chọn hạt sơ chế ướt. Nếu bạn thích vị chocolate và hạt rang, hãy thử Robusta. Nếu bạn thích hương hoa và trái cây chín, hãy bắt đầu với Arabica.” Tránh quy toàn bộ khác biệt về vị cho riêng cách sơ chế.

## 4. Bán sỉ cần trả lời gì trước khi dẫn khách sang Zalo?

| Khách quán muốn biết | Nội dung cần chủ shop xác nhận |
| --- | --- |
| Quán nhỏ có lấy được không? | Mức đặt lần đầu, mức nhập lại, có được ghép nhiều dòng hạt hay không. Nếu không có mức tối thiểu, nói rõ. |
| Tôi có thể thử trước không? | Gói mẫu bao nhiêu gram, giá mẫu và phí gửi, điều kiện thử tại quán. Hiện tiêu đề hứa thử ngay tại quán nhưng phần quy trình vẫn ghi “nếu có mẫu phù hợp”. Có thể dùng “Trao đổi về mẫu thử” cho đến khi chốt. |
| Bao giờ tôi nhận được hàng? | Lịch rang, thời gian chuẩn bị, khu vực giao, cách đặt lại và thời hạn báo trước khi thay lô. |
| Tôi nhận được gì sau khi hỏi giá? | Người phụ trách, thời gian phản hồi, quy cách, giá theo sản lượng, chi phí giao, hỗ trợ công thức hoặc điều chỉnh máy nếu thực sự có. |

Có thể tiếp tục báo giá riêng. Công khai cách tính và điều kiện đặt giúp khách quyết định có nên liên hệ ngay cả khi chưa công khai giá cụ thể.

**Mẫu tin để chủ quán điền**

> Chào Vườn, mình muốn [xin mẫu / nhận báo giá] cho [dòng hạt]. Quán ở [khu vực], chủ yếu bán [món], dùng [phin / máy]. Mỗi tháng quán dùng khoảng […] kg hoặc bán khoảng […] ly/ngày. Vườn cho mình xin quy cách, giá theo lượng này và lịch giao gần nhất nhé.

Dùng tên, điện thoại và dòng hạt đã có sẵn. Chỉ yêu cầu những gì còn thiếu. Với khách đã chọn xin mẫu, giữ đúng mục đích này trong lời chào.

## 5. Thứ tự làm việc trong WordPress

1. **Sửa mâu thuẫn trước.** Vào Cài đặt → Là Vườn → Quyền lợi, kiểm tra `home_benefit_1_title` và mô tả. Đối chiếu với xuất xứ của cả bốn sản phẩm. Trong Hỏi đáp sửa hướng dẫn đặt hàng `q23`, giữ câu phí giao hàng `q25`. Chốt dạng hạt hay bột với người bán.
2. **Dùng lại dữ liệu bán hàng.** Biên tập mô tả ngắn và dài trong WooCommerce. Dùng phần đang có về vị và cách pha trên thẻ danh mục. Việc hiện dòng mới và giá theo cỡ trên thẻ cần chỉnh frontend. Page 34 có thể đổi lựa chọn FAQ ngay trong hộp “Câu hỏi hiển thị”. Chẳng hạn, chọn cách bảo quản, hạt hay bột và xử lý ly quá đắng hoặc nhạt sau khi rà soát câu trả lời.
3. **Chốt nội dung bán sỉ.** Page 296 giữ bảng hạt và quy trình, thay nội dung trùng bằng điều kiện thật. Thêm câu hỏi cho quán vào thư viện rồi chọn lại trên Page 296. Bổ sung dữ liệu vào bản nháp Zalo cần chỉnh biểu mẫu dùng chung.
4. **Phỏng vấn người làm cà phê.** Lấy tư liệu thật cho Page 28 và 31, sau đó rút gọn Trang chủ 24. Trước khi công khai cần xác nhận ai trồng, ai thu mua, ai rang và công đoạn nào có thể chứng minh. Nếu có lời nhận xét của khách hoặc quán, chỉ dùng khi có nguồn và được phép.
5. **Để sau.** Chưa cần mở Bài viết, làm bài trắc nghiệm chọn hạt, thêm bộ lọc phức tạp, sao đánh giá mẫu hoặc câu chuyện dài trên thanh toán. Có thể đưa hướng dẫn pha trực tiếp vào gói tương ứng. Xem [bản đồ nguồn WordPress](wordpress-pages.md) để phân biệt trường dùng chung với nội dung từng trang.

**Cách kiểm tra sau khi đổi.** Nhờ người mới chọn giữa hai gói Robusta 1 kg, nói lại họ sẽ nhận hạt hay bột và mô tả chuyện xảy ra sau khi bấm Đặt hàng. Nhờ một chủ quán tìm cách xin mẫu và soạn yêu cầu báo giá. Nếu có dữ liệu, so sánh tỷ lệ mở sản phẩm từ danh mục, tỷ lệ thêm vào giỏ và số yêu cầu sỉ có đủ thông tin. Lượt bấm mở Zalo chỉ cho biết ý định, chưa chứng minh đã gửi tin.

## 6. Đối chiếu các thương hiệu

### Nguyen Coffee Supply cho biết gói hàng sẽ đến tay khách thế nào

Hãng [công bố có mặt tại 50 bang của Mỹ](https://nguyencoffeesupply.com/pages/locations). Trang [Truegrit](https://nguyencoffeesupply.com/products/grit-100-peaberry-robusta) cho chọn hạt hoặc xay, nêu hương vị, dụng cụ phù hợp và nhịp rang. [Trang giới thiệu](https://nguyencoffeesupply.com/pages/about-us) cho biết người sáng lập, quan hệ với nhà nông Việt Nam và nơi rang tại Brooklyn. Là Vườn có thể học cách tách thông tin về con người, nơi trồng và nơi rang, đồng thời nói rõ dạng hàng trước nút mua.

### Counter Culture Coffee viết riêng cho người pha tại nhà và người vận hành quán

Trên [Fast Forward](https://counterculturecoffee.com/products/fast-forward-12oz-bag), hãng đưa ra tỷ lệ pha khởi đầu ngay trong trang hạt. [Trang đối tác](https://counterculturecoffee.com/pages/partner-with-us) giới thiệu các loại hình kinh doanh, hỗ trợ thiết bị và đào tạo, cùng mạng lưới 12 trung tâm theo công bố của hãng. Là Vườn có thể học cách nêu từng việc thực sự hỗ trợ quán, kèm điều kiện để nhận hỗ trợ.

### Every Half giúp khách chọn theo cách pha

[Danh sách cửa hàng của Every Half](https://www.everyhalf.vn/location) hiển thị 47 địa điểm tại thời điểm xem, trong đó có 34 ở TP.HCM và 8 ở Hà Nội.

- [Danh mục cà phê](https://www.everyhalf.vn/ca-phe) cho chọn theo cách pha, gồm phin, espresso, pha tay và ủ lạnh. Khách có thể bắt đầu từ dụng cụ sẵn có ở nhà.
- [Fine Robusta Đắk Lắk](https://www.everyhalf.vn/crafted-in-vietnam/100-fine-robusta-dak-lak) kể chuyện hợp tác với nhà nông tại Cư M’gar ngay trong mô tả hạt. Hãng giải thích vì sao phối hai kiểu sơ chế Natural và Honey, nêu vị trái cây chín, đường nâu, sô-cô-la đen và gợi ý pha phin hoặc espresso sữa đá.

**Áp dụng cho Là Vườn.** [Mô tả trong dữ liệu WooCommerce](../src/data/products.ts) đã có vùng trồng, cách sơ chế, hương vị và gợi ý pha. Ưu tiên rút một dòng để khách so sánh ngay trong danh mục. Chẳng hạn, “Robusta Lâm Đồng · chocolate, hạt rang · phin hoặc espresso” và “Arabica Cầu Đất · trái cây chín · pha tay hoặc espresso”. Với bốn sản phẩm, có thể thử cách này trước khi làm bộ lọc.

### Lacàph tách dòng cà phê, quy cách và nhu cầu hợp tác

Trên [trang Phin Blend](https://www.lacaph.com/all-products/signature-blends/lacaph-phin-blend), Lacàph công bố sản phẩm đạt hai sao Great Taste 2025. Đây là thông tin từ hãng, chưa đối chiếu được với danh sách của ban tổ chức. Hãng cũng công khai [hai địa điểm tại TP.HCM](https://www.lacaph.com/locations) trên đường Nguyễn Công Trứ và Đồng Khởi.

- [Danh sách các dòng phối trộn](https://www.lacaph.com/our-coffee) phân biệt Phin, Espresso và Filter. Riêng [Phin Blend](https://www.lacaph.com/all-products/signature-blends/lacaph-phin-blend) ghi ngay tỷ lệ 85% Robusta và 15% Arabica, rồi cho chọn hạt hoặc bột ở hai cỡ 250 g và 1 kg.
- [Trang bán sỉ và phân phối](https://www.lacaph.com/wholesale-distribution) nói rõ cách thu mua trực tiếp, có biểu mẫu chọn loại yêu cầu và địa chỉ email riêng của bộ phận kinh doanh.

**Áp dụng cho Là Vườn.** [Dữ liệu WooCommerce](../src/data/products.ts) có hai lựa chọn Robusta 1 kg cùng giá 389.000 đồng. Mã 17 là hạt Lâm Đồng, mã 23 là Grand Pack Đắk Nông. Từ “tiết kiệm” ở mã 23 thiếu mốc so sánh. Nên đưa vùng trồng và vị cacao khi pha sữa lên trước. Tương tự, Large Pack mã 21 có cả biến thể 200 g và khác hai dòng kia ở sơ chế Honey. Tên “Robusta Di Linh · Honey” diễn đạt khác biệt rõ hơn “Large Pack”.

### Highlands Coffee cho thấy một lần pha và một lần nhập hàng

Theo [báo cáo của Jollibee Foods Corporation](https://asm.jollibeegroup.com/assets/pdf/Jollibee_Foods_Corporation_Amended_Definitive_Information_Statement_as_of_June_5_2025_127pm.pdf#page=139), Highlands có 850 cửa hàng tại Việt Nam vào ngày 31/12/2024.

- [Culi 200 g](https://shop.highlandscoffee.com.vn/ca-phe-rang-xay-culi-highlands-coffee-200g-goi) ghi rõ cà phê bột, mức rang, dụng cụ pha và công thức. Với 20 g cà phê, hãng hướng dẫn châm 30 ml nước, chờ hai phút rồi thêm 40 ml.
- [Chính sách giao hàng](https://shop.highlandscoffee.com.vn/chinh-sach-giao-hang) phân biệt thời gian theo địa bàn và giải thích điều kiện COD. Là Vườn chỉ nên điền mốc giao sau khi đối chiếu vận hành của mình.
- [Danh mục mua sỉ](https://shop.highlandscoffee.com.vn/mua-si) nêu ngay trong tên hàng rằng dòng Banquet dành cho khách sạn và nhà hàng, đóng thùng 15 túi, mỗi túi 1 kg. Đây là quy cách của một mặt hàng, chưa đủ để xác định mức nhập tối thiểu chung.

**Áp dụng cho Là Vườn.** Với mỗi dòng hạt, nên thử pha và công bố một công thức khởi đầu, kèm số ly ước tính theo cỡ túi. Với khách quán, [trang Hợp tác bán sỉ đã có bảng sản phẩm và đường dẫn báo giá theo mã hàng](wordpress-pages.md). Hãy dùng chỗ cạnh nút báo giá để giải thích quy cách giao thực tế và lượng đặt tối thiểu nếu có. Cần xác nhận các con số với người rang và người phụ trách bán sỉ của Là Vườn.
