# Trạng thái đợt kiểm đầu

Kết quả hiện hành sau triển khai là [CONDITIONAL PASS trên bản local](review-cycle/REPORT.md). Phần bên dưới lưu nguyên kết luận của đợt audit trước sửa.

**14/12/2026 · Initial audit hoàn thành · REJECT · Chờ phê duyệt từng hạng mục.**

Baseline làm việc trên nhánh `main`, commit `aa1233813fe7a8b97520c96e74e7b919659d11b0` với các thay đổi storefront có sẵn. Dev server Next.js 16.3.0 chạy bằng Node trên loopback. Dữ liệu lấy từ working tree đã sinh tại chỗ, kèm snapshot CMS ghi 13/12/2026 lúc 13:34 giờ Việt Nam. 14 route × 7 chiều rộng và 24 ảnh toàn trang. Bốn agent native làm việc độc lập. Chuyên gia triển khai ở trạng thái chờ. Không có thay đổi vào UI/business logic hoặc WordPress trong đợt này.

## Community skills

Các gói cài theo phạm vi repo tại `.agents/skills`. Trước khi cài đã đối chiếu README/trang tài liệu, `SKILL.md`, cấu trúc archive, script cài có sẵn và phụ thuộc. Codex cung cấp native installer Python, nhưng máy không có Python CLI phù hợp. Dùng đường cài thủ công từ package đã kiểm ở commit cố định hoặc ZIP nhà phát hành. Dùng phương pháp ZIP đã công bố cho UI Design Review để tránh chạy installer PowerShell có hành vi ghi đè. Giữ references, script runtime, metadata và license đi kèm hoặc license gốc của repo.

| Skill | Phiên bản hoặc định danh nguồn | Phụ thuộc, giấy phép và xác minh |
|---|---|---|
| `critiquing-visual-design` | `cfe057f78d61ed1184e9cc92c8c94b87250ad892` | MIT được sao chép. Installer upstream `install.sh` hướng về Claude, đã đọc. Đường manual cho Codex dùng thư mục skill. Cần xem ảnh render. [Nguồn](https://github.com/Prasad-D-Ware/critiquing-visual-design/tree/cfe057f78d61ed1184e9cc92c8c94b87250ad892) |
| `ui-design-review` | ZIP SHA-256 `49DC549CC23EBE7FADB331E71720918D1120134C2F6E91367F464C5374F4D306` | MIT theo trang phát hành và metadata. Archive có đúng `SKILL.md` và `agents/openai.yaml`. Playwright/Chrome hỗ trợ phần computed style. [Nguồn](https://codexskills.dev/skills/design/ui-design-review/) |
| `ux-critique` | `252298199ce995464dd18ef2f402041834accac7` | 723 file, đủ knowledge base 606 mục, facets, lookup, scripts và ba file phân quyền license. Công cụ retrieval dùng Node; Figma là tùy chọn ngoài phạm vi. [Nguồn](https://github.com/Thecsiz/ux-critique/tree/252298199ce995464dd18ef2f402041834accac7) |
| `checklist-design` | 3.2.6, `bfae71e507b1b7c03c12e0756402b60eb80f5d14` | MIT gốc, references đóng gói tại chỗ, không cần mạng. Dùng gói `skills/checklist-design` của nguồn phân phối, giữ `references`. Claude hook riêng thuộc đường plugin. [Nguồn](https://github.com/Checklist-Design/skills/tree/bfae71e507b1b7c03c12e0756402b60eb80f5d14) |
| `world-class-design` | `9998727c2ac52d7879d6e549ab965724ff7a94f2` | README cho phép copy vào Codex skills. Giữ README, references, metadata, ví dụ và assets. Nguồn không kèm file license riêng, phạm vi cài ở đây là sử dụng trong workspace. Dùng phần review trong đợt này. [Nguồn](https://github.com/AgentBuff/world-class-design/tree/9998727c2ac52d7879d6e549ab965724ff7a94f2) |

**Runtime probe** · Codex app-server 0.177.4 nạp lại `skills/list` và phát hiện 5/5 skill ở mức `repo`, tất cả `enabled`. Lượt thử có đăng nhập qua native `turn/start` nhận cả năm structured `skill` inputs, hoàn tất và trả một bước review riêng từ mỗi skill được gắn. Runtime nạp bodies dù lệnh đọc file của lượt smoke test bị sandbox giới hạn. Các critic đã dùng cùng rubric đã kiểm khi thực hiện audit. App-server mới đã thấy đủ năm skill. Nếu phiên Desktop đang mở chưa cập nhật picker, mở phiên mới để gọi `$tên-skill`. [Bằng chứng native](native-skill-check.json) · [Tài liệu nạp skill](https://learn.chatgpt.com/docs/build-skills)

## Agent và approval gate

| Agent | Trạng thái |
|---|---|
| Design Director | Tổng hợp và ra quyết định trong lần chạy này. Hồ sơ native `design_director.toml` lưu cho lượt sau. |
| Visual Design Critic | Xong. Phản hồi độc lập, bắt đầu với screenshot. |
| Design System & Typography Auditor | Xong. Phản hồi độc lập với computed CSS, tỷ lệ và mô phỏng. |
| UX & Interaction Critic | Xong. Phản hồi độc lập từ storefront local và luồng tương tác. |
| Responsive & Accessibility Auditor | Xong. Phản hồi độc lập với axe và kiểm bàn phím. |
| Frontend Implementation Specialist | Chưa kích hoạt theo approval gate. |

Sáu role TOML lưu trong `.codex/agents`. Đợt audit này dùng các subagent native của phiên hiện tại với prompt độc lập, vì surface điều phối hiện tại không có tham số gọi custom agent theo tên. Các profile trên đĩa dành cho lượt khởi động Codex đọc cấu hình dự án.

Phê duyệt phải chỉ rõ mã hoặc nhóm trong [fix plan](FIX-PLAN.md). Verdict cuối sau triển khai chỉ có sau ảnh so sánh, kiểm chức năng, kiểm accessibility và lượt review độc lập.
