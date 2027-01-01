import Link from "next/link";
import { PolicyFields, PolicyPage, SupportContacts } from "@/components/sections/PolicyPage";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
    title: "Bảo mật và cookie | Là Vườn Coffee",
    description: "Cách Là Vườn xử lý dữ liệu đặt hàng, tin nhắn, giỏ hàng và yêu cầu về thông tin cá nhân.",
    path: "/bao-mat/",
});

export default function Privacy() {
    return <PolicyPage privacy title="Bảo mật và cookie" sections={[
        { id: "thu-thap", title: "Thông tin và mục đích", content: <>
            <p><Link href="/chinh-sach/#nguoi-ban">Đơn vị vận hành Là Vườn Coffee</Link> sử dụng thông tin theo từng yêu cầu của bạn.</p>
            <p><strong>Khi đặt hàng.</strong> Họ tên, số điện thoại, địa chỉ, sản phẩm, số lượng, giá và phí giao dùng để xác nhận đơn, giao hàng, thu tiền và giải quyết yêu cầu sau mua. Email và ghi chú là tùy chọn. Thiếu thông tin giao nhận bắt buộc, cửa hàng không thể xử lý đơn trên website.</p>
            <p><strong>Khi gửi yêu cầu tư vấn.</strong> Website chuyển họ tên, số điện thoại, chủ đề, nội dung và sản phẩm bạn quan tâm qua bot Zalo đến người phụ trách của Là Vườn để phản hồi hoặc báo giá.</p>
            <p>Việc đặt hàng hoặc yêu cầu tư vấn không đồng nghĩa với đăng ký nhận quảng cáo. Không nhập thông tin thẻ, mật khẩu, mã OTP hoặc giấy tờ tùy thân vào ghi chú và tin nhắn.</p>
        </> },
        { id: "cookie", title: "Cookie và dữ liệu trên thiết bị", content: <>
            <p><strong>Đo lường tùy chọn.</strong> Khi bạn cho phép, Là Vườn dùng Google Analytics 4 để phân tích nguồn truy cập, trang đã xem, thao tác mua hàng và yêu cầu tư vấn. Cookie của Google Analytics giúp phân biệt trình duyệt và các phiên truy cập. Bạn có thể từ chối và vẫn mua hàng, gửi yêu cầu tư vấn bình thường.</p>
            <p>Thông tin đo lường gồm mã trình duyệt, sản phẩm, giá trị đơn, chủ đề tư vấn và bước gặp lỗi. Là Vườn loại họ tên, email, số điện thoại, địa chỉ và nội dung bạn nhập khỏi các sự kiện này. Để ghi nhận đơn COD hoàn tất, hệ thống có thể lưu liên kết giữa mã trình duyệt và đơn hàng tối đa 30 ngày.</p>
            <p>Lựa chọn của bạn được lưu trên trình duyệt. Khi tính năng đo lường được bật, bạn có thể đổi lựa chọn trong “Tùy chọn quyền riêng tư” ở cuối trang. Rút quyền sẽ dừng đo lường trên trình duyệt này và yêu cầu hủy các lượt ghi nhận đơn đang chờ.</p>
            <p>Website lưu giỏ hàng trong bộ nhớ của trình duyệt (localStorage) để bạn có thể quay lại mua tiếp. Thông tin này có thể còn trên thiết bị đến khi bạn bỏ sản phẩm, đặt hàng thành công hoặc xóa dữ liệu của website.</p>
            <p>Khi gửi đơn, trình duyệt lưu mã nội bộ và dấu đối chiếu để hạn chế đặt trùng nếu kết nối gián đoạn. Sau khi xử lý xong, mã chờ được gỡ. Nếu chưa rõ kết quả, hãy liên hệ cửa hàng trước khi xóa dữ liệu hoặc đổi trình duyệt.</p>
            <p>Cloudflare bảo vệ website và sử dụng Turnstile để kiểm tra lượt đặt hàng tự động. Dịch vụ có thể xử lý địa chỉ IP, thông tin trình duyệt, tín hiệu thiết bị và dùng cookie bảo mật tùy cấu hình. Xem <a href="https://developers.cloudflare.com/turnstile/reference/turnstile-privacy-addendum/" rel="noreferrer" target="_blank">thông tin của Cloudflare</a>.</p>
            <p>Bạn có thể chặn cookie hoặc xóa dữ liệu của từng trang trong cài đặt quyền riêng tư của trình duyệt. Chặn bộ nhớ có thể làm mất giỏ hoặc khiến bạn không gửi được đơn. Bạn vẫn có thể <Link href="/lien-he/">liên hệ trực tiếp</Link>. Xóa dữ liệu trình duyệt không hủy đơn đã gửi.</p>
        </> },
        { id: "chia-se", title: "Ai có thể tiếp cận dữ liệu?", content: <>
            <p>Bộ phận xử lý đơn dùng hệ thống Cloudflare và WordPress/WooCommerce để tiếp nhận, lưu và đối chiếu yêu cầu. Bên vận chuyển cần tên, số điện thoại, địa chỉ, ghi chú giao nhận và số tiền cần thu.</p>
            <p>Khi bật thông báo nội bộ, bot Zalo chuyển thông tin đơn và liên hệ của người đặt, gồm cả địa chỉ và email nếu có, đến người phụ trách. Nếu bạn chọn nhận xác nhận qua Zalo, mã ghép nối và thông tin cuộc trò chuyện được dùng để gửi tin cho bạn. Tin nhắn bạn gửi trong Zalo cũng chịu chính sách của dịch vụ đó.</p>
            <PolicyFields items={{ recipients: "Bên xử lý khác và chuyển dữ liệu ra nước ngoài", retention: "Thời gian lưu theo từng nhóm dữ liệu" }} />
        </> },
        { id: "bao-ve", title: "Bảo vệ thông tin", content: <>
            <p>Website sử dụng HTTPS để truyền dữ liệu, kiểm tra yêu cầu đặt hàng và giới hạn tần suất gửi. Hệ thống xử lý kết nối với cửa hàng ở phía máy chủ. Trên thiết bị dùng chung, người khác có thể thấy giỏ hàng hoặc nội dung bạn đã sao chép.</p>
            <p>Khi <Link href="/tra-cuu-don-hang/">tra cứu đơn hàng</Link>, Cloudflare Turnstile kiểm tra lượt truy cập tự động. Hệ thống đối chiếu mã đơn hàng và số điện thoại với dữ liệu lưu trên Cloudflare. Kết quả gồm trạng thái, mặt hàng và các khoản tiền, không hiển thị thông tin liên hệ hay địa chỉ giao hàng.</p>
            <p>Người có cả mã đơn hàng và số điện thoại đặt hàng có thể xem thông tin đơn. Hãy giữ riêng biên nhận, bản tóm tắt tải về và mã nhận tin Zalo. Nếu nghi ngờ có người dùng thông tin của bạn để đặt hàng, hãy báo qua kênh riêng bên dưới.</p>
        </> },
        { id: "quyen", title: "Xem, sửa hoặc xóa dữ liệu", content: <>
            <SupportContacts />
            <ol>
                <li>Liên hệ qua điện thoại hoặc Zalo, cho biết yêu cầu xem, cung cấp bản sao, sửa, xóa, hạn chế xử lý, phản đối, rút lại sự đồng ý hoặc khiếu nại về dữ liệu. Nêu mã đơn hàng nếu có.</li>
                <li>Cửa hàng đối chiếu thông tin với người gửi qua kênh liên hệ đã dùng để tránh giao dữ liệu cho người khác. Nếu cần bổ sung thông tin, cửa hàng sẽ giải thích lý do.</li>
                <li>Cửa hàng kiểm tra, thông báo kết quả hoặc giải thích phần cần giữ để hoàn thành nghĩa vụ pháp lý. Rút lại sự đồng ý không làm mất hiệu lực của việc xử lý hợp pháp trước đó.</li>
            </ol>
            <p>Xem <Link href="/chinh-sach/#khieu-nai">quy trình và thời hạn xử lý khiếu nại</Link>. Bạn có thể liên hệ cơ quan có thẩm quyền nếu quyền lợi của mình bị ảnh hưởng.</p>
        </> },
    ]} />;
}
