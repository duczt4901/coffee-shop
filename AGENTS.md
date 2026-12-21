# La Vườn Coffee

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
