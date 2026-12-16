# Đọc code La Vườn Coffee từ trang chủ đến đơn COD

**Nếu có 15 phút**, mở [trang chủ](../src/app/page.tsx), tìm `about_cta_2`, rồi thử bài giỏ hàng ở mục 4. Hai thao tác này cho thấy dữ liệu đến từ đâu và cách một lần bấm nút thay đổi trạng thái.

**Nếu có một buổi**, đọc theo thứ tự dưới đây. Trong VS Code, dùng F12 để đi tới định nghĩa và Shift+F12 để tìm nơi gọi. Theo [tsconfig.json](../tsconfig.json), `@/lib/commerce` là `src/lib/commerce.ts`. Các đường dẫn trong lệnh tính từ thư mục gốc repo.

## 1. Phân biệt lúc build, lúc xem trang và lúc ghi đơn

```mermaid
flowchart LR
    WP["WordPress · ACF, Yoast"] --> G["prepare-cms.mjs"]
    Woo["WooCommerce · sản phẩm"] --> G
    S["Snapshot cục bộ"] --> G
    G --> D["src/data và public"]
    D --> N["Next build"]
    N --> O["out/ trên Cloudflare"]
    O --> B["Trình duyệt"]
    B <--> L["localStorage · giỏ"]
    B -->|"GET cấu hình, POST đơn"| W["Cloudflare Worker"]
    D -->|"catalog khi đóng gói Worker"| W
    W <--> K["KV · chính sách, địa chỉ"]
    W --> P["Plugin COD trong WordPress"]
    P --> U["Đơn WooCommerce"]
```

- **Khi build**, Node đọc CMS hoặc bản chụp dữ liệu (snapshot), sinh các module TypeScript và media. Next.js App Router dùng chúng để xuất HTML, CSS và JavaScript tĩnh. [next.config.ts](../next.config.ts) bật `output: "export"` ở production.
- **Khi xem trang**, trình duyệt nhận nội dung tĩnh. React gắn tương tác cho các Client Component như bộ chọn khối lượng. Mở một trang sản phẩm đã xuất không cần hỏi WooCommerce giá mới mỗi lần.
- **Khi đặt hàng**, trình duyệt gọi API của Worker. Worker dùng catalog lúc đóng gói để lập báo giá. Plugin PHP đối chiếu dữ liệu WooCommerce hiện tại trước khi lưu. Vì vậy khách có thể thấy trang sản phẩm bình thường trong lúc API nhận đơn chưa sẵn sàng.

### Chạy trên máy bằng PowerShell

Repo yêu cầu Node ≥ 22.12 và pnpm 10.14.0. Nếu mới clone, chạy `pnpm install --frozen-lockfile`. Kiểm tra bằng `Test-Path .\wordpress\storefront-snapshot.json.gz`. Nếu trả về `False`, cần lấy bản snapshot cùng nguồn CMS hoặc chạy `pnpm sync:cms` khi có kết nối tới CMS để sinh bản mới. Lệnh đồng bộ cập nhật cả file dữ liệu và media trên máy.

Khi đã có snapshot, chạy trong terminal thứ nhất

```powershell
$env:CMS_BUILD_SOURCE = "snapshot"
pnpm dev
```

Mở địa chỉ Next in ra, thường là `http://localhost:3000/`. Chế độ này khôi phục dữ liệu storefront đã lưu, có thể ghi lại các file sinh tự động. Blog dùng cấu hình riêng. Khi muốn quay về mặc định, dừng dev và chạy `Remove-Item Env:CMS_BUILD_SOURCE` trong cùng terminal.

Muốn xem API, chạy `pnpm dev:api` trong terminal thứ hai. Next dev chuyển `/api/*` tới `127.0.0.1:8787`. Nếu Worker chưa chạy, xem lỗi kết nối ở terminal Next. Nếu Worker trả 503, kiểm tra cấu hình theo [.dev.vars.example](../.dev.vars.example) và [tài liệu COD](cod-checkout.md). Chỉ trỏ tới WooCommerce thử nghiệm khi thực hành gửi đơn. Bài ở mục 4 chạy độc lập với cả hai server.

## 2. Lần theo một chữ trên trang chủ

Mở [layout.tsx](../src/app/layout.tsx) và tìm `{children}`. Đây là chỗ route hiện tại được chèn vào khung chung. Cây rút gọn:

```text
ToastProvider
└─ SmoothScroll
   └─ TransitionProvider
      ├─ div[data-site-content]
      │  ├─ SiteHeader
      │  ├─ main → EditorialReveal → children
      │  ├─ SiteFooter
      │  └─ PageScrollbar
      └─ CartDrawer
```

Vào [page.tsx](../src/app/page.tsx). Đọc phần `return` từ trên xuống để biết thứ tự các khối. Nhìn hai dòng đặt cạnh nhau trong `heroContent`:

```tsx
<BrandIntro heading headingId={titleId} slogan={homeContent.hero_slogan} />
<Button href="/san-pham/" className={styles.heroCatalogue}>{aboutContent.about_cta_2}</Button>
```

Slogan lấy từ Trang chủ (Page 24). Nhãn “Khám phá cà phê” dùng lại trường của Về chúng tôi (Page 28). Đích đến nằm ngay trong JSX. Kiểu nút chung nằm ở [Button](../src/components/ui/Button.tsx), vị trí riêng ở [HomePage.module.css](../src/app/HomePage.module.css).

**Thử tìm mọi nơi dùng chung nhãn** trước khi sửa:

```powershell
rg -n 'about_cta_2|hero_slogan' src wordpress/page-fields.json
```

Lần ngược từ [page-content.ts](../src/data/page-content.ts) tới [generate-pages.mjs](../scripts/generate-pages.mjs), tìm `fieldValue` và `exports.push`, rồi xem [page-fields.json](../wordpress/page-fields.json). Sửa giá trị trong ACF sẽ ảnh hưởng các nơi cùng dùng key sau lần đồng bộ và triển khai tiếp theo. Nếu chỉ muốn đổi riêng nút trang chủ, cần cân nhắc tách key.

### Theo từng địa chỉ

| URL | File bắt đầu | Nên theo tiếp |
| --- | --- | --- |
| `/` | [HomePage](../src/app/page.tsx) | [HomeOpeningSections](../src/app/HomeOpeningSections.tsx) dùng cả dữ liệu Home và About |
| `/ve-chung-toi/` và `/cau-chuyen/` | [About](../src/app/ve-chung-toi/page.tsx) · [Story](../src/app/cau-chuyen/page.tsx) | [EditorialHero](../src/app/ve-chung-toi/EditorialHero.tsx) xuất cả các thành phần dùng chung |
| `/san-pham/` | [ProductsPage](../src/app/san-pham/page.tsx) | `products.map` → [ProductCard](../src/components/commerce/ProductCard.tsx) |
| `/san-pham/<slug>/` | [ProductPage](../src/app/san-pham/%5Bslug%5D/page.tsx) | `generateStaticParams` liệt kê slug khi build, `getProduct` lấy dữ liệu |
| `/thanh-toan/` | [Page](../src/app/thanh-toan/page.tsx) | [CheckoutPage](../src/components/commerce/CheckoutPage.tsx) đọc giỏ và query. `/gio-hang/` chuyển hướng về đây |
| `/cung-cap/` và `/lien-he/` | [WholesaleCatalogue](../src/app/cung-cap/WholesaleCatalogue.tsx) · [Contact](../src/app/lien-he/page.tsx) | Tìm `?hat=` và theo sang form ở footer |
| `/faq/` | [FaqContent](../src/app/faq/FaqContent.tsx) | Tìm `categories`, `hash`, `FaqItem` để hiểu điều hướng và đóng mở |
| `/bai-viet/` | [Route blog](../src/app/bai-viet/%5B%5B...slug%5D%5D/page.tsx) | [wordpress-blog.ts](../src/lib/wordpress-blog.ts) lấy bài và chuyên mục khi bật blog |

## 3. Đọc đường đi của dữ liệu CMS

Bắt đầu bằng script `dev` và `build` trong [package.json](../package.json). Mở [prepare-cms.mjs](../scripts/prepare-cms.mjs) tại `prepareCms`. Đọc các nhánh theo thứ tự `snapshot` → `live` → `auto`.

| Chế độ | Hành vi |
| --- | --- |
| `snapshot` | Đọc `wordpress/storefront-snapshot.json.gz`, kiểm tra nguồn, ID trang và checksum media, rồi phục hồi file. Mặc định khi `WORKERS_CI=1` và chưa chỉ định chế độ. |
| `live` | Đọc WooCommerce và WordPress vào thư mục tạm, chỉ đưa dữ liệu ra repo sau khi cả hai thành công. `pnpm sync:cms` ép chạy chế độ này. |
| `auto` | Mặc định local. Thử live, dùng snapshot khi gặp lỗi thuộc nhóm `availabilityError`. Lỗi schema hoặc dữ liệu không hợp lệ vẫn có thể dừng build. |

**Bẫy khi cập nhật nội dung** — nếu build dùng snapshot cũ thì chỉ bấm build lại vẫn ra dữ liệu cũ. Kiểm tra log `Using WordPress snapshot from ...` hoặc `WordPress storefront snapshot verified.` và xác định snapshot nào được đưa vào bản build.

| Cần tìm | Nguồn và nơi biến đổi | Nơi đọc kết quả |
| --- | --- | --- |
| Chữ, SEO trang | ACF, Yoast → [generate-pages](../scripts/generate-pages.mjs) | [page-content.ts](../src/data/page-content.ts) |
| Ảnh, video, alt | [Manifest ảnh](../wordpress/page-image-fields.json), [video](../wordpress/page-video-fields.json) → generate-pages | [page-images.ts](../src/data/page-images.ts), media trong `public/` |
| Giá, slug, biến thể | WooCommerce → [generate-products](../scripts/generate-products.mjs) · [schema](../src/schemas/product.ts) | [products.ts](../src/data/products.ts) |
| Menu, tên site | [Site settings](../wordpress/lavuon-site-settings/lavuon-site-settings.php) → `siteContent` kết hợp [db.json](../src/data/db.json) | [site-config.ts](../src/lib/site-config.ts) → [database.ts](../src/lib/database.ts) kiểm tra bằng Zod |
| Thông tin liên hệ | `siteContent` → [contact.ts](../src/data/contact.ts) | Footer và trang liên hệ có lọc một số giá trị mẫu |

Các file có dòng `Generated by` có thể bị ghi đè. Khi sửa nội dung hiển thị, ghi trang nguồn, key, vị trí và thay đổi vào [hướng dẫn WordPress](wordpress-pages.md). Khi thay schema, cập nhật manifest, chạy `pnpm export:fields`, kiểm tra JSON ACF và khả năng build với dữ liệu cũ. Xem thêm [catalog](wordpress-catalog.md) và [quy ước DOM/CSS](component-naming.md).

Hai biến dễ lẫn trong [.env.example](../.env.example) là `WOOCOMMERCE_API_BASE_URL` dùng cho cả catalog và Pages, còn `WORDPRESS_API_BASE_URL` bật blog riêng.

## 4. Thực hành với một giỏ có 3 gói, chỉ mua 2

Trong [products.ts](../src/data/products.ts), tìm `"id": 425`. Với dữ liệu minh họa lúc viết hướng dẫn, đây là biến thể Robusta 500 g, giá 219.000 ₫. Phân biệt **slug của sản phẩm cha** và **ID biến thể**. Một sản phẩm khác có thể chứa `500g` ngay trong slug.

**Đọc trước khi chạy** — mở [commerce.ts](../src/lib/commerce.ts) cạnh [useCart.ts](../src/components/commerce/useCart.ts). File đầu có các hàm xử lý dữ liệu độc lập với React. File sau kết nối chúng với trình duyệt.

1. [ProductPurchase](../src/components/commerce/ProductPurchase.tsx) truyền lựa chọn sang [PurchaseDialog](../src/components/commerce/PurchaseDialog.tsx). Đặt breakpoint ở `cart.add` trong `submit`. Cả “Thêm vào giỏ hàng” và “Mua ngay” đều đi qua đây. `exact: true` yêu cầu thêm đủ số lượng.
2. Trong `useCart.add`, theo `readCart` → `cartItemKey` → `write`. Giỏ lưu `slug`, `variationId` nếu có và `quantity`. `readCart` loại dòng không mua được, gộp các dòng cùng khóa, giới hạn 99 gói mỗi khóa. `getCartLines` ghép giá từ catalog.
3. `useSyncExternalStore` giúp nhiều component cùng nhận thay đổi. `write` thông báo cho tab hiện tại, sự kiện `storage` đồng bộ giữa các tab. Nếu localStorage lỗi, hook còn bản trong bộ nhớ. `ready` phân biệt lúc chưa đọc giỏ với giỏ thực sự rỗng.
4. [CartDrawer](../src/components/commerce/CartDrawer.tsx) giữ các khóa bị bỏ chọn trong `excluded`. “Mua ngay” đi thẳng tới checkout với số lượng vừa thêm. Cả hai dùng `getCheckoutHref` để tạo URL.
5. [CheckoutPage](../src/components/commerce/CheckoutPage.tsx) đọc `getAll("item")`. `getCheckoutItems` lấy phần giao giữa yêu cầu và giỏ thật. Không có `item` thì lấy cả giỏ. Có `item` nhưng không khớp thì có thể nhận danh sách rỗng.

### Chạy code thật mà không gửi request

Trong PowerShell, chạy cả khối dưới đây. [test-commerce.cjs](../scripts/test-commerce.cjs) biên dịch TypeScript vào `.next/commerce-tests/`. Ví dụ dùng chính các module vừa biên dịch, nên chạy lại test nếu vừa sửa code hoặc catalog.

```powershell
pnpm test:commerce
@'
const c = require("./.next/commerce-tests/src/lib/commerce.js");
const { priceOrder } = require("./.next/commerce-tests/src/lib/orders.js");
const bag = { slug: "trung-toan-coffee-robusta", variationId: 425, quantity: 2 };
const cart = c.readCart(JSON.stringify([bag, { ...bag, quantity: 1 }]));
const href = c.getCheckoutHref([bag]);
const requested = new URL(href, "http://localhost").searchParams.getAll("item");
const items = c.getCheckoutItems(cart, requested);
console.log({ cart, href, items, subtotal: priceOrder(items).subtotal });
'@ | node
```

Kết quả mong đợi với snapshot ở trên là `cart[0].quantity = 3`, `items[0].quantity = 2` và `subtotal = 438000`. Giá này chưa gồm phí vận chuyển. Giá trị `item` sau giải mã là `trung-toan-coffee-robusta~425:2`.

**Thử đổi một dòng** thành `const href = c.getCheckoutHref([{ ...bag, quantity: 8 }]);`. Bạn dự đoán tổng tiền trước khi chạy lại. Giỏ chỉ có 3 gói, nên `Math.min` trong `getCheckoutItems` giới hạn ở 3, tổng 657.000 ₫. Nếu dữ liệu minh họa đã đổi, chọn một biến thể có `available: true` và tính lại theo giá của nó.

Trên trình duyệt, sau khi thêm hàng, đọc giỏ qua Console bằng `JSON.parse(localStorage.getItem("coffee-shop-cart-v1") ?? "[]")`. So sánh với query trên thanh địa chỉ. Đổi lựa chọn trong giỏ và quan sát hai giá trị thay đổi độc lập.

## 5. Theo một lần gửi đơn tới WooCommerce

Đặt [OrderForm.tsx](../src/components/commerce/OrderForm.tsx) và [worker/index.ts](../worker/index.ts) cạnh nhau. Bắt đầu từ `useOrder`, sau đó tìm từng đường dẫn API ở cả hai phía.

| Bước | Hàm cần đọc | Việc diễn ra |
| --- | --- | --- |
| 1. Lấy chính sách | [loadCheckoutConfig và getShipping](../src/lib/checkout-config.ts) → `handleCheckoutConfig` | `GET /api/checkout-config` trả trạng thái mở bán, phí, ngưỡng miễn phí và site key Turnstile. Phí `0` là miễn phí, `null` là chờ xác nhận. |
| 2. Gửi form | `useOrder.submit` → [runCheckoutTurnstile](../src/lib/checkout-turnstile.ts) → [startAttempt](../src/lib/checkout-attempt.ts) | Khóa giữa các tab, xác minh, kiểm tra lại giỏ và lưu mã trước khi POST. Gửi `checkoutId`, `quotedShippingFee`, `quotedUnitPrices`, `quotedSizeLabels` và token cùng dữ liệu qua `POST /api/orders`. |
| 3. Kiểm tra | [protectCheckout](../worker/checkout-protection.ts) → `handleOrder` → [orderSchema](../src/lib/orders.ts) | Worker kiểm tra nguồn, kiểu và kích thước body, dữ liệu Zod và kết quả xác minh Turnstile. |
| 4. Tính giá | [submitWooCommerceOrder](../worker/woocommerce-order.ts) → [priceOrder](../src/lib/orders.ts) | Worker lập báo giá bằng catalog và gửi kèm hash nội dung sang WordPress. Nếu không lập được giá, plugin vẫn có cơ hội trả lại biên nhận cũ. |
| 5. Ghi đơn | [Plugin PHP](../wordpress/lavuon-cod-orders/lavuon-cod-orders.php) → `create_order` → `prepare_order` | Tìm yêu cầu cũ, đối chiếu biến thể, giá, tồn kho, phí và lưu đơn COD trong giao dịch. Action Scheduler gọi `finalize_orders` để chuyển đơn phù hợp từ `pending` sang `on-hold`. |
| 6. Trả kết quả | `setReceipt` → `onOrdered` → `cart.removeOrdered` | Chỉ trừ số lượng đã đặt khi nhận thành công. Với ví dụ trên, nếu giỏ giữ nguyên trong lúc gửi thì còn 1 gói. |

### Ba tình huống đáng đọc kỹ

- **Vì sao sửa giỏ mà vẫn còn địa chỉ?** Trong `CheckoutPage`, `OrderForm` vẫn nằm trong cây React với `hidden={noItems}` khi giỏ tạm rỗng sau khi đã tải. Thay đổi lựa chọn đặt lại lỗi và biên nhận. Rời trang hoặc tải lại có thể mất bản nháp. Xem thêm [ShippingAddressFields](../src/components/commerce/ShippingAddressFields.tsx).
- **Phí đổi trong lúc nhập** — tìm `shipping_changed`. Plugin trả 409, Worker chuyển cấu hình mới về, form cập nhật phí để khách kiểm tra và gửi lại. Giá sản phẩm đổi cũng có thể trả 409, nhưng thông báo và cách xử lý khác.
- **Mất kết nối sau khi đã ghi đơn** — trong 24 giờ, cùng nội dung chuẩn hóa dùng lại `checkoutId` qua IndexedDB kể cả sau reload. Báo giá tách khỏi `requestHash`. Plugin trả 200 với biên nhận gốc, 201 khi tạo mới và 409 nếu dùng lại ID cho nội dung khác. Nếu chưa rõ kết quả, đổi nội dung hoặc hết hạn sẽ yêu cầu đối soát. Đọc ca `late-original` trong [kiểm thử Chrome](../system-review/tools/checkout.mjs) để thấy vì sao 409 khi thử lại vẫn phải giữ mã cũ.

**Bài tự kiểm** — tìm `requestHash` trong Worker rồi tìm `request_hash` trong PHP. Xem tại sao nhánh trả biên nhận cũ chạy trước khi kiểm tra chính sách bán hàng mới. Đọc [tests/commerce.test.ts](../tests/commerce.test.ts) để xem các tình huống API được mô phỏng.

## 6. Đọc các chức năng còn lại theo hành vi

### Báo giá và liên hệ

Từ `/cung-cap/`, [WholesaleCatalogue](../src/app/cung-cap/WholesaleCatalogue.tsx) tạo đường dẫn `/lien-he/?hat=robusta#footer-consultation-title`. Phần hash đưa khách tới [SiteFooter](../src/components/layout/SiteFooter.tsx). [ContactForm](../src/components/ui/ContactForm.tsx) lấy loại hạt từ `hat` cho bản nháp Zalo. Khi `NEXT_PUBLIC_CONTACT_ENDPOINT` là URL HTTPS hợp lệ, form gửi POST với `name` và `contactInfo` theo [hợp đồng liên hệ](integrations.md).

### Chuyển trang, video và chuyển động khi cuộn

- **Trang vừa mở** — [layout](../src/app/layout.tsx) nạp `/scripts/page-reveal.js` do [generate-page-reveal](../scripts/generate-page-reveal.mjs) tạo. Đọc [page-reveal-runtime](../src/lib/page-reveal-runtime.ts) và [TransitionProvider](../src/providers/TransitionProvider.tsx) khi gặp lớp phủ chuyển trang.
- **Cuộn trang** — [SmoothScroll](../src/providers/SmoothScroll.tsx) kiểm tra trạng thái reveal, khóa cuộn và tùy chọn giảm chuyển động trước khi tải Lenis. Hiệu ứng chữ nằm ở [EditorialReveal](../src/components/ui/EditorialReveal.tsx) và [runtime](../src/components/ui/editorial-reveal-runtime.ts).
- **Video trang chủ** — tìm `updatePlayback` trong [HomeImmersivePage](../src/components/sections/home-page/HomeImmersivePage.tsx). Đối chiếu yêu cầu phát của người xem, vị trí video, trạng thái tab và tùy chọn giảm chuyển động.
- **Túi cà phê** — [CoffeeBagExperience](../src/components/experience/CoffeeBagExperience.tsx) dựng [CoffeeParallaxScene](../src/components/experience/CoffeeParallaxScene.tsx) bằng ảnh nhiều lớp. [Runtime](../src/components/experience/coffee-experience-runtime.ts) đo vị trí cuộn rồi gọi `setProgress`. Khi sửa cảnh đang thấy, đọc [tọa độ lớp ảnh](../src/data/coffee-parallax.json) trước. Repo còn có mã Three.js trong `coffee-bag/`, nhưng trang chủ hiện đi theo nhánh ảnh 2D.

### SEO và phân phối

[createMetadata](../src/lib/metadata.ts) ghép dữ liệu Yoast với giá trị dự phòng và hiện đặt `index: false, follow: false`. [robots.ts](../src/app/robots.ts) vẫn cho bot đọc trang để thấy chỉ thị này. [sitemap.ts](../src/app/sitemap.ts) lập danh sách URL. [finalize-static-export](../scripts/finalize-static-export.mjs) xử lý sitemap và dọn route blog khi tắt.

[wrangler.jsonc](../wrangler.jsonc) chỉ ra tuyến nào qua Worker trước và thư mục tĩnh `out/`. Đọc `fetch` trong [Worker](../worker/index.ts) cho request và `scheduled` cho tác vụ định kỳ. Hai KV lưu [chính sách checkout](../worker/checkout-policy.ts) và [danh mục địa chỉ](../worker/address-catalog.ts). Luồng ghi đơn hiện đi vào WooCommerce, dù trong repo còn file `migrations/0001_orders.sql`.

## 7. Chọn kiểm thử theo vùng code vừa đọc

| Phần thay đổi | Lệnh hoặc tài liệu |
| --- | --- |
| TypeScript, class CSS | `pnpm typecheck`, `pnpm test:styles` |
| Đồng bộ, schema, sản phẩm | `pnpm test:cms`, `pnpm test:pages`, `pnpm test:products` |
| Giỏ, checkout và Worker | `pnpm test:commerce` và [hướng dẫn nghiệm thu COD](cod-checkout.md) |
| Giao diện, hiệu ứng | `node --test tests/coffee-parallax.test.mjs tests/hero-video.test.mjs`. [test:motion](../scripts/test-motion.mjs) chạy **mọi** file `tests/*.test.mjs`. |
| Bản tĩnh | `pnpm build` rồi `pnpm check:static`. [Workflow GitHub](../.github/workflows/static-build.yml) liệt kê các bước kiểm tra khi mở PR hoặc chạy thủ công. |

Để xem lại giao diện và bằng chứng kiểm thử, mở [báo cáo trước/sau](../design-review/review-cycle/REPORT.md). Để biết dịch vụ nào đã nghiệm thu, xem [trạng thái kết nối](integrations.md). Kiểm thử cục bộ không xác nhận rằng hosting đã có secret, đơn thực đã vào WooCommerce hay email đã tới hộp thư.

**Tự kiểm cuối buổi** — thử giải thích ba hiện tượng mà không mở lại hướng dẫn. Nút trang chủ đổi chữ sau khi sửa trang Về chúng tôi. Khách thấy ba gói trong giỏ nhưng chỉ trả tiền hai gói. Trang sản phẩm vẫn mở được khi API đơn hàng trả 503. Với mỗi hiện tượng, chỉ ra được file đầu tiên cần mở và giá trị cần quan sát là bạn đã có thể tự lần theo các luồng chính.
