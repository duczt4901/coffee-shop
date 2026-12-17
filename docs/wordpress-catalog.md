# Catalog WooCommerce ở bước build

## Luồng dữ liệu

`pnpm sync:cms` dùng `scripts/generate-products.mjs` để tạo dữ liệu catalog. Next đọc dữ liệu đã đồng bộ:

1. Đọc toàn bộ trang của Store API `/wc/store/v1/products`, sắp xếp theo thứ tự sản phẩm trong WooCommerce. Với sản phẩm có biến thể, đọc giá và trạng thái từng biến thể bằng `type=variation` và `parent[]`, rồi ghép theo ID đã khai báo trên sản phẩm cha.
2. Kiểm tra schema, VND/đơn vị tiền tệ, slug, thuộc tính bắt buộc, ID/slug trùng và tổng phân trang.
3. Tải ảnh đại diện, ảnh bộ sưu tập và ảnh chèn trong mô tả từ cùng origin WordPress, kiểm tra định dạng/kích thước và lưu vào `public/images/products/wp-{id}-{hash}.{extension}`.
4. Chỉ khi tất cả sản phẩm/ảnh hợp lệ mới thay snapshot `src/data/products.ts`. File này được sinh tự động; sửa nội dung ở WooCommerce.
5. Next xuất trang chủ, danh sách, chi tiết và sitemap. Giỏ hàng và Worker COD cùng import snapshot này. Chỉ khi gửi đơn, Worker gọi bộ nối WordPress để đối chiếu catalog hiện tại và lưu đơn WooCommerce. Script ảnh hiện có tạo thumbnail responsive và blur preview cho ảnh mirror.

HTML có sẵn tên, giá, mô tả và đường dẫn ảnh nội bộ. Browser tải HTML, JS và ảnh từ Cloudflare. Endpoint/catalog client chỉ nằm trong công cụ build, không nằm trong browser bundle.

Client WordPress dùng fetch cache tương thích static export, với query key mới cho mỗi tiến trình build để Next không tái sử dụng dữ liệu CMS cũ từ lần build trước.

## Cấu hình

Mặc định dùng endpoint đã xác minh:

```text
https://lavuon.cu.ma/index.php/wp-json/
```

Có thể đổi bằng `WOOCOMMERCE_API_BASE_URL` trong `.env.local` hoặc biến môi trường build của Cloudflare Workers Builds. Hỗ trợ cả dạng `https://host/?rest_route=/`. Không cần API key cho Store API công khai. `WORDPRESS_API_BASE_URL` dành riêng cho blog và vẫn tùy chọn; cấu hình catalog không tự bật blog.

```bash
pnpm sync:cms       # làm mới dữ liệu, ảnh và snapshot dùng khi phát hành
pnpm dev           # đồng bộ catalog/ảnh rồi khởi động Next dev
pnpm build         # xuất out/ từ dữ liệu đã xác minh
pnpm check:static
```

Không bỏ qua bước sync bằng cách gọi `next build` trực tiếp. Ảnh `wp-*` là build artifacts được gitignore, phải được tải lại trên checkout sạch. Snapshot được giữ trong Git để typecheck và test không phụ thuộc mạng. Không dùng snapshot cũ như fallback nếu build đã bắt đầu đồng bộ và WordPress lỗi.

Cloudflare phải deploy cả `out/` và Worker từ cùng lần build để dữ liệu hiển thị và tính tiền khớp nhau. Khi cấu hình Build command, dùng `pnpm build`; lệnh `pnpm deploy` của repo cũng build trước khi deploy.

## Nhập sản phẩm trong WooCommerce

Hỗ trợ **Simple product** có một khối lượng và **Variable product** có nhiều khối lượng. Sản phẩm phải công khai, không đặt mật khẩu, dùng giá VND nguyên đồng, có ảnh và ít nhất một danh mục. Danh mục đầu tiên dùng làm loại cà phê trên giao diện. Giữ slug của sản phẩm cha để giữ URL và vị trí trong danh sách.

| Trường | Nguồn WooCommerce |
|---|---|
| Tên, slug | Tên và permalink sản phẩm |
| Giá | Giá hiện tại của sản phẩm đơn hoặc biến thể, gồm giá sale đang có hiệu lực tại lúc build. Thẻ danh mục hiển thị giá và khối lượng của lựa chọn mặc định mua được. |
| Mô tả SEO | Mô tả ngắn |
| Mô tả cột trái trên trang chi tiết | Mô tả sản phẩm chính. Hỗ trợ đoạn văn, tiêu đề, danh sách, liên kết, ảnh Media Library và chú thích ảnh. Bản build lọc HTML và lưu ảnh nội bộ cùng website. |
| Ảnh | Ảnh sản phẩm chính và bộ ảnh từ WooCommerce, kèm alt đã lưu trong Media Library. Ảnh được lưu cùng bản build. |
| Khối lượng | Thuộc tính `Khối lượng` của sản phẩm đơn hoặc từng biến thể của sản phẩm cha |
| Xuất xứ | Thuộc tính `Xuất xứ` |
| Sơ chế | Thuộc tính `Sơ chế` |
| Giống | Thuộc tính `Giống` |
| Độ cao | Thuộc tính `Độ cao` |
| Mức rang | Thuộc tính `Mức rang` |
| Màu nền | Thuộc tính `Màu nền`, mã hex 6 ký tự như `#c85b3c` |
| Badge tùy chọn | Thuộc tính `Nhãn`, ví dụ `BEST SELLER` |

Các thuộc tính trên phải bật **Visible on the product page** để Store API trả về. Đã bật cho bốn sản phẩm ngày 18/11/2026, gồm màu nền và nhãn. Đây là dữ liệu public.

Khi thêm khối lượng cho một trong bốn sản phẩm, mở chính sản phẩm đó tại **WooCommerce → Products**, chuyển **Product data** sang **Variable product**, rồi đánh dấu **Used for variations** cho thuộc tính **Khối lượng**. Tạo một biến thể cho mỗi giá trị khối lượng cụ thể và nhập giá, tình trạng bán hoặc tồn kho của biến thể. Giữ các thuộc tính xuất xứ, sơ chế và mức rang ở sản phẩm cha. Website dùng lựa chọn mặc định trong WooCommerce nếu còn bán, hoặc lấy biến thể mua được đầu tiên theo thứ tự WooCommerce.

Catalog lưu `id` WooCommerce vào `wooId` để Worker tra cứu cha trực tiếp qua REST v3. Giỏ hàng và đơn COD phân biệt các khối lượng bằng cùng slug sản phẩm cha và `variationId`. Giỏ của sản phẩm đơn tiếp tục dùng slug. Nếu một sản phẩm đơn được chuyển thành sản phẩm có biến thể, khách cần chọn lại khối lượng của dòng cũ vì dòng đó chưa lưu `variationId`.

## Hành vi và giới hạn

- Sau khi sửa sản phẩm, giá, ảnh hoặc tồn kho, chạy `pnpm sync:cms` và đưa snapshot mới vào bản phát hành.
- Giá, giá sale và trạng thái bán được lấy tại lúc đồng bộ. Sale theo lịch hoặc tồn kho thay đổi không tự phản ánh trên website đang chạy.
- Sản phẩm hết hàng/không mua được vẫn có trang, nhưng nút mua bị khóa, giỏ bỏ dòng không còn mua được và Worker từ chối đặt hàng khi kiểm tra lại Woo REST v3.
- Lệnh đồng bộ dừng khi CMS lỗi, thiếu phân trang, catalog rỗng, dữ liệu không hợp lệ hoặc tải ảnh lỗi. Bản snapshot đã đồng bộ vẫn có thể được dùng cho lần build sau. Catalog rỗng cần kiểm tra quyền/visibility hoặc chủ động đổi chính sách này nếu cửa hàng thực sự đóng toàn bộ sản phẩm.
- Ảnh hỗ trợ JPEG/PNG/WebP, cùng origin CMS, tối đa 10 MB và 40 triệu pixel. Không theo redirect ảnh.
- Bước build chỉ đọc catalog công khai. Cấu hình Woo REST v3 trong Worker và kiểm tra email giao dịch theo [hướng dẫn COD](cod-checkout.md) trước khi nhận đơn.

## Kiểm tra

- `pnpm test:products`: phân trang, text/HTML an toàn, ảnh mirror, cập nhật giá giữa hai build, tồn kho, giữ snapshot cũ khi lỗi và tính giá riêng từng khối lượng trong giỏ và checkout. Xem thêm `pnpm test:commerce` cho Worker.
- `pnpm test:cms-export` dùng API fixture cục bộ và xuất HTML trong bản sao tách biệt ở `output/`. Thư mục `out/` của dự án được giữ nguyên.
- `pnpm check:static`: có trang/ảnh của từng sản phẩm, sitemap đúng domain và không đưa code Store API/biến cấu hình catalog vào browser bundle.

Giao thức tham khảo: [Products Store API](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/products/).

## Quy cách bán hàng khi còn tab cũ

Giữ một mã biến thể cho một khối lượng. Tạo biến thể mới khi đổi quy cách và ngừng bán mã cũ. Không tái sử dụng slug của sản phẩm đơn cho quy cách khác. Đồng bộ lại snapshot và phát hành Worker cùng storefront. Với sản phẩm có biến thể, checkout đối chiếu nhãn Khối lượng của tab với thuộc tính WooCommerce qua REST v3 trước khi ghi. Với sản phẩm đơn, người quản trị chịu trách nhiệm giữ ổn định quy cách theo slug.
