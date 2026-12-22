import assert from "node:assert/strict";
import { copyFileSync, existsSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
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
if (process.env.LAVUON_RELEASE_TARGET) {
    const target = process.env.LAVUON_RELEASE_TARGET;
    const revision = siteContent.site_release_revision;
    const { verifyRelease } = await import("./generate-pages.mjs");
    await verifyRelease();
    assert.equal(process.env.LAVUON_RELEASE_REVISION, revision, "Missing or outdated CMS revision");
    writeFileSync(join(output, "lavuon-release.json"), JSON.stringify({ revision, target }));
}
if (siteSeo.sitemap === false || process.env.LAVUON_RELEASE_TARGET === "preview") rmSync(join(output, "sitemap.xml"), { force: true });

if (process.env.WORDPRESS_BLOG_PUBLIC !== "true" || !process.env.WORDPRESS_API_BASE_URL?.trim()) {
    // Next 16 requires one catch-all path, but exports its notFound HTML with HTTP 200 on static hosts.
    const blog = join(output, "bai-viet");
    assert.equal(dirname(blog), output, "Cleanup must stay inside the static export");
    rmSync(blog, { recursive: true, force: true });
    assert.equal(existsSync(blog), false, "Disabled CMS pages must not be served as soft 404s");
    for (const path of readdirSync(output, { recursive: true })) {
        if (!/\.(html|xml)$/.test(path)) continue;
        const html = readFileSync(join(output, path), "utf8");
        assert(!/(?:href\s*=\s*["']\s*|<loc>\s*)(?:https?:\/\/[^/"'<>]+)?\/bai-viet(?:[/?#"'<>]|$)/i.test(html),
            `Unexpected public blog link in ${path}`);
    }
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
