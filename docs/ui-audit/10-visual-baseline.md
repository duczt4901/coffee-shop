# 10 · Visual baseline và cách tái hiện

## Ảnh và phép đo

- **169 ảnh toàn trang** gồm 13 URL/trạng thái trang × 13 viewport. Có 156 phản hồi HTTP 200 và 13 phản hồi HTTP 404 dự kiến. [Chỉ mục CSV](measurements/matrix.csv) · [DOM/computed CSS](measurements/matrix.json)
- **26 ảnh toàn trang reduced motion** của đủ 13 trang tại 390 × 844 và 1440 × 900, phần tên có tiền tố `stable-`. [Chỉ mục reduced motion](measurements/stable-matrix.csv)
- **Bổ sung ảnh viewport và trạng thái** cho menu, giỏ, mua hàng, địa chỉ, lỗi checkout, FAQ, contact validation và các vấn đề đã đo. Các ảnh cụ thể được liên kết theo ID trong [backlog](08-approval-backlog.md).

| Nhóm | Viewport |
|---|---|
| Mobile đứng | 320 × 720, 360 × 800, 390 × 844, 430 × 932 |
| Trung gian | 600 × 900, 768 × 1024, 820 × 1180 |
| Desktop | 1024 × 900, 1280 × 900, 1440 × 900, 1920 × 1080, 2560 × 1440 |
| Mobile ngang | 844 × 390 |
| Spot-check CSS | Lưới danh mục ở 575/576, 719/720/721, 767/768/769, 895/896/897 và 1023/1024/1025. Trước và sau 896px thấy lần lượt 2 và 4 cột. [Số đo](measurements/spot-checks.json) |

Đối chiếu tổng quan theo bố cục tại [320](measurements/overview-first-320x720.jpg), [390](measurements/overview-first-390x844.jpg), [820](measurements/overview-first-820x1180.jpg) và [1440](measurements/overview-full-1440x900.jpg). Những file `overview-` là contact sheet thu nhỏ để so bố cục; dùng ảnh gốc và số đo khi cần xác nhận chữ/đường viền.

## Điều kiện chụp

Chụp ngày 13/12/2026 từ Next dev đang chạy ở localhost 3000. Browser matrix là Chrome 158.0.8127.109, headless, Windows, DPR 1. Playwright MCP dùng để khám phá trang và lấy thêm ảnh/mobile state ban đầu, Chrome DevTools MCP để đối chiếu cây accessibility của header, và Playwright hiện có trong cache để chụp theo batch. Dùng UI/UX Pro Max chuyên đề bàn phím và vùng chạm; đọc Modern Web Guidance cho accessibility và responsive.

Script chờ `document.fonts.ready`, thử decode ảnh và cuộn để kích hoạt reveal trước khi chụp. Ma trận ghi 1.464 quan sát ảnh visible theo snapshot, 0 pending và 0 lỗi ảnh ở thời điểm đo; 169/169 không thu được exception từ event `pageerror` trong khoảng bắt sự kiện. Các trạng thái lỗi mạng/checkout được đo riêng. Trong ảnh full-page với chuyển động mặc định, phần ngoài viewport có thể ở trạng thái trước reveal. Dùng ảnh `stable-` hoặc screenshot tại vị trí cuộn cho chỗ cần kiểm tra chữ và bố cục đầy đủ. Badge đỏ “1 Issue” nhìn thấy trong một số ảnh là Next dev indicator của môi trường audit.

Một trace Trang chủ bằng Chrome DevTools sau reload bỏ cache trên dev server, CPU 1× và mạng mặc định, ghi LCP 3.180ms, TTFB 2.266ms và CLS 0.00. Máy dev chiếm phần lớn thời gian chờ trong lần đo này. Dùng bản static export triển khai và đo lặp với cấu hình mobile trước khi đặt ngân sách hiệu năng hoặc quy nguyên nhân cho hiệu ứng UI.

Chạy lại với site local đang mở và đường dẫn tới Playwright/Chrome hiện có:

```powershell
$env:AUDIT_ORIGIN = 'http://localhost:3000'
$env:AUDIT_PLAYWRIGHT = '<đường dẫn đến package playwright>'
$env:AUDIT_CHROME = '<đường dẫn đến chrome.exe>'
node docs/ui-audit/measurements/capture.mjs
$env:AUDIT_REDUCED_BASELINE = '1'
node docs/ui-audit/measurements/capture.mjs
Remove-Item Env:AUDIT_REDUCED_BASELINE
node docs/ui-audit/measurements/interactions.mjs
node docs/ui-audit/measurements/spot-checks.mjs
```

Các kịch bản tương tác dùng context riêng, chặn các phương thức tạo/cập nhật dữ liệu và chỉ giả lập một GET cho nhánh địa chỉ khi đã ghi lại lỗi local. Ảnh tiền tố `fixture-` là trạng thái có cấu hình giao hàng giả lập, để đối chiếu UI. Các screenshot ma trận là UI thật đang render trong dev checkout.

## Giới hạn

Chưa có URL production/preview có Worker để đối chiếu checkout, hay dữ liệu bài viết hoặc chuyên mục render được. Chưa kiểm tra Safari/Firefox, thiết bị thật, browser zoom thật, trình đọc màn hình riêng, success/error sau gửi đơn/lead, tình huống danh mục trống từ CMS, hoặc hiệu năng field/Web Vitals của bản export. Ảnh desktop/mobile là Chromium emulated, và nhiều kiểm tra định lượng toàn ma trận được bổ sung bằng xem ảnh theo đại diện và trạng thái có nguy cơ cao.
