import Link from "next/link";
import { PolicyFields, PolicyPage, SupportContacts } from "@/components/sections/PolicyPage";
import { deliveryAnswer } from "@/data/faq";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
    title: "Chính sách mua hàng | Là Vườn Coffee",
    description: "Thông tin người bán, thanh toán khi nhận hàng, giao hàng, đổi trả, hoàn tiền và giải quyết khiếu nại.",
    path: "/chinh-sach/",
});

export default function SalesPolicy() {
    return <PolicyPage title="Chính sách mua hàng" sections={[
        { id: "nguoi-ban", title: "Thông tin người bán", content: <>
            <p>Là Vườn Coffee bán cà phê trực tiếp tại website này. Bạn có thể đặt hàng mà không cần tạo tài khoản.</p>
            <PolicyFields items={{ seller: "Tên đăng ký", representative: "Người đại diện", registration: "Đăng ký kinh doanh hoặc mã số thuế", address: "Địa chỉ đăng ký" }} />
            <SupportContacts />
        </> },
        { id: "dat-hang", title: "Đặt hàng và thanh toán", content: <>
            <ol>
                <li>Chọn loại cà phê, khối lượng mỗi túi và số lượng. Giá hiển thị bằng đồng Việt Nam theo lựa chọn trên trang sản phẩm.</li>
                <li>Kiểm tra giỏ hàng, địa chỉ, phí giao và tổng tiền. Chọn “Chỉnh sửa giỏ hàng” nếu cần thay đổi. Có thể dừng trước khi gửi yêu cầu.</li>
                <li>Sau khi bấm “Đặt hàng”, lưu mã đơn hàng. Mã này cho biết hệ thống đã nhận yêu cầu. Cửa hàng sẽ kiểm tra tồn kho và gọi để hai bên xác nhận nội dung đơn, giá, thời gian giao và số tiền cần thu.</li>
                <li>Để <Link href="/tra-cuu-don-hang/">xem lại đơn hàng</Link>, dùng mã tra cứu riêng trên biên nhận cùng số điện thoại đặt hàng. Nếu mất mã, liên hệ cửa hàng để xác minh và nhận mã hỗ trợ.</li>
                <li>Thanh toán cho người giao hàng khi nhận đơn (COD). Nếu số tiền thu khác với số tiền đã xác nhận, hãy gọi cửa hàng để đối chiếu trước khi trả tiền.</li>
            </ol>
            <PolicyFields items={{ tax: "Thuế và chi phí khác", limits: "Điều kiện và giới hạn đặt hàng", cancellation: "Sửa hoặc hủy đơn" }} />
            <p>Để sửa thông tin hoặc đề nghị hủy sau khi gửi, hãy cung cấp mã đơn hàng và nội dung cần đổi qua điện thoại hoặc Zalo. Nếu chưa rõ lần gửi trước có thành công hay không, hãy kiểm tra với cửa hàng trước khi đặt lại.</p>
        </> },
        { id: "giao-hang", title: "Giao hàng và kiểm hàng", content: <>
            <p>{deliveryAnswer}</p>
            <PolicyFields items={{ area: "Khu vực giao hàng", carrier: "Cách giao và đơn vị vận chuyển", delivery: "Thời gian dự kiến", tracking: "Theo dõi đơn và xử lý giao trễ", inspection: "Kiểm hàng khi nhận" }} />
        </> },
        { id: "doi-tra", title: "Đổi trả và hoàn tiền", content: <>
            <p>Nếu nhận sai loại, sai khối lượng, thiếu hàng hoặc túi bị rách, hãy liên hệ cửa hàng kèm mã đơn hàng. Nếu có thể, giữ bao bì và gửi ảnh nhãn, mã lô cùng tình trạng sản phẩm để đối chiếu.</p>
            <p>Cửa hàng tiếp nhận lại hàng không đúng mô tả hoặc thỏa thuận. Hai bên đối chiếu đơn và thống nhất cách nhận lại hàng, giao bù, đổi hoặc hoàn tiền. Hãy xác nhận nơi nhận trước khi gửi hàng về.</p>
            <PolicyFields items={{ returns: "Điều kiện và thời hạn yêu cầu", return_route: "Cách gửi, địa chỉ và thời gian xử lý", return_fee: "Chi phí đổi trả", refund: "Cách thức và thời hạn hoàn tiền" }} />
        </> },
        { id: "quyen-loi", title: "Quyền và trách nhiệm", content: <>
            <p>Bạn có quyền hỏi rõ thông tin, chọn sản phẩm, kiểm tra đơn, yêu cầu bảo vệ dữ liệu và khiếu nại. Vui lòng cung cấp thông tin giao nhận chính xác, sử dụng website đúng pháp luật và thanh toán đúng thỏa thuận.</p>
            <p>Cửa hàng có trách nhiệm công khai điều kiện bán, bảo vệ thông tin, cung cấp đúng hàng và tiếp nhận phản ánh. Cửa hàng có thể liên hệ để xác minh yêu cầu, thông báo khi hết hàng và ngăn chặn việc lợi dụng website để tạo đơn giả.</p>
            <p>Nếu thông tin bắt buộc về giao dịch từ xa bị thiếu hoặc sai, theo Điều 37 và 38 Luật Bảo vệ quyền lợi người tiêu dùng, bạn có thể thỏa thuận cách xử lý, yêu cầu cơ quan có thẩm quyền xem xét hủy hoặc tuyên hợp đồng vô hiệu, hoặc thông báo đơn phương chấm dứt trong 30 ngày kể từ khi giao kết.</p>
            <p>Khi chấm dứt theo trường hợp trên, bạn chỉ phải trả cho phần đã sử dụng. Cửa hàng hoàn số tiền đã thanh toán cho phần chưa dùng trong 30 ngày kể từ khi bạn thông báo, theo cách thanh toán ban đầu trừ khi bạn đồng ý cách khác. Chính sách của cửa hàng không hạn chế quyền theo luật.</p>
        </> },
        { id: "khieu-nai", title: "Phản ánh và khiếu nại", content: <>
            <SupportContacts />
            <ol>
                <li>Gọi điện hoặc nhắn Zalo, nêu sự việc, mã đơn hàng nếu có, cách liên hệ lại và phương án bạn mong muốn.</li>
                <li>Cửa hàng xác nhận tiếp nhận, đối chiếu thông tin đơn, chứng từ và tình trạng giao nhận với bên liên quan. Bạn có thể bổ sung thông tin trong quá trình kiểm tra.</li>
                <li>Cửa hàng phản hồi qua kênh đã thống nhất. Nếu hai bên chưa thống nhất, bạn có thể yêu cầu thương lượng, hòa giải hoặc liên hệ cơ quan bảo vệ người tiêu dùng có thẩm quyền.</li>
            </ol>
            <PolicyFields items={{ response: "Phản hồi ban đầu", resolution: "Thời gian xử lý theo loại yêu cầu" }} />
            <p>Với yêu cầu về dữ liệu cá nhân, xem <Link href="/bao-mat/#quyen">cách yêu cầu truy cập, chỉnh sửa hoặc xóa dữ liệu</Link>.</p>
        </> },
    ]} />;
}
