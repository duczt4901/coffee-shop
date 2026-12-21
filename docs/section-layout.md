# Nền tảng layout section

## Nội dung và media

- Cụm chữ hero trang chủ căn giữa vùng dưới header và cuộn bình thường. Chỉ lớp nền dùng `--hero-parallax`, dịch xuống 50% quãng cuộn trên cả desktop và mobile. Reduce Motion giữ bố cục tĩnh.
- Menu có JavaScript được đặt ngoài `<details>` để trạng thái đóng luôn được layout, transition transform 400 ms hoạt động từ lần mở đầu và đảo chiều được. Không dùng đồng thời keyframe mở với transition đóng. Không có JavaScript vẫn dùng menu native bên trong `<details>`. Giữ khóa cuộn/inert đến hết pha đóng, scrollbar drawer ẩn nhưng vẫn cuộn được.
- Header nằm trong luồng của Root Layout và bám đầu viewport bằng `sticky`. Header trượt ẩn khi cuộn xuống từ mốc 80% chiều cao viewport ổn định và trượt hiện lại khi cuộn lên. Chiều cao giữ ổn định khi cuộn, bằng `3.75rem` trên mobile và `4.5–6rem` trên desktop. Màu mặc định là `--background`, viền dưới luôn là `1px solid var(--line)`. `SiteMenu` có drawer và nút đóng riêng. Hero trang chủ dùng `BrandIntro` gồm mặt trời, tên và slogan.
- Dùng `ImmersivePage` cho hero có ảnh hoặc video phủ ngang màn hình ở đầu trang. Component đánh dấu lớp nền bằng `data-hero-media` và kéo lớp này lên sau header. CSS nhận diện dấu này ngay từ HTML đầu tiên. Header trong suốt với logo trắng khi nằm trên lớp nền, thêm hiệu ứng mờ sau khi cuộn 5rem và trở về nền đặc khi đáy hero chạm đáy header. Trang chủ, Cung cấp và Về chúng tôi dùng chung cơ chế này. Ảnh trong cột sản phẩm không mang dấu `data-hero-media` nên header giữ nền đặc.
- Lâm Đồng luôn có track ngang và chiều cao section ổn định ngay từ HTML/CSS. Timeline khởi tạo theo vị trí cuộn hiện tại, độc lập tải SVG; lỗi SVG chỉ ẩn bản đồ. Pin dùng sticky trên desktop, fixed trong phạm vi section trên mobile; trước/sau trả về absolute. Geometry được cache theo kích thước container, mỗi update chỉ đọc bounds section một lần rồi cập nhật ảnh/caption/bản đồ từ chung tiến độ. SVG ẩn sau intro và hiện lại khi cuộn ngược. Khi giảm chuyển động, vẫn đi ngang nhưng bỏ zoom bản đồ và parallax ảnh. Nếu không có enhancement, ảnh vẫn cuộn ngang tự nhiên; noscript bỏ quãng cuộn animation thừa.

- Section nội dung tự tăng chiều cao theo chữ và các phần tử con. Dùng `--section-space` / `--section-space-large` (hoặc `py-section` / `py-section-large`) để tạo nhịp nghỉ, không đặt chiều cao tối thiểu theo màn hình cho từng heading/quote.
- Khung ảnh dùng `aspect-ratio`. Ảnh sản phẩm dùng `object-fit: contain`, ảnh editorial có thể crop bằng `object-fit: cover`.
- Giỏ hàng, checkout và footer theo chiều cao nội dung; trang ít nội dung có thể đưa footer lên sớm hơn.
- Reveal trong footer phải giao với vùng cắt `[data-footer-reveal]`, không chỉ viewport: footer trượt lên sau mask nên tọa độ text có thể vào viewport trước khi thực sự nhìn thấy. Wordmark “LA VUON”, text, liên kết và form dùng trigger riêng khi cuộn tới; Reduce Motion và HTML chưa hydrate vẫn đọc được bình thường.
- Shell 3D xuất sẵn placeholder trong HTML; Three.js/WebGL chỉ được import khi frame vào viewport, không chạy trong lúc hero còn ở đầu trang.
- Trải nghiệm 3D tách sân khấu `100svh` khỏi đoạn cuộn dài thêm `112.5rem`. Sân khấu sticky trong section; canvas dịch chuyển dọc qua sân khấu và sản phẩm quay theo scroll. Một ScrollTrigger cung cấp chung tiến độ cho camera và các pha chữ; không có vòng render liên tục khi đứng yên.
- Framing 3D fit theo chiều ngang của bounds cụm sản phẩm trên đường orbit: từ 1920px trở lên chiếm khoảng 80% chiều rộng; từ 480px trở xuống là 120%, nội suy tuyến tính giữa hai mốc. Khoảng cách camera được tính tại 33 góc quay khi resize và nội suy theo scroll để giữ tỷ lệ ngang; chiều dọc được phép đi qua mép sân khấu, không ép toàn bộ model vừa chiều cao.
- Đáy của từng mesh sản phẩm được chiếu về mép dưới **canvas** ở mọi góc quay. Scroll dịch chuyển phần tử canvas bằng `translate` bên ngoài phép căn model; canvas có thể đi qua mép viewport, không khóa model vào đáy viewport. Không dùng các góc rỗng của bounding box toàn cụm để căn đáy. Sàn/bóng không quyết định điểm neo; căn đáy không làm thay đổi tỷ lệ ngang hoặc giới hạn ngân sách pixel.
- Canvas có chiều cao theo bounds chiếu của các mesh trên toàn đường quay, tối thiểu bằng sân khấu; không ép canvas bằng chiều cao viewport. FOV bù theo chiều cao canvas để giữ nguyên tỷ lệ ngang 80%–120%. Buffer được giới hạn theo ngân sách pixel cũ dù canvas CSS cao hơn sân khấu. Scroll đưa canvas từ dưới sân khấu lên trên; ở giữa, canvas có thể lớn hơn vùng nhìn thấy.
- Drawing buffer dùng DPR 1 và không vượt ngân sách pixel của cách tính chiều cao canvas trước đây (dùng `svh` ổn định làm tham chiếu); AO vẫn chạy ở nửa độ phân giải. Khung CSS đầy màn hình không bắt buộc buffer phải có cùng số pixel.

## Những nơi giữ viewport height có chủ đích

- `--stable-viewport-height` dùng `100svh` cho mốc cuộn. `--hero-viewport-height` trừ chiều cao header nằm trong luồng đầu trang để hero mở đầu vẫn vừa màn hình. `--content-viewport-height` chỉ trừ `--visible-header-height`, giảm khoản trừ về 0 khi header trượt ẩn. Các chặng Câu chuyện cuộn theo luồng và cao theo nội dung.

- Quy trình hợp tác trên `/cung-cap/` dùng `100vh` làm chiều cao tối thiểu và giữ nguyên mốc này khi header ẩn hoặc hiện. Khoảng trống theo chiều dọc phân bố quanh tiêu đề và các bước, với khoảng cách tối thiểu lớn hơn trên desktop.
- Sân khấu bản đồ/slideshow dùng `100lvh` để phủ cả vùng màn hình khi thanh trình duyệt thu lại; quãng intro/story vẫn tính bằng `svh`. Tổng chiều cao section chứa thêm đúng chiều cao sân khấu, và tiến độ ngang trừ chiều cao thực của slideshow. Chỉ vị trí chú thích theo `dvh` và safe area; không cho thanh trình duyệt thay đổi quãng cuộn. Cắt tràn ngang ở `html`, tránh lớp cắt bao ngoài sticky; sân khấu có lớp compositing riêng.
- Từ 48rem, ảnh chính trong `ProcessGallerySection` bám dưới phần header đang hiện và cao bằng `--content-viewport-height` trừ hai gutter. Khung gallery dành sẵn chiều cao tối đa để các section phía dưới giữ vị trí khi header trượt. Dưới breakpoint đó, ảnh cuộn tự nhiên với tỷ lệ 4:5. Ảnh sản phẩm, điều hướng FAQ, tóm tắt đơn hàng và khoảng cuộn tới anchor cũng dùng `--visible-header-height` làm khoảng cách với mép trên.
- Chữ mở đầu của trải nghiệm 3D nằm giữa sân khấu, chữ kết ở phía dưới. Hai pha dùng cùng tiến độ với camera, có khoảng nghỉ giữa lúc chữ đầu rời đi và chữ sau xuất hiện. Khi giảm chuyển động, nội dung trở về luồng tự nhiên và model đứng yên.
- Cảnh ba túi đang dùng ảnh và các lớp hạt. Ảnh vào sớm hơn trên desktop và muộn hơn 20% khoảng trống trên mobile. Cả hai trở về đáy sân khấu khi cuộn tới lớp chuyển sắc dưới đoạn chữ. Chiều cao sân khấu và mốc reveal chữ giữ nguyên.
- Overlay điều hướng/chuyển trang nằm ngoài luồng nội dung và phủ bằng `position: fixed; inset: 0`. Thanh mua hàng có thể bám vùng nhìn thấy hiện tại; nó không quyết định chiều cao các section.

## JavaScript và resize

- `RootLayout` cung cấp phần tử đo `100svh` có hook `data-scroll-viewport`, nằm ngoài luồng layout.
- Dùng `getScrollViewportHeight()` cho hình học animation để thống nhất với CSS; wordmark header mới căn giữa bằng CSS. Không dùng chiều cao động của thanh URL làm đầu vào cho hình học trang.
- Canvas chỉ resize khi kích thước container đổi. Giữ phép tính viewport động của thanh cuộn/keyboard vì đây là điều khiển UI, không phải hình học section.
- Vẫn xử lý resize thực, xoay máy, thay đổi kích thước nội dung và pageshow khi Back/Forward; không đóng băng viewport bằng một số pixel chụp duy nhất lúc tải trang.

## Xác minh

- `node scripts/check-style-references.mjs`
- `node scripts/check-editorial-preview.js <browser-snapshots.json>`
- `node scripts/check-viewport-layout.mjs <viewport-snapshots.json>`
- `node --experimental-strip-types scripts/check-coffee-framing.mjs` (Node 22; kiểm tra bounds GLB trên 27 kích thước và toàn bộ đường quay)
- `node scripts/check-coffee-scroll.mjs <coffee-scroll-snapshots.json>`

Bộ kiểm tra viewport xác minh tỷ lệ ảnh mobile, khung sticky desktop, kích thước canvas và vị trí nội dung khi giả lập `innerHeight` đổi nhưng `svh` giữ nguyên. Kiểm tra đó không thay thế thử thanh URL thật trên Chrome iOS/Android; cần test trên thiết bị thật sau khi triển khai.
