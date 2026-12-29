import { readFile, mkdir, writeFile, copyFile } from "node:fs/promises";
import { join } from "node:path";
import { configuredPageIds, defaultBase, pageFields, pageImageFields, pageVideoFields } from "./generate-pages.mjs";
import { editorLayout } from "./lib/cms-layout.mjs";
import { importTypeScript } from "./lib/import-typescript.mjs";

const base = process.env.WOOCOMMERCE_API_BASE_URL || defaultBase;
const ids = configuredPageIds(process.env, base);
const dir = process.argv[2] || join("output", "cms-" + new Date().toISOString().replace(/[:.]/g, "-"));
await mkdir(dir, { recursive: true });
const local = await importTypeScript(new URL("../src/data/page-content.ts", import.meta.url));
const rows = ["Nguồn,ID,Nhóm,Key,Nhãn,Loại,Đích,Trạng thái"];
const quote = value => '"' + String(value ?? "").replaceAll('"', '""') + '"';
async function load(file, endpoint) {
    const path = join(dir, file + ".json");
    const previous = await readFile(path, "utf8").catch(e => { if (e.code !== "ENOENT") throw e; });
    if (previous) return JSON.parse(previous);
    const url = new URL(base);
    const [pathName, query] = endpoint.split("?");
    if (url.searchParams.has("rest_route")) url.searchParams.set("rest_route", "/" + pathName);
    else url.pathname = url.pathname.replace(/\/?$/, "/") + pathName;
    for (const [key, value] of new URLSearchParams(query)) url.searchParams.set(key, value);
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(45000) });
    if (!response.ok) throw new Error(file + " HTTP " + response.status);
    const data = await response.json();
    await writeFile(path, JSON.stringify(data, null, 2), { flag: "wx" });
    return data;
}
for (const [name, page] of Object.entries(pageFields)) {
    const site = name === "site";
    const raw = site ? await load("settings", "lavuon/v1/site-settings") : await load(name + (name === "products" ? "-page" : ""), "wp/v2/pages/" + ids[name]);
    if (!site && raw.id !== ids[name]) throw Error("Sai ID " + name);
    const values = site ? { ...raw.fields, ...raw.images } : raw.acf;
    const fields = { ...page.fields, ...pageImageFields[name], ...pageVideoFields[name] };
    for (const [section, group] of Object.entries(editorLayout(name, fields))) {
        for (const [key, label] of Object.entries(group)) {
            const text = key in page.fields;
            const dest = ["home_free_shipping_threshold", "home_shipping_fee"].includes(key) ? "WooCommerce / Phí giao hàng" :
                /^home_benefit/.test(key) ? "Là Vườn / Quyền lợi" :
                /^(faq_question_answer_|wholesale_faq_selection)/.test(key) ? "Hỏi đáp" :
                /^site_(name|short_name|title|description|image_share)$/.test(key) ? "Yoast / WordPress" :
                site ? "Là Vườn" : page.title;
            const state = !Object.hasOwn(values,key) ? "Thiếu hoặc nguồn khác" :
                !text ? (values[key] ? "Có media" : "Trống") :
                JSON.stringify(values[key]) === JSON.stringify(local[name + "Content"][key]) ? "Khớp" : "Đối chiếu";
            rows.push([page.title,ids[name],section,key,label,fields[key].type || (text ? "text" : key in (pageVideoFields[name] || {}) ? "video" : "image"),dest,state].map(quote).join(","));
        }
    }
}
await writeFile(join(dir, "inventory.csv"), "\ufeff" + rows.join("\r\n"));
await load("products", "wc/store/v1/products?per_page=100");
await copyFile("wordpress/storefront-snapshot.json.gz", join(dir,"baseline.json.gz"), 1).catch(error => {
    if (error.code !== "EEXIST") throw error;
});
console.log(rows.length - 1, "fields in", dir);
