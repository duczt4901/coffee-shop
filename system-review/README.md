# Hội đồng kiểm định hệ thống La Vườn Coffee

Xem [kết quả sau khắc phục ngày 16/12](after/REPORT.md). Các tài liệu ngày 15/12 và JSON ở thư mục này giữ nguyên mốc trước sửa.

Xem [verdict và bằng chứng](REPORT.md), [bảy đánh giá độc lập](SPECIALISTS.md) và [kế hoạch cùng ma trận xử lý ngoại lệ](FIX-PLAN.md). Phạm vi chính là tính đúng đắn của đơn COD, khả năng phục hồi và vận hành. Phạm vi phụ gồm đồng bộ storefront, giỏ, liên hệ và xử lý dữ liệu. Giá và ảnh sản phẩm chỉ là dữ liệu ví dụ.

## Quy trình tái sử dụng

1. Chỉ định bản giao, môi trường và hành vi cần bảo đảm. Lưu mã commit, trạng thái thay đổi, hash file chính, cách chạy và những gì chưa kiểm chứng. Không ghi thông tin khách, token hay secret.
2. Khi được yêu cầu chạy hội đồng, mở bảy phiên độc lập theo [các hồ sơ](../.codex/agents). Chạy theo đợt trong giới hạn đồng thời. Mỗi phiên tự đọc code và evidence gốc trước khi nhận kết luận của người khác. Bắt đầu bằng môi trường cục bộ, dữ liệu giả và kết nối giả. Dùng staging cô lập khi đã được cho phép.
3. Gửi từng bản nhận xét gồm tình huống, hậu quả, nguồn file và dòng, mức độ, bằng chứng, giới hạn và test nghiệm thu cho System Director. Director đối chiếu mã, phân xử khác biệt, gộp nguyên nhân và kết luận riêng cho phạm vi đã thử.
4. P0 chặn mở bán vì có đường tạo giao dịch ngoài ý định. P1 là rủi ro cao cần xử lý hoặc chứng minh đã kiểm soát trước khi vận hành. P2 là lỗi có điều kiện hoặc vấn đề phục hồi. P3 ít ảnh hưởng. NO-GO khi còn lỗi chặn, INCOMPLETE khi thiếu căn cứ để ra quyết định, GO chỉ sau khi vượt các điều kiện trong kế hoạch.
5. Tách phê duyệt sửa ứng dụng khỏi kiểm định. Sau thay đổi, chạy lại kịch bản có đối chứng, lấy đánh giá độc lập mới rồi chốt lại. Lưu kết quả vòng mới ở thư mục riêng để giữ mốc cũ.

| Hồ sơ | Phạm vi |
| --- | --- |
| [System Architect](../.codex/agents/system_architect.toml) | Kiến trúc, build và khôi phục |
| [Business Logic Critic](../.codex/agents/business_logic_critic.toml) | Luồng khách và quy tắc mua hàng |
| [Reliability Critic](../.codex/agents/reliability_critic.toml) | Thử lại, đồng thời và trạng thái |
| [Exception Control Auditor](../.codex/agents/exception_control_auditor.toml) | Ngoại lệ và khả năng chẩn đoán |
| [Data Integrity Auditor](../.codex/agents/data_integrity_auditor.toml) | Giao dịch, kho và đối soát |
| [Defensive Security Auditor](../.codex/agents/defensive_security_auditor.toml) | Kiểm soát phòng vệ và dữ liệu cá nhân |
| [Failure Testing Engineer](../.codex/agents/failure_testing_engineer.toml) | Mô phỏng lỗi và kiểm chứng |
| [System Director](../.codex/agents/system_director.toml) | Phân xử và chốt điều kiện phát hành |

Vòng 15/12 dùng tám phiên tác nhân tách biệt với chỉ dẫn vai trò trực tiếp. Vòng 16/12 sử dụng các hồ sơ TOML theo tên vai trò.

## Chạy lại trên máy

Tại thư mục gốc với Node 22 và các phụ thuộc đã cài theo lockfile. Dùng Playwright có sẵn hoặc trỏ `AUDIT_PLAYWRIGHT` tới thư mục package qua đường dẫn tuyệt đối, dùng `AUDIT_CHROME` cho Chrome cục bộ nếu cần. Phiên đo dùng Playwright 1.65.2. Công cụ nạp esbuild qua Wrangler, không cần dev server hay biến Woo.

```powershell
node system-review/tools/checkout.mjs
node system-review/tools/worker.mjs
node --test tests/worker-safety.test.mjs
pnpm test:commerce
node --test tests/checkout-protection.test.mjs tests/cms-snapshot.test.mjs tests/contact-form.test.mjs tests/experience-feedback.test.mjs tests/woocommerce-catalog.test.mjs tests/wordpress-pages.test.mjs
```

Hai lệnh đầu in JSON ra stdout, trả exit 1 khi có tiêu chí chưa đạt. Các ca lỗi KV và nguồn giả lập có thể ghi cảnh báo ra stderr. Không cộng trùng 5 ca checkout-protection trong hai lệnh cuối. Chạy lại sau khi đổi catalog cần rà các giá mẫu và biến thể 424, 425 trong công cụ. Không trỏ các kịch bản này vào dịch vụ thật.

- [Harness](tools/harness.jsx) dùng React, useCart, useOrder và form tối giản. [Checkout](tools/checkout.mjs) chặn toàn bộ request trong browser context, gọi handleOrder của repo và dùng Map làm kho biên nhận. Công cụ không render toàn bộ trang Next. Thuộc tính `shown` là số tiền do hook tính. Các ca đổi lựa chọn dùng nút thử riêng, không chứng minh thao tác đó khả dụng trên mọi giao diện.
- [Worker](tools/worker.mjs) chạy worker.fetch và scheduled trong tiến trình Node, thay các binding và kết nối bằng fixture. Không sử dụng thông tin kết nối của shop. Mốc 23 và 24 giờ dựa trên tuổi dữ liệu giả lập.
- Các tiêu chí trong công cụ ghi lại yêu cầu tại thời điểm đánh giá. Ví dụ `product-change` yêu cầu giữ 409, còn test cũ yêu cầu 400. Khi đổi thiết kế cần cập nhật tiêu chí tương ứng. Luôn đọc kết quả từng ca, không dùng tổng số ca đạt để ước lượng tỷ lệ thành công vận hành.
