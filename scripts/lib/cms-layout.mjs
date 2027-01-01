// First matching rule wins. The same section drives both the copy and media panels.
const sections = {
    home: [
        ["Mở đầu", /^(hero_|home_video_|home_image_coffee_cherry_sorting)/],
        ["Quyền lợi mua hàng", /^home_(benefit|free_shipping|shipping_fee)/],
        ["Hành trình", /^home_(journey|image_(lam_dong|coffee_cherry_harvest|sun_dried|journey))/],
        ["Giới thiệu Là Vườn", /^(process_|home_image_(coffee_|raised_))/],
        ["Cà phê cho quán", /^(bag_|home_image_(beans|scene))/],
        ["Sản phẩm nổi bật", /^featured_/],
    ],
    about: [
        ["Mở đầu", /about_(h1_|image_coffee_drinks)/],
        ["Giá trị của Vườn", /about_(h2_[56]|p_4|image_coffee_(harvest|beans|drying))/],
        ["Vùng trồng", /about_(h2_[34]|p_3|image_raised)/],
        ["Hẹn nhau một tách", /about_(h2_[12]|p_1|cta_1|image_coffee_roast)/],
        ["Dùng trên Trang chủ", /about_(h2_[78]|p_[56]|cta_2|image_ripe)/],
    ],
    story: [
        ["Mở đầu", /story_(eyebrow_1|chapter_|h1_|em_1|lede_1|image_lam_dong_coffee_farm$)/],
        ["Từ cây đến tách · 7 bước", /^story_(step_(?!brew_)|image_(?!coffee_drinks_assortment))/],
        ["Bước 07 · Pha và thưởng thức", /^story_/],
    ],
    products: [
        ["Danh mục", /products_(h1|p_1|h2|li_|pick_|reveallink)/],
        ["Ưu đãi và giao hàng", /products_(shipping|promotion|returns)/],
        ["Chi tiết sản phẩm", /^products_/],
    ],
    contact: [
        ["Mở đầu", /contact_(h1|intro|message_label|image_intro)/],
        ["Địa chỉ và điện thoại", /contact_(h2_[12]|reveallink_1)/],
        ["Email và liên kết", /^contact_/],
    ],
    faq: [
        ["Mở đầu", /faq_(label|h1|p_1|image_intro)/],
        ["Nhóm câu hỏi", /^faq_title/],
        ["Thư viện câu hỏi", /^faq_question/],
        ["Liên hệ", /^faq_/],
    ],
    wholesale: [
        ["Mở đầu", /wholesale_(eyebrow|title|catalogue_cta|quote_cta|image_hero)/],
        ["Danh mục", /wholesale_catalogue/],
        ["Quyền lợi", /wholesale_(image_)?benefit/],
        ["Quy trình", /wholesale_(process|step|image_step)/],
        ["Chứng chỉ và danh hiệu", /wholesale_standards/],
        ["Hỏi đáp", /wholesale_faq/],
        ["Liên hệ", /wholesale_contact/],
    ],
    site: [
        ["Điều hướng", /^site_(nav|drawer)/],
        ["Liên hệ", /^site_(phone|email|facebook|zalo|address)/],
        ["Khám phá Là Vườn", /^site_(image_)?explore/],
        ["Footer và tư vấn", /^site_(footer|contact)/],
        ["Chính sách bán hàng", /^site_policy_/],
        ["Thương hiệu", /^site_/],
    ],
};

const names = {
    h1: "Tiêu đề chính", h2: "Tiêu đề", h3: "Tiêu đề phụ", p: "Đoạn văn", em: "Chữ nhấn",
    label: "Nhãn", span: "Dòng chữ", strong: "Thông tin nổi bật", cta: "Nút", reveallink: "Nút",
    lede: "Lời dẫn", eyebrow: "Dòng dẫn", li: "Mục", blockquote: "Trích dẫn", figcaption: "Chú thích",
};

export function editorLayout(page, fields) {
    const layout = {};
    const rules = [...sections[page], ["Chia sẻ và SEO", /_image_share$/]];
    for (const [label] of rules) layout[label] = {};
    for (const [key, field] of Object.entries(fields)) {
        const label = key.endsWith("_image_share") ? "Chia sẻ và SEO" : rules.find(([,pattern]) => pattern.test(key))?.[0];
        if (!label) throw new Error("Chưa phân nhóm trường " + key);
        const [, role, index] = key.match(/_([a-z0-9]+)_(\d+)$/) || [];
        layout[label][key] = names[role] ? names[role] + " " + index : field.label;
    }
    return layout;
}
