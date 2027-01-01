# La Vườn Coffee

## Tiết kiệm token và sử dụng skill

- Chỉ đề xuất skill khi có lợi ích rõ ràng. Trước khi đọc `SKILL.md` hoặc dùng skill, nêu ngắn gọn tên, mục đích và các thao tác dự kiến như chạy test, mở trình duyệt hay chụp màn hình. Chờ người dùng đồng ý rõ ràng cho task hiện tại. Nếu người dùng đã yêu cầu đích danh skill thì không hỏi lại. Khi chưa được đồng ý, tiếp tục phần có thể làm trực tiếp. Nếu có chỉ dẫn cấp cao hơn bắt buộc dùng skill, báo rõ lý do và giới hạn phạm vi.
- Với chỉnh sửa giao diện đơn giản, mặc định chỉ sửa và rà phần code liên quan. Không tự chạy test, lint, typecheck, build, mở trình duyệt hoặc chụp màn hình, kể cả qua skill, trừ khi người dùng yêu cầu hoặc đồng ý. Tôn trọng yêu cầu bỏ qua kiểm thử.
- Tìm theo tên file, selector, hàm hoặc key. Chỉ đọc các đoạn tài liệu và code cần thiết, kể cả khi đối chiếu WordPress và hướng dẫn Next.js. Tận dụng thông tin đã có, tránh đọc lại file hoặc quét toàn dự án.
- Gộp các truy vấn độc lập khi thuận tiện. Lọc và giới hạn đầu ra terminal, log và dữ liệu trình duyệt. Ưu tiên trích đoạn liên quan thay vì in toàn bộ nội dung.
- Trả lời ngắn gọn, tập trung vào kết quả và phần còn vướng. Khi hội thoại đã dài hoặc chuyển hẳn giữa frontend, backend và WordPress, có thể đề xuất chat mới kèm tóm tắt bàn giao ngắn sau khi hoàn thành task.

## Nội dung hiển thị và WordPress

- Khi thêm, sửa, đổi vị trí hoặc bỏ nội dung người dùng thấy, đối chiếu nguồn WordPress/ACF hoặc WooCommerce. Nội dung gồm chữ, media, alt, CTA và thông tin dùng chung.
- Ghi lại trang nguồn, key, vị trí hiển thị và thay đổi cần làm trong [hướng dẫn WordPress](docs/wordpress-pages.md). Khi chỉnh schema trong repo, cập nhật manifest, xuất lại JSON ACF và kiểm tra dữ liệu cũ vẫn build được. Chỉ áp dụng thay đổi lên WordPress đang chạy khi việc đó thuộc phạm vi yêu cầu.

## DOM và CSS

- Khi tạo hoặc sửa UI, làm theo [quy ước DOM và tên class](docs/component-naming.md). Đặt tên theo vai trò của phần tử và giữ lớp bọc có nhiệm vụ cụ thể về bố cục hoặc tương tác.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
