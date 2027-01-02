# Cấu trúc DOM và tên component, class

- Tên file component và export dùng PascalCase, mô tả chức năng: `SiteHeader`, `SiteFooter`, `CoffeeOriginSection`, `CoffeeProcessSlideshow`, `FeaturedProductsSection`, `ContactForm`.
- CSS riêng đặt trong `<Component>.module.css`; class dùng camelCase và mô tả vai trò trong component (`logo`, `mobilePanel`, `slideTrack`, `locationLabel`). Không cần lặp tên component trong mỗi class vì CSS Modules đã tạo scope.
- CSS của route có thể dùng tên trang trong tên module, ví dụ `HomePage.module.css`. Dùng tên theo vai trò như `journeyHeader`, `stickyPhoto`, `productGrid`. CSS Modules thêm phần định danh khi build, còn tên vai trò vẫn đọc được ở cuối class trong DevTools.
- `globals.css` chỉ giữ Tailwind, theme token và các quy tắc nền cho tài liệu.
- Lexend Deca là font mặc định với độ đậm 300. Quy tắc base trong `globals.css` áp Cormorant cho `h1` và `h2`. CSS của hai component Trang chủ áp cùng font cho nhãn và tiêu đề khối Quy trình, cùng câu thơ trong cảnh túi cà phê.
- Các liên kết điều hướng chính `.navLink` trong menu bên trái dùng Cormorant.
- Footer dùng độ đậm mặc định 400. Nhãn các cột dùng Lexend Deca. Liên kết ở cột Khám phá và tiêu đề tư vấn dùng Cormorant.
- Tiêu đề trang, tiêu đề khối, tên sản phẩm và nhãn dùng thang cỡ chữ khai báo trong `globals.css`. Tên sản phẩm trong các thẻ dùng Cormorant. Chữ phụ dùng màu `--muted-foreground`, ảnh sản phẩm và khung tổng đơn dùng `--surface`.
- Dùng `--price-color` cho giá bán của mỗi thẻ và giá trên trang chi tiết ở mọi kích thước màn hình. Trong bảng có nhiều khoản tiền, chỉ tô đỏ giá trị tổng cuối cùng. Giỏ hàng hiển thị tạm tính của toàn bộ sản phẩm trong giỏ.
- Các khối toàn trang dùng `--content-frame` để trải ngang trong lề `--page-gutter`. Đoạn văn và biểu mẫu có giới hạn riêng theo chiều rộng đọc. Lưới thẻ sản phẩm dùng `product-grid`, hai cột ở mobile/tablet và bốn cột từ `56rem`. Checkout dùng hai cột cho form và tóm tắt đơn từ `56rem`. Các trường nhập giữ một cột dưới `36rem` để đủ chỗ cho tên địa chỉ.
- Dùng utility `body-copy` cho đoạn nội dung nhiều dòng. Kiểu chữ lấy từ phần Hành trình, căn đầu dòng, giãn dòng `1.7` và giới hạn cột chữ ở `31rem`. Dùng class theo vai trò của component cho bố cục và khoảng cách quanh đoạn.
- Trong cùng component, selector JS dùng `styles.<name>` hoặc ref. Quan hệ giữa component, hook kiểm tra và phần tử SplitText dùng `data-*` có ý nghĩa, không phụ thuộc tên CSS đã hash.
- Trạng thái giao diện ưu tiên thuộc tính có sẵn (`aria-hidden`, `aria-expanded`); hook animation riêng như `data-title-visible` chỉ dùng khi cần.
- Giữ class do thư viện tạo khi tích hợp yêu cầu, ví dụ `.pin-spacer` của GSAP. Không coi các selector đó là CSS thừa chỉ vì không có JSX khai báo.

## Quy ước DOM

- Layout chung sở hữu một `main`. Bên trong, mỗi khối nội dung độc lập dùng `section` và heading đúng cấp. `aria-labelledby` trỏ đến heading thật khi cần đặt tên cho vùng. Dùng `header` cho phần mở đầu của section và `ul`/`li` cho nhóm thẻ lặp lại.
- Dùng `div` khi phần tử có nhiệm vụ cụ thể như tạo grid, giữ ảnh sticky, cắt ảnh hoặc làm lớp chạy parallax. Đặt tên theo nhiệm vụ đó như `galleryGrid`, `stickyPhoto` hoặc `heroBackdrop`. Lớp phủ trang trí có thể nằm trong CSS bằng pseudo-element.
- Phần tử có nhiều utility cùng tạo một bố cục dùng class theo vai trò trong CSS Module của component. Ví dụ `productGrid` giữ số cột và khoảng cách theo breakpoint, `productMedia` giữ khung ảnh. Utility ngắn vẫn phù hợp cho điều chỉnh cục bộ.
- Gắn `data-page` ở khung trang và `data-section` ở các khối chính cần nhận diện ổn định trong DevTools hoặc kiểm thử. Dùng tên nội dung ở dạng `kebab-case`. Giữ các hook đã có hành vi riêng, như `data-process-feature` trên khung ảnh sticky.

Trang chủ là mẫu áp dụng. Cây dưới đây lược các phần tử bên trong từng khối để thấy thứ tự và lớp bọc chịu trách nhiệm bố cục.

```text
main
└─ div [data-page="home"] pageFrame
   ├─ section [data-section="hero"] heroSection
   └─ div pageContent
      ├─ div [data-section="benefits"] benefitsBar
      └─ div sectionStack
         ├─ div editorialOpening
         │  ├─ section [data-section="coffee-intro"] introLayout
         │  └─ section [data-section="coffee-journey"]
         ├─ section [data-section="coffee-processing"] processingSection
         └─ section [data-section="featured-coffee"] featuredCoffee
            └─ div productShelf
               └─ ul productGrid → li productCard
```

Các tên có thể tìm trong DevTools là `data-page="home"`, `data-section="coffee-processing"` và phần tên class như `stickyPhoto`. `sectionStack` tạo nhịp dọc cho các khối. `editorialOpening` áp typography chung cho phần giới thiệu và hành trình. `pageContent` giữ nội dung phía trên phần media phủ của hero.

## Kiểm tra

Chạy `pnpm test:styles` hoặc `node scripts/check-style-references.mjs` để kiểm tra CSS Module bị thiếu import, tham chiếu class không tồn tại và local class không có nơi sử dụng. Script đọc AST TypeScript và selector CSS, bao gồm class được truyền cho GSAP qua `styles.<name>`.

Kiểm tra này yêu cầu truy cập class bằng `styles.name`; nếu bổ sung cách truy cập động bằng `styles[key]`, cần cập nhật kiểm tra tương ứng. Nó không kết luận một khai báo CSS là thừa do cascade hay tương đương thị giác; các trường hợp đó cần xem code và kiểm tra trình duyệt.

`scripts/check-editorial-preview.js` kiểm tra đầu ra trên trình duyệt qua các hook `data-*`, bao gồm text mask đã mở sau reveal, bố cục và reduced motion.

## Đã loại bỏ trong lần rà soát 03/11/2026

- Class hook `s-link-border`, các class reveal global và các selector test dựa vào một phần tên class đã hash.
- CSS không còn nơi dùng: `hero-video`, `hero-overlay`, `hero-content`, hero của trang sản phẩm/câu chuyện cũ, `home-reveal`, `home-model-copy`, `site-header__mobile-cta`, `productsLink`, `line` cũ của CoffeeBagExperience và button cũ của trang sản phẩm.
- Các khai báo reduced-motion lặp lại giá trị nền của slideshow; token `--black`, `--container` không còn được dùng và khai báo grid trên body không có grid layout.
- Placeholder `HeroContent` không có caller; phần featured products được chuyển từ barrel sang file riêng.
