import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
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
const { siteSeo } = await importTypeScript(new URL("../src/data/page-content.ts", import.meta.url));
if (siteSeo.sitemap === false) rmSync(join(output, "sitemap.xml"), { force: true });

if (!process.env.WORDPRESS_API_BASE_URL?.trim()) {
    // Next 16 requires one catch-all path, but exports its notFound HTML with HTTP 200 on static hosts.
    const blog = join(output, "bai-viet");
    assert.equal(dirname(blog), output, "Cleanup must stay inside the static export");
    rmSync(blog, { recursive: true, force: true });
    assert.equal(existsSync(blog), false, "Disabled CMS pages must not be served as soft 404s");
}
