import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, mkdir, rename, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { importTypeScript } from "./lib/import-typescript.mjs";

const { createWordPressClient } = await importTypeScript(new URL("../src/lib/wordpress.ts", import.meta.url), { zod: import.meta.resolve("zod") });
const { wordPressText } = await importTypeScript(new URL("../src/lib/wordpress-content.ts", import.meta.url), { "sanitize-html": import.meta.resolve("sanitize-html") });
export const pageFields = JSON.parse(await readFile(new URL("../wordpress/page-fields.json", import.meta.url), "utf8"));
export const pageImageFields = JSON.parse(await readFile(new URL("../wordpress/page-image-fields.json", import.meta.url), "utf8"));
export const pageVideoFields = JSON.parse(await readFile(new URL("../wordpress/page-video-fields.json", import.meta.url), "utf8"));
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const defaultBase = "https://lavuon.cu.ma/index.php/wp-json/";
const legacyContactKeys = {
    site_address_1: "contact_address_1",
    site_address_2: "contact_address_2",
    site_address_3: "contact_address_3",
    site_email: "contact_email_1",
};

export function configuredPageIds(env = process.env, baseUrl = env.WOOCOMMERCE_API_BASE_URL || defaultBase) {
    const ids = {};
    const isLavuonCms = new URL(baseUrl).origin === new URL(defaultBase).origin;
    for (const [name, config] of Object.entries(pageFields)) {
        const value = config.id ?? (env[config.idEnv] || (isLavuonCms ? config.defaultId : undefined));
        if (value === undefined || value === "") continue;
        const id = Number(value);
        assert(/^\d+$/.test(String(value)) && Number.isSafeInteger(id) && id > 0, `Invalid WordPress Page ID for ${config.title}`);
        assert(!Object.values(ids).includes(id), `Duplicate WordPress Page ID ${id}`);
        ids[name] = id;
    }
    return ids;
}

function fieldValue(value, field, label) {
    if (value === undefined && field.allowMissing) value = field.default;
    if (field.choices) {
        const choices = value ?? [];
        assert(Array.isArray(choices) && choices.every(choice => typeof choice === "string" && Object.hasOwn(field.choices, choice)), `Invalid selection ${label}`);
        assert(!field.required || choices.length, `Empty required field ${label}`);
        return [...new Set(choices)];
    }
    if (value === null && !field.required) value = "";
    assert(typeof value === "string" && value.length <= 10000, `Missing or invalid field ${label}`);
    const text = wordPressText(value);
    assert(!field.required || text, `Empty required field ${label}`);
    if (text && (field.type === "email" || label.includes("_email_"))) assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text), `Invalid contact email ${label}`);
    if (text && field.type === "phone") assert(/^\+?[\d .()-]+$/.test(text) && /^\+?\d{7,15}$/.test(text.replace(/[ .()-]/g, "")), `Invalid phone ${label}`);
    if (text && field.type === "zalo") {
        const url = URL.parse(text);
        assert(url?.origin === "https://zalo.me" && !url.username && !url.password && /^\/\w[\w-]+\/?$/.test(url.pathname), `Invalid Zalo URL ${label}`);
    }
    return field.legacyTokens?.some(token => text.includes(token)) ? field.default : text;
}

function hasAttachment(value) {
    return ![undefined, null, false, "", 0].includes(value);
}

export async function generatePages({ baseUrl = process.env.WOOCOMMERCE_API_BASE_URL || defaultBase, fetch: send = fetch, root = new URL("../", import.meta.url), env = process.env } = {}) {
    const client = createWordPressClient({ baseUrl, fetch: send });
    const ids = configuredPageIds(env, baseUrl);
    const exports = [];
    const seo = {};
    const images = [];
    const assets = new Map();
    const media = new Map();
    const alt = {};
    const videos = {};
    let defaultShareImage = "";
    let legacySiteContact = {};
    async function attachment(value, label, accept, sizeLimit) {
        const kind = accept === "video/mp4" ? "video" : "image";
        assert(Number.isSafeInteger(value) && value > 0, `Invalid ${kind} attachment ID for ${label}`);
        const item = await client.getMediaItem(value);
        assert.equal(item.id, value, `Unexpected media ID for ${label}`);
        const url = new URL(item.source_url);
        assert(url.origin === new URL(baseUrl).origin && !url.username && !url.password && !url.hash, `Untrusted ${kind} origin for ${label}`);
        const response = await send(url, { headers: { Accept: accept, Connection: "close" }, redirect: "error", signal: AbortSignal.timeout(30000) });
        assert(response.ok, `Media for ${label} returned HTTP ${response.status}`);
        const mime = response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
        assert(accept.split(",").includes(mime), `Invalid ${kind} content type for ${label}`);
        const chunks = [];
        let size = 0;
        for await (const chunk of response.body) {
            size += chunk.length;
            assert(size <= sizeLimit * 1024 * 1024, `Media for ${label} exceeds ${sizeLimit} MB`);
            chunks.push(chunk);
        }
        return { item, bytes: Buffer.concat(chunks) };
    }
    async function imageFor(value, field, label) {
        if (!hasAttachment(value)) return field.default;
        if (!media.has(value)) media.set(value, (async () => {
            const { item, bytes: input } = await attachment(value, label, "image/webp,image/png,image/jpeg", 10);
            const info = await sharp(input, { limitInputPixels: 40000000 }).metadata();
            assert(["webp", "png", "jpeg"].includes(info.format) && info.width > 0 && info.height > 0 && !info.pages, `Unsupported image for ${label}`);
            const bytes = await sharp(input, { limitInputPixels: 40000000 }).rotate().resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true }).webp({ quality: 92, alphaQuality: 100 }).toBuffer();
            const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
            const src = `/images/pages/wp-${value}-${digest}.webp`;
            assets.set(src, bytes);
            alt[src] = wordPressText(item.alt_text);
            return { src, alpha: info.hasAlpha };
        })());
        const image = await media.get(value);
        assert(!field.transparent || image.alpha, `Image ${label} needs a transparent PNG or WebP`);
        return image.src;
    }
    for (const [name, config] of Object.entries(pageFields)) {
        const id = ids[name];
        const page = id ? await client.getPage(id, { seo: Boolean(config.path) }).catch(error => {
            throw new Error(`Cannot read ${config.title} (Page ${id}). Check ACF Show in REST API and Yoast SEO: ${error.message}`);
        }) : undefined;
        if (page) assert.equal(page.id, id, `Unexpected WordPress page for ${config.title}`);
        if (page && config.idEnv) assert(Object.keys(config.fields).some(key => Object.hasOwn(page.acf, key)), `Missing ACF fields for ${config.title} (Page ${id}). Import its groups and save the Page.`);
        if (name === "contact" && !ids.site && page) {
            legacySiteContact = Object.fromEntries(Object.entries(legacyContactKeys).map(([key, legacyKey]) => [key, page.acf[legacyKey]]));
        }
        const fields = {};
        for (const [key, field] of Object.entries(config.fields)) {
            const value = page ? page.acf[key] : legacySiteContact[key] ?? field.default;
            fields[key] = fieldValue(value, field, `${name}.${key}`);
        }
        exports.push(`export const ${name}Content = ${JSON.stringify(fields, null, 4)};`);
        const pageImages = {};
        for (const [key, field] of Object.entries(pageImageFields[name] ?? {})) pageImages[key] = await imageFor(page?.acf[key], field, `${name}.${key}`);
        images.push(`export const ${name}Images = ${JSON.stringify(pageImages, null, 4)};`);
        for (const [key, field] of Object.entries(pageVideoFields[name] ?? {})) {
            const value = page?.acf[key];
            videos[key] = field.default;
            if (!hasAttachment(value)) continue;
            const { bytes } = await attachment(value, `${name}.${key}`, "video/mp4", 20);
            assert(bytes.length > 12 && bytes.toString("ascii", 4, 8) === "ftyp", `Invalid MP4 for ${name}.${key}`);
            const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
            const src = `/videos/pages/wp-${value}-${digest}.mp4`;
            assets.set(src, bytes);
            videos[key] = src;
        }
        const head = page?.yoast_head_json;
        if (name === "site") defaultShareImage = pageImages.site_image_share;
        if (config.path && head) {
            seo[config.path] = Object.fromEntries(Object.entries({ title: head.title, description: head.description, ogTitle: head.og_title, ogDescription: head.og_description, twitterTitle: head.twitter_title, twitterDescription: head.twitter_description })
                .filter(([, value]) => value).map(([key, value]) => [key, wordPressText(value)]));
            if (pageImages[`${name}_image_share`]) seo[config.path].image = pageImages[`${name}_image_share`];
        }
    }
    // Publish only a complete snapshot. CMS errors must fail the build, leaving the previous deploy intact.
    const target = new URL("src/data/page-content.ts", root);
    const source = `// Generated by scripts/generate-pages.mjs. Edit content in WordPress Pages.\n${exports.join("\n\n")}\n\nexport const defaultShareImage = ${JSON.stringify(defaultShareImage)};\n\nexport const pageSeo: Record<string, {title?: string; description?: string; ogTitle?: string; ogDescription?: string; twitterTitle?: string; twitterDescription?: string; image?: string}> = ${JSON.stringify(seo, null, 4)};\n`;
    await mkdir(new URL("src/data/", root), { recursive: true });
    await mkdir(new URL("public/images/pages/", root), { recursive: true });
    if ([...assets.keys()].some(path => path.startsWith("/videos/"))) await mkdir(new URL("public/videos/pages/", root), { recursive: true });
    for (const [path, bytes] of assets) await writeFile(new URL(`public${path}`, root), bytes);
    const imageTarget = new URL("src/data/page-images.ts", root);
    await writeFile(`${fileURLToPath(imageTarget)}.tmp`, `// Generated by scripts/generate-pages.mjs. Select media in WordPress Pages.\n${images.join("\n\n")}\n\nexport const pageImageAlt: Record<string, string | undefined> = ${JSON.stringify(alt, null, 4)};\n\nexport const pageVideos = ${JSON.stringify(videos, null, 4)};\n`);
    await writeFile(`${fileURLToPath(target)}.tmp`, source);
    await rename(`${fileURLToPath(imageTarget)}.tmp`, imageTarget);
    await rename(`${fileURLToPath(target)}.tmp`, target);
    return seo;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const require = createRequire(import.meta.url);
    createRequire(require.resolve("next/package.json"))("@next/env").loadEnvConfig(process.cwd());
    try {
        await generatePages();
        console.log("Saved WordPress content, media and SEO snapshot.");
    } catch (error) {
        console.error(`Page sync failed: ${error.message}`);
        process.exitCode = 1;
    }
}
