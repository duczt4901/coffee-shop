import assert from "node:assert/strict";
import { publicMeta } from "./lib/public-meta.mjs";
import { createHash } from "node:crypto";
import { readFile, mkdir, rename, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { importTypeScript, typeScriptModuleURL } from "./lib/import-typescript.mjs";

const { createWordPressClient, WordPressApiError } = await importTypeScript(new URL("../src/lib/wordpress.ts", import.meta.url), { zod: import.meta.resolve("zod") });
const contentModule = typeScriptModuleURL(new URL("../src/lib/wordpress-content.ts", import.meta.url), { "sanitize-html": import.meta.resolve("sanitize-html") });
const { wordPressText } = await import(contentModule);
export const { yoastMetadata, yoastBreadcrumbs, seoHttpsUrl } = await importTypeScript(new URL("../src/lib/seo-data.ts", import.meta.url), { "./wordpress-content": contentModule });
export const pageFields = JSON.parse(await readFile(new URL("../wordpress/page-fields.json", import.meta.url), "utf8"));
export const pageImageFields = JSON.parse(await readFile(new URL("../wordpress/page-image-fields.json", import.meta.url), "utf8"));
export const pageVideoFields = JSON.parse(await readFile(new URL("../wordpress/page-video-fields.json", import.meta.url), "utf8"));
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
export const defaultBase = "https://lavuon.cu.ma/index.php/wp-json/";
export const publicOrigin = new URL(JSON.parse(await readFile(new URL("../src/data/db.json", import.meta.url), "utf8")).site.url).origin;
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
    if (field.allowMissing && (value === undefined || (value === null && field.required))) value = field.default;
    if (field.type === "post_object") {
        if (value === null || value === false || value === "") return null;
        const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
        assert(Number.isSafeInteger(id) && id > 0, `Invalid product reference ${label}`);
        return id;
    }
    if (field.type === "number") {
        if (field.allowMissing && (value === null || value === "")) return field.default;
        const amount = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
        assert(Number.isSafeInteger(amount) && amount > 0, `Invalid amount ${label}`);
        return amount;
    }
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

function retryableReadError(error) {
    if (error instanceof WordPressApiError) return error.status === undefined || [408, 429, 500, 502, 503, 504].includes(error.status);
    return error instanceof TypeError || ["AbortError", "TimeoutError"].includes(error.name);
}

export function retryDelay(value, attempt, now = Date.now()) {
    const fallback = 250 * attempt;
    if (!value) return fallback;
    const milliseconds = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
    return Number.isNaN(milliseconds) ? fallback : Math.max(fallback, milliseconds);
}

async function retryWordPressRead(read) {
    for (let attempt = 1; ; attempt++) {
        try {
            return await read();
        } catch (error) {
            if (!retryableReadError(error) || attempt === 3) throw error;
            const wait = retryDelay(error.retryAfter, attempt);
            // Defer to snapshot fallback (or fail a live sync) instead of retrying early.
            if (wait > 30_000) throw error;
            await delay(wait);
        }
    }
}

export async function readSiteSettings(client, env, baseUrl) {
    const required = env.WORDPRESS_SITE_SETTINGS === "true";
    if (!required && new URL(baseUrl).origin !== new URL(defaultBase).origin) return;
    return retryWordPressRead(() => client.getSiteSettings()).catch(error => {
        if (!required && error instanceof WordPressApiError && error.status === 404) return;
        throw error;
    });
}

export function releaseMetadata(env = process.env) {
    const target = env.LAVUON_RELEASE_TARGET || "production";
    assert(["preview", "production"].includes(target), "Unknown release target");
    const build = env.WORKERS_CI_BUILD_UUID;
    const marker = build ? createHash("sha256").update(build).digest("hex") : undefined;
    const commit = env.WORKERS_CI_COMMIT_SHA;
    if (target === "preview") assert(marker && /^[a-f0-9]{40}$/.test(commit), "Missing Cloudflare preview build metadata");
    return { target, marker, commit };
}

export async function readReleaseRevision(env = process.env, send = fetch) {
    const baseUrl = env.WOOCOMMERCE_API_BASE_URL || defaultBase;
    const client = createWordPressClient({ baseUrl, fetch: send, timeoutMs: 45000 });
    const { target, marker, commit } = releaseMetadata(env);
    const query = marker ? { lv_build: marker, lv_target: target, lv_commit: commit ?? "" } : undefined;
    const settings = await retryWordPressRead(() => client.getSiteSettings(query));
    assert(settings.storefront && settings.revision, "Missing migrated CMS data");
    return settings.revision;
}

export async function generatePages({ sharedSettings, expectedRevision, baseUrl = process.env.WOOCOMMERCE_API_BASE_URL || defaultBase, fetch: send = fetch, root = new URL("../", import.meta.url), env = process.env } = {}) {
    const client = createWordPressClient({ baseUrl, fetch: send, timeoutMs: 45000 });
    const ids = configuredPageIds(env, baseUrl);
    const settings = sharedSettings ? sharedSettings.value : await readSiteSettings(client, env, baseUrl);
    if (expectedRevision) assert.equal(settings?.revision, expectedRevision, "WordPress changed during sync");
    const managed = settings?.storefront;
    if (managed) {
        const ids = new Set(managed.faq.map(item => item.id));
        assert(ids.size === managed.faq.length, "Duplicate FAQ reference");
        for (const key of ["q25", "q29", ...managed.selection.products, ...managed.selection.wholesale]) {
            assert(ids.has(key), `FAQ ${key} is not published. Update the FAQ selection before release.`);
        }
        for (const key of Object.keys(pageFields.home.fields).filter(key => key.startsWith("home_benefit"))) {
            assert(Object.hasOwn(settings.fields, key), `Missing global benefit ${key}`);
        }
    }
    const exports = [];
    const seo = {};
    const pagesWithSeo = [];
    const images = [];
    const assets = new Map();
    const media = new Map();
    const alt = {};
    const videos = {};
    let defaultShareImage = "";
    const siteSeo = {};
    let legacySiteContact = {};
    async function attachment(value, label, accept, sizeLimit) {
        const kind = accept === "video/mp4" ? "video" : "image";
        assert(Number.isSafeInteger(value) && value > 0, `Invalid ${kind} attachment ID for ${label}`);
        return retryWordPressRead(() => readAttachment(value, label, kind, accept, sizeLimit)).catch(error => {
            throw new Error(`Cannot sync ${kind} ${label} (attachment ${value}): ${error.message}`, { cause: error });
        });
    }

    async function readAttachment(value, label, kind, accept, sizeLimit) {
        const item = await client.getMediaItem(value);
        assert.equal(item.id, value, `Unexpected media ID for ${label}`);
        const url = new URL(item.source_url);
        assert(url.origin === new URL(baseUrl).origin && !url.username && !url.password && !url.hash, `Untrusted ${kind} origin for ${label}`);
        const response = await send(url, { headers: { Accept: accept, Connection: "close" }, redirect: "error", signal: AbortSignal.timeout(120000) });
        if (!response.ok) {
            await response.body?.cancel();
            throw new WordPressApiError(`HTTP ${response.status}`, response.status, response.headers.get("Retry-After"));
        }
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
    // Core Site Icon is independent of the header wordmark and Yoast organization logo.
    const iconId = await retryWordPressRead(() => client.getSiteIcon());
    if (iconId) {
        const { bytes } = await attachment(iconId, "site_icon", "image/png,image/jpeg,image/webp", 10);
        const input = sharp(bytes, { limitInputPixels: 40000000 });
        const info = await input.metadata();
        assert(["png", "jpeg", "webp"].includes(info.format) && !info.pages, "Unsupported WordPress Site Icon");
        const icon = await input.rotate().resize(64, 64, { fit: "contain", background: "#00000000" }).png().toBuffer();
        const hash = createHash("sha256").update(icon).digest("hex").slice(0, 16);
        siteSeo.icon = `/images/pages/wp-${iconId}-${hash}.png`;
        assets.set(siteSeo.icon, icon);
    }
    for (const [name, config] of Object.entries(pageFields)) {
        const id = name === "site" && settings ? undefined : ids[name];
        const page = id ? await retryWordPressRead(() => client.getPage(id)).catch(error => {
            throw new Error(`Cannot read ${config.title} (Page ${id}). Check ACF Show in REST API and Yoast SEO: ${error.message}`, { cause: error });
        }) : undefined;
        if (page) assert.equal(page.id, id, `Unexpected WordPress page for ${config.title}`);
        if (page && config.idEnv) assert(Object.keys(config.fields).some(key => Object.hasOwn(page.acf, key)), `Missing ACF fields for ${config.title} (Page ${id}). Import its groups and save the Page.`);
        if (name === "contact" && !ids.site && page) {
            legacySiteContact = Object.fromEntries(Object.entries(legacyContactKeys).map(([key, legacyKey]) => [key, page.acf[legacyKey]]));
        }
        const fields = {};
        const values = name === "site" && settings ? {
            ...settings.fields,
            site_name: settings.seo.name || undefined,
            site_short_name: settings.seo.shortName || settings.seo.name || undefined,
            site_title: settings.seo.name || undefined,
            site_description: settings.seo.description,
        } : page?.acf;
        for (const [key, field] of Object.entries(config.fields)) {
            let value = values ? values[key] : legacySiteContact[key] ?? field.default;
            if (key.startsWith("site_technical_")) {
                const rows = value ?? field.default;
                assert(Array.isArray(rows), "Invalid SEO rows for " + key);
                const columns = ["from", "to"];
                fields[key] = rows.map(row => Object.fromEntries(columns.map(k => [k, String(row[k] ?? "").trim()])));
                continue;
            }
            if (key === "site_business_services") {
                fields[key] = Array.isArray(value) ? value.map(row => Object.fromEntries(
                    ["name", "description", "url", "area", "price"].map(part => [part, wordPressText(String(row[part] ?? ""))])
                )) : [];
                continue;
            }
            // Site Settings 1.0.2 predates the shared Explore cards.
            if (name === "site" && !managed && key.startsWith("site_explore_") && value === undefined) value = field.default;
            if (managed && name === "home") {
                if (key.startsWith("home_benefit")) value = settings.fields[key];
                if (key === "home_free_shipping_threshold") value = managed.threshold;
                if (key === "home_shipping_fee") value = managed.shippingFee;
            }
            if (managed && name === "wholesale" && key === "wholesale_faq_selection") {
                fields[key] = managed.selection.wholesale;
                continue;
            }
            if (managed && name === "faq" && key.startsWith("faq_question_answer_")) continue;
            fields[key] = fieldValue(value, field, `${name}.${key}`);
        }
        if (name === "site" && settings?.revision) fields.site_release_revision = settings.revision;
        if (name === "faq" && managed) {
            fields.library = managed.faq.map(({id, topic, question, answer}) => ({
                id, topic,
                question: fieldValue(question, {required:true}, id + ".question"),
                answer: fieldValue(answer, id === "q25" ? config.fields.faq_question_answer_26 : {required:true}, id + ".answer"),
            }));
            fields.productSelection = managed.selection.products;
        }
        exports.push(`export const ${name}Content = ${JSON.stringify(fields, null, 4)};`);
        const pageImages = {};
        const imageValues = name === "site" && settings ? settings.images : page?.acf;
        const imageFields = Object.entries(pageImageFields[name] ?? {});
        for (let offset = 0; offset < imageFields.length; offset += 4) {
            const batch = imageFields.slice(offset, offset + 4);
            const resolved = await Promise.all(batch.map(async ([key, field]) => [key, await imageFor(imageValues?.[key], field, `${name}.${key}`)]));
            Object.assign(pageImages, Object.fromEntries(resolved));
        }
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
        if (name === "site") {
            defaultShareImage = pageImages.site_image_share;
            if (settings) Object.assign(siteSeo, {
                ...publicMeta(settings.fields, settings.seo.publicSeo),
                organization: wordPressText(settings.seo.organization ?? ""),
                logo: await imageFor(settings.images.organization_logo, { default: "" }, "site.organization_logo"),
                breadcrumbs: settings.seo.breadcrumbs,
                separator: wordPressText(settings.seo.separator ?? ""),
                sitemap: settings.seo.sitemap,
                openGraph: settings.seo.openGraph,
                twitter: settings.seo.twitter,
            });
        }
        if (config.path && page) {
            assert(head?.title || page.title?.rendered, `Missing SEO or WordPress title for ${config.title}`);
            seo[config.path] = {
                title: wordPressText(page.title?.rendered ?? ""),
                description: wordPressText(page.excerpt?.rendered ?? ""),
                ...yoastMetadata(head, Boolean(settings?.seo.public), publicOrigin),
                ...publicMeta(head?.publicSeo, page.publicSeo, page.acf),
            };
            if (pageImages[`${name}_image_share`]) seo[config.path].image = pageImages[`${name}_image_share`];
            if (page.lavuon_share_image_id) seo[config.path].image = await imageFor(page.lavuon_share_image_id, { default: "" }, `${name}.yoast_share_image`);
            pagesWithSeo.push({ page, path: config.path });
        }
    }
    const organization = pagesWithSeo.find(({ path }) => path === "/")?.page.yoast_head_json?.schema?.["@graph"].find(node => [node["@type"]].flat().includes("Organization"));
    if (organization?.sameAs?.length) siteSeo.sameAs = organization.sameAs.map(seoHttpsUrl).filter(Boolean);
    if (settings?.seo.breadcrumbs) {
        const cmsOrigin = new URL(baseUrl).origin;
        const paths = new Map([[`${cmsOrigin}/`, "/"]]);
        for (const { page, path } of pagesWithSeo) {
            const link = page.link && URL.parse(page.link);
            if (link?.origin === cmsOrigin) paths.set(link.href, path);
        }
        for (const { page, path } of pagesWithSeo) {
            const crumbs = yoastBreadcrumbs(page.yoast_head_json, (item, last) => last ? path : paths.get(item));
            if (crumbs.length > 1) seo[path].breadcrumbs = crumbs;
        }
    }
    if (settings?.revision) {
        const latest = await readSiteSettings(client, env, baseUrl);
        assert.equal(latest?.revision, settings.revision, "WordPress changed during synchronization. Rebuild with the new revision.");
    }
    // Publish only a complete snapshot. CMS errors must fail the build, leaving the previous deploy intact.
    const target = new URL("src/data/page-content.ts", root);
    const source = `// Generated by scripts/generate-pages.mjs. Edit content in WordPress.\nimport type { PageSeo, SiteSeo } from "../lib/seo-data";\n\n${exports.join("\n\n")}\n\nexport const defaultShareImage = ${JSON.stringify(defaultShareImage)};\nexport const siteSeo: SiteSeo = ${JSON.stringify(siteSeo, null, 4)};\n\nexport const pageSeo: Record<string, PageSeo> = ${JSON.stringify(seo, null, 4)};\n`;
    await mkdir(new URL("src/data/", root), { recursive: true });
    await mkdir(new URL("public/images/pages/", root), { recursive: true });
    if ([...assets.keys()].some(path => path.startsWith("/videos/"))) await mkdir(new URL("public/videos/pages/", root), { recursive: true });
    for (const [path, bytes] of assets) await writeFile(new URL(`public${path}`, root), bytes);
    const imageTarget = new URL("src/data/page-images.ts", root);
    const sortedAlt = Object.fromEntries(Object.keys(alt).sort().map(path => [path, alt[path]]));
    await writeFile(`${fileURLToPath(imageTarget)}.tmp`, `// Generated by scripts/generate-pages.mjs. Select media in WordPress Pages.\n${images.join("\n\n")}\n\nexport const pageImageAlt: Record<string, string | undefined> = ${JSON.stringify(sortedAlt, null, 4)};\n\nexport const pageVideos = ${JSON.stringify(videos, null, 4)};\n`);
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
