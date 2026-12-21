import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { configuredPageIds, pageFields, pageImageFields, pageVideoFields } from "./generate-pages.mjs";

const require = createRequire(import.meta.url);
createRequire(require.resolve("next/package.json"))("@next/env").loadEnvConfig(process.cwd());
const ids = configuredPageIds();
const copyInstructions = "Cập nhật rồi build/deploy để website nhận nội dung mới.";

function group(name, suffix, description, fields) {
    return {
        key: `group_coffee_${name}${suffix ? "_images" : ""}`,
        title: `Coffee-shop · ${suffix}${pageFields[name].title}`,
        fields,
        location: [[{ param: "page", operator: "==", value: String(ids[name]) }]],
        position: "normal",
        style: "default",
        active: true,
        show_in_rest: 1,
        description,
    };
}

const names = Object.keys(ids).filter(name => name !== "site");
const groups = names.map(name => group(name, "", pageFields[name].path ?? "Thông tin công khai dùng chung cho toàn website.",
    Object.entries(pageFields[name].fields).map(([key, field]) => {
        const type = field.choices ? "select" : field.type === "phone" ? "text" : field.type === "zalo" ? "url" : field.type ?? (field.default.length > 100 ? "textarea" : "text");
        return {
            key: `field_coffee_${key}`,
            label: field.label,
            name: key,
            type,
            instructions: [field.instructions, copyInstructions].filter(Boolean).join(" "),
            required: Number(Boolean(field.required)),
            default_value: field.default,
            ...(type === "number" ? { min: 1, step: 1, append: "₫" } : {}),
            ...(field.choices ? { choices: Object.fromEntries(Object.entries(field.choices).map(([key, label]) => [key, label])), multiple: 1, ui: 1, allow_null: 1, return_format: "value" } : {}),
            ...(type === "text" || type === "textarea" ? { maxlength: 10000 } : {}),
            ...(type === "textarea" ? { rows: 3, new_lines: "" } : {}),
        };
    }),
));
const mediaGroups = names.map(name => group(name, "Ảnh và video · ", "Ảnh hoặc video dùng trên La Vườn Coffee.", [
    ...Object.entries(pageImageFields[name] ?? {}).map(([key, field]) => ({
        key: `field_coffee_${key}`, name: key, label: field.label, type: "image",
        instructions: `${field.transparent ? "Dùng PNG/WebP nền trong suốt, giữ bố cục và khoảng trống của ảnh mẫu. " : ""}Để trống dùng ảnh mặc định hoặc ẩn ảnh tùy chọn. Thêm văn bản thay thế trong Media Library cho ảnh có nội dung. ${copyInstructions}`,
        return_format: "id", preview_size: "medium", library: "all", required: 0,
        max_size: 10, mime_types: field.transparent ? "png,webp" : "jpg,jpeg,png,webp",
    })),
    ...Object.entries(pageVideoFields[name] ?? {}).map(([key, field]) => ({
        key: `field_coffee_${key}`, name: key, label: field.label, type: "file",
        instructions: `Chọn MP4 (H.264). Để trống dùng video mặc định. ${copyInstructions}`,
        return_format: "id", library: "all", required: 0, max_size: 20, mime_types: "mp4",
    })),
]));
const outputs = [
    ["acf-page-fields.json", groups],
    ["acf-page-images.json", mediaGroups],
    ["lavuon-site-settings/fields.json", Object.fromEntries([
        ...Object.entries(pageFields.site.fields).filter(([key]) => !["site_name", "site_short_name", "site_title", "site_description"].includes(key)),
        ...Object.entries(pageImageFields.site).filter(([key]) => key !== "site_image_share").map(([key, field]) => [key, { ...field, type: "image", default: 0 }]),
    ])],
];
for (const [file, values] of outputs) {
    await writeFile(new URL(`../wordpress/${file}`, import.meta.url), `${JSON.stringify(values, null, 2)}\n`);
}
console.log(`Exported ACF field groups for ${names.length} pages in wordpress/.`);
for (const [name, page] of Object.entries(pageFields)) {
    if (name !== "site" && !ids[name] && page.idEnv) console.log(`Set ${page.idEnv} to include ${page.title} in the export.`);
}
