import assert from "node:assert/strict";
import { copyFileSync, existsSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { createRequire } from "node:module";
import { importTypeScript } from "./lib/import-typescript.mjs";
import { mediaPaths, readStorefrontData } from "./lib/storefront-media.mjs";

const nextRequire = createRequire(import.meta.resolve("next/package.json"));
nextRequire("@next/env").loadEnvConfig(process.cwd(), false);
const output = resolve("out");
assert.equal(realpathSync(output), output, "Refuse cleanup through a symlinked output directory");
// Next copies all public files. Keep old CMS downloads in the local cache only.
const referenced = new Set(mediaPaths(await readStorefrontData()));
const responsive = JSON.parse(readFileSync("src/data/responsive-images.json", "utf8"));
for (const path of [...referenced]) {
    for (const candidate of responsive[path]?.split(", ") ?? []) referenced.add(candidate.split(" ")[0]);
}
for (const directory of ["images/pages", "images/products", "images/responsive", "videos/pages"]) {
    const folder = join(output, directory);
    if (!existsSync(folder)) continue;
    assert.equal(realpathSync(folder), folder, "Refuse cleanup through a symlinked media directory");
    for (const name of readdirSync(folder)) {
        if (/^wp-\d+-[a-f0-9]{16}(-\d+)?\.(webp|png|jpg|mp4)$/.test(name) && !referenced.has(`/${directory}/${name}`)) {
            rmSync(join(folder, name));
        }
    }
}
const { siteSeo, siteContent } = await importTypeScript(new URL("../src/data/page-content.ts", import.meta.url));
const { redirects } = await importTypeScript(new URL("../src/data/seo.ts", import.meta.url));
const rules = Object.entries(redirects).map(([from, to]) => {
    assert(existsSync(join(output, to, "index.html")), "Missing redirect target " + to);
    return from + " " + to + " 301";
});
writeFileSync(join(output, "_redirects"), rules.join("\n") + "\n");
if (process.env.WORKERS_CI === "1") {
    const { readReleaseRevision, releaseMetadata } = await import("./generate-pages.mjs");
    const revision = siteContent.site_release_revision;
    assert.equal(await readReleaseRevision(), revision, "WordPress changed during build");
    writeFileSync(join(output, "lavuon-release.json"), JSON.stringify({ revision, ...releaseMetadata() }));
}
if (siteSeo.sitemap === false || process.env.LAVUON_RELEASE_TARGET === "preview") rmSync(join(output, "sitemap.xml"), { force: true });
// Only include image candidates actually used in the rendered document.
const sitemapFile = join(output, "sitemap.xml");
if (existsSync(sitemapFile)) {
    const xml = readFileSync(sitemapFile, "utf8").replace(/<url>[\s\S]*?<\/url>/g, entry => {
        if (!entry.includes("<image:loc>")) return entry;
        const path = new URL(entry.match(/<loc>([^<]+)<\/loc>/)[1]).pathname;
        const html = readFileSync(join(output, path, "index.html"), "utf8");
        const sources = new Set([...html.matchAll(/<(?:img|video)\b[^>]*?\s(?:src|poster)="([^"]+)"/g)].map(m => m[1]));
        return entry.replace(/<image:image>\s*<image:loc>([^<]+)<\/image:loc>\s*<\/image:image>/g,
            (node, url) => sources.has(new URL(url).pathname) ? node : "");
    });
    writeFileSync(sitemapFile, xml);
}

// On Windows Next 16 can emit nested segment folders instead of the dotted
// filenames requested by Link. Preserve the export and supply the missing files.
if (process.platform === "win32") {
    for (const path of readdirSync(output, { recursive: true })) {
        if (!path.endsWith("__PAGE__.txt")) continue;
        const parts = path.split(sep);
        const segment = parts.findIndex(part => part.startsWith("__next."));
        if (segment < 0 || segment === parts.length - 1) continue;
        const target = join(output, ...parts.slice(0, segment), parts.slice(segment).join("."));
        if (!existsSync(target)) copyFileSync(join(output, path), target);
    }
}
