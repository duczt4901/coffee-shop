export const contactTopics = {
    "ca-phe": "Tư vấn cà phê",
    "ban-si": "Tư vấn bán sỉ",
    "mau-thu": "Đăng ký mẫu thử",
    "don-hang": "Hỗ trợ đơn hàng",
    "khac": "Liên hệ khác",
} as const;

export function isContactTopic(value: unknown): value is keyof typeof contactTopics {
    return typeof value === "string" && Object.hasOwn(contactTopics, value);
}

export const CONTACT_ACTION = "contact_request";
