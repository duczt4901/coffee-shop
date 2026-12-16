# Tái kiểm sau triển khai

**Verdict · CONDITIONAL PASS, bản local.** Ba gói được duyệt cho thay đổi giao diện và luồng sử dụng. VD-01 và UX-06 được loại khỏi tiêu chí chặn vì chủ dự án xác nhận ảnh và thông tin sản phẩm là dữ liệu minh họa. Nội dung và nguồn WooCommerce của những sản phẩm này được giữ nguyên.

Bốn critic làm việc độc lập với bộ ảnh trước/sau trước khi Design Director chốt đánh giá. [Bộ ảnh gốc](../baseline/README.md) · [Ảnh trạng thái trước](before/) · [Ảnh và số đo sau](after/)

## So sánh trước và sau

| Hạng mục | Bằng chứng trước → sau | Kết quả |
|---|---|---|
| UX-01 · Giữ bản nháp checkout | [Trước, sau khi tăng số lượng](../baseline/state-checkout-after-390.jpg) → [Sau 390](after/checkout-increased-390.jpg), [sau 1440](after/checkout-increased-1440.jpg) | Tên, điện thoại, email, tỉnh, phường, địa chỉ và ghi chú được giữ khi tăng/giảm số lượng hay đổi dòng được chọn. Focus về “Chỉnh sửa giỏ hàng”. API mô phỏng đổi phí 20.000 → 25.000 ₫, giữ mã idempotency khi thử lại, nhận xác nhận và chỉ bỏ dòng đã đặt. Rời checkout và bắt đầu lượt mới xóa dữ liệu người nhận. [Trace tại hai viewport](after/checkout.json) |
| RA-01 · Hộp Quyền lợi | [Popover 390](before/benefits-open-390.jpg) → [Modal 390](after/benefits-open-390.jpg), [sau Escape](after/benefits-closed-390.jpg) | Dialog mở bằng Enter, focus vào “Đóng”, nội dung nền nằm ngoài vòng focus của trang và Escape trả đúng nút mở. Chrome có thể đưa focus vào giao diện trình duyệt trong một nhịp Tab giữa các lần focus nút Đóng. Critic tái hiện cùng hành vi với dialog native độc lập. |
| RA-02 / UX-02 · FAQ | [Tab về đầu trang](before/faq-tab-390.jpg) → [Sau chọn 390](after/faq-category-390.jpg), [Tab 390](after/faq-tab-390.jpg), [Tab 1440](after/faq-tab-1440.jpg) | URL cập nhật `#hop-tac`, heading nhóm nhận focus, Tab đưa đến câu hỏi đầu của nhóm đã chọn. |
| RA-03 · Màu chữ trên PDP | [Nền Arabica trước](before/trung-toan-coffee-arabica-story-390.jpg) → [Arabica sau](after/trung-toan-coffee-arabica-story-390.jpg), [Robusta sau](after/trung-toan-coffee-robusta-story-390.jpg) | Chữ thường trên bốn accent đạt 5,02:1, 5,18:1, 9,68:1 và 9,33:1. Viền CTA đã tính opacity đạt 3,93–7,25:1. |
| DS-01 / VD-04 · Tương phản hero | [Giới thiệu trước](../baseline/ve-chung-toi-390.jpg) → [sau](after/ve-chung-toi-390.jpg). [Bán sỉ trước](../baseline/cung-cap-360.jpg) → [sau](after/cung-cap-360.jpg) | Với scrim, mức thấp nhất của H1 Giới thiệu là 4,05:1, H1 Bán sỉ 4,18:1 và eyebrow 5,61:1 trên bảy viewport. Critic đo riêng nút viền, với chữ đạt 6,75:1 và viền đạt 5,04:1. [Mẫu đo chữ hero](after/contrast.json) |
| RA-04 · Phát/dừng video | [Trước](before/video-initial-390.jpg) → [Dừng](after/video-paused-390.jpg), [phát lại](after/video-resume-390.jpg), [poster reduced motion](after/video-reduce-initial-390.jpg) | Tự phát có nút dừng, lựa chọn tạm dừng được giữ qua cuộn ra/vào hero. Reduced motion dùng poster, video chạy khi người dùng chủ động phát. |
| DS-02 / DS-03 · Viền control và gallery | [1024 trước](../baseline/san-pham--trung-toan-coffee-robusta-1024.jpg) → [1024 sau](after/san-pham--trung-toan-coffee-robusta-1024.jpg) | Gallery và breadcrumb cùng mốc y≈104 ở 1024 và 1440. Viền control được đo 3,53:1 trên kem và 3,21:1 trên surface. |
| RA-05 / RA-06 · Focus giỏ và scrollbar | [Giỏ đóng trước](before/menu-cart-closed-390.jpg) → [giỏ đóng sau](after/menu-cart-closed-390.jpg), [FAQ sau](after/faq-390.jpg) | Escape từ giỏ mở qua menu trả focus về “Mở menu”. Mobile dùng scrollbar native. |
| VD-02 / VD-03 · Trang chủ | [Trước toàn trang](../baseline/home-390-full.jpg) → [Cảnh giảm chuyển động 390](after/scene-reduce-artwork-390.jpg), [1440](after/scene-reduce-artwork-1440.jpg), [hero sau](after/home-390.jpg) | Bố cục reduce tách chữ khỏi ảnh trong luồng đọc. Hero có một đường mua lẻ trực tiếp. CTA cũ cuối lưới phục vụ người đã cuộn qua sản phẩm. Ở chế độ chuyển động mặc định, chữ cuối cảnh vẫn đi qua artwork nhưng đọc được trong ảnh kiểm. [Ảnh motion](after/scene-motion-artwork-390.jpg) |
| VD-05 / UX-04 · Giá và thanh mua | [360 trước](before/purchase-top-360.jpg) → [360 sau](after/purchase-top-360.jpg). [Desktop cuộn trước](before/purchase-scrolled-1440.jpg) → [sau](after/purchase-scrolled-1440.jpg) | Grand Pack hiển thị giá cạnh quy cách và cả nút mua trong màn hình 360×800. Thanh mua xuất hiện sau khi hàng CTA chính đi khỏi vùng nhìn. |
| UX-03 / UX-05 · Báo giá và Zalo | [CTA bán sỉ trước](before/wholesale-catalogue-390.jpg) → [sau](after/wholesale-catalogue-390.jpg). [Nháp trước](before/contact-draft-390.jpg) → [sau](after/contact-draft-390.jpg) | Nhãn dẫn đến danh mục báo giá theo sản lượng. Link Robusta dẫn đến khu tư vấn và đưa Robusta vào bản nháp. Khi mở khu tư vấn bằng Enter, Tab tiếp theo tới ô Họ và tên ở cả 390 và 1440, giữ vị trí cuộn. Chế độ Zalo báo trước hành động soạn, rồi chuyển focus vào nháp. [Ảnh luồng Robusta](after/wholesale-robusta-draft-1440.jpg) · [Trace](after/font-and-quote.json) |
| DS-04 / DS-05 / DS-06 · Chữ và khoảng trống | [Giỏ trống trước](../baseline/thanh-toan-390.jpg) → [sau](after/thanh-toan-390.jpg), [danh mục sau](after/san-pham-390.jpg) | Chrome xác nhận bộ đếm giỏ dùng Lexend Deca 14 px và tabular numbers. Nút mua chính dùng Lexend Deca Semibold 600. Nhãn khối lượng dùng 12/16,8 px. Khoảng từ CTA giỏ trống đến footer giảm 164→52 px ở 390 và 244→93,6 px ở 1440. [Font thực tế](after/font-and-quote.json) |

## Kết luận từ các critic

| Critic | Quyết định trong phạm vi đã kiểm |
|---|---|
| Visual | Đạt sau khi kiểm lại ảnh Trang chủ đã tải đủ. Dòng chữ trong cảnh chuyển động mobile còn chồng qua artwork và vẫn đọc được. Giữ CTA cuối lưới vì phục vụ hành động ở một vị trí riêng với hero. |
| Design system | Đạt sau khi Chrome xác nhận font thực tế, kiểm lại gallery 1024 và đo riêng chữ cùng viền của CTA bán sỉ. |
| UX | Đạt trên các luồng checkout, FAQ, thanh mua, báo giá và bản nháp Zalo đã ghi. Design Director kiểm bổ sung Tab sau khi mở đích báo giá bằng bàn phím. |
| Responsive và accessibility | Đạt trong phạm vi Chromium trên các hạng mục RA. Native dialog có một nhịp Tab có thể tới giao diện Chrome, với trang nền vẫn được cô lập. |

## Phần còn mở

- Ma trận sau sửa gồm 98 cặp route/viewport, trong đó `/lien-he/` ở 360 px dùng ảnh render server sau khi lượt chụp không thấy menu hydrate kịp. Tương tác Liên hệ đã chạy ở 390 và 1440 px. [Ma trận sau sửa](after/matrix.json) · [22 kịch bản](after/flows.json)
- Bản audit dùng Chromium với dữ liệu giả. COD được kiểm bằng fixture và tư vấn được kiểm đến bước tạo nháp cục bộ. Việc gửi thật, trình đọc màn hình thật, Safari và Firefox nằm ngoài đợt xác minh.
- Kiểm TypeScript, ESLint trên file liên quan và tham chiếu CSS đạt. Bộ kiểm hồi quy chọn lọc có 60/61 test đạt. Test header 80% viewport thất bại ở y=640. Nguồn và kỳ vọng này đã có ở HEAD trước vòng thay đổi. Header threshold nằm ngoài phạm vi fix plan.
- Hiện trạng modal qua Tab và giao thoa chữ với artwork khi motion bật là các điểm nhỏ đã xem xét. Chúng không làm focus đi vào trang nền hoặc che mất dòng chữ trong các ảnh sau sửa.
