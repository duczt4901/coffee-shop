# 05 · Responsive

Dùng 12 bề rộng theo yêu cầu và một viewport ngang 844 × 390. Các tổ hợp chính xác nằm trong [visual baseline](10-visual-baseline.md). Các màn hình tối đa 430px và case ngang chạy thêm emulation cảm ứng, viewport mobile và DPR 1. Kích thước lớn hơn chạy viewport Chromium desktop.

| Bề rộng | Kết quả quan sát |
|---|---|
| 320–430 | Lưới bán lẻ hai cột, ảnh và heading lên đến dòng dài vẫn trong viewport. Nút header 44px. FAQ đổi chủ đề được bằng bàn phím; viewport 320px tiêu đề đích sau chuyển hiện ở y=127.6. Nút xóa giỏ nhỏ và lề footer lệch 4px so với body. |
| 600 | Bố cục viewport trung gian còn theo kiểu một cột ở nội dung editorial chính và hai cột trên grid bán lẻ. Ảnh và đoạn văn vào đúng chiều ngang; các section dài phụ thuộc cuộn. |
| 768–820 | Header và gutter chuyển chế độ desktop/tablet, gallery chi tiết dùng cột thumbnail. Giá và nội dung bảo đảm nằm trong viewport; title tên dài xuống dòng. |
| 1024–1280 | Grid bán lẻ bốn cột. Gallery, hero và nội dung mua chia vùng rõ. Đối chiếu kỹ 1023–1025 khi thay đổi gallery hoặc thanh mua sticky. |
| 1440–2560 | Grid bốn cột, lề ngoài giới hạn 88px và body dùng reading width từng section. Nhịp trang dài theo ảnh và câu chuyện. |
| 844 × 390 | Gallery, hộp thoại mua/giỏ, FAQ và checkout render được. Menu địa chỉ Zalo cuộn được nhưng nút đóng biến khỏi màn khi cuộn sâu. [UI-005](08-approval-backlog.md#ui-005) |

Trong ma trận, `document.documentElement.scrollWidth` khớp chiều rộng yêu cầu của 169/169 bản chụp. CSS gốc dùng `overflow-x: clip`; kết quả này chứng minh không có overflow ở cấp tài liệu trong snapshot. Nó không chứng minh từng ký tự hay control nổi đều không bị che. So sánh bổ sung dùng screenshot trong viewport và bounds focus/overlay.

Đã kiểm tra tên sản phẩm thật dài nhất, một biến thể hết hàng và nhãn dài trong menu/FAQ. Chưa thử CMS fixture văn bản dài tùy ý, zoom qua menu Chrome, bàn phím ảo iOS, DPR thật, thiết bị thật hay safe area thực tế.
