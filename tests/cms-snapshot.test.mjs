import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import { prepareCms } from "../scripts/prepare-cms.mjs";

const snapshot = "wordpress/storefront-snapshot.json.gz";

async function cleanCheckout(t) {
    const directory = await mkdtemp(join(tmpdir(), "lavuon-cms-checkout-"));
    t.after(() => rm(directory, { recursive: true, force: true }));
    const root = pathToFileURL(`${directory}/`);
    await mkdir(new URL("wordpress/", root));
    await copyFile(new URL(`../${snapshot}`, import.meta.url), new URL(snapshot, root));
    return root;
}

test("An offline build restores assets from the verified storefront snapshot without a WordPress request", async t => {
    const root = await cleanCheckout(t);
    const network = () => assert.fail("Offline build must not fetch from WordPress");
    assert.equal(await prepareCms({ root, env: { CMS_BUILD_SOURCE: "snapshot" }, fetch: network }), "snapshot");
    const data = await readFile(new URL("src/data/page-images.ts", root), "utf8");
    const paths = [...data.matchAll(/\/images\/pages\/wp-\d+-[a-f0-9]+\.webp/g)].map(([path]) => path);
    assert(paths.length > 20);
    for (const path of new Set(paths)) assert((await readFile(new URL(`public${path}`, root))).length > 0);
    assert.match(await readFile(new URL("src/data/page-content.ts", root), "utf8"), /"breadcrumbs": true/);
});

test("HTTP 403 or a timeout in site-settings restores the complete snapshot, while live sync reports the error", async t => {
    const root = await cleanCheckout(t);
    const forbidden = async url => {
        assert.equal(new URL(url).pathname, "/index.php/wp-json/lavuon/v1/site-settings");
        return Response.json({ code: "forbidden" }, { status: 403 });
    };
    const archive = await readFile(new URL(snapshot, root));
    await assert.rejects(prepareCms({ root, env: {}, fetch: forbidden, mode: "live" }), /HTTP 403 for lavuon\/v1\/site-settings/);
    assert.equal(await prepareCms({ root, env: {}, fetch: forbidden }), "snapshot");
    const products = await readFile(new URL("src/data/products.ts", root), "utf8");
    const timeout = () => Promise.reject(new DOMException("Connection timed out", "TimeoutError"));
    assert.equal(await prepareCms({ root, env: {}, fetch: timeout }), "snapshot");
    const interruptedBody = async () => new Response(new ReadableStream({
        start(controller) { controller.error(new DOMException("Response timed out", "TimeoutError")); },
    }));
    assert.equal(await prepareCms({ root, env: {}, fetch: interruptedBody }), "snapshot");
    assert.equal(await readFile(new URL("src/data/products.ts", root), "utf8"), products);
    assert.deepEqual(await readFile(new URL(snapshot, root)), archive);
});

test("snapshot settings cannot silently replace another site's WordPress data", async t => {
    const root = await cleanCheckout(t);
    await assert.rejects(prepareCms({ root, env: { CMS_BUILD_SOURCE: "snapshot", WOOCOMMERCE_API_BASE_URL: "https://another.example/wp-json/" } }), /different WordPress source/);
    await assert.rejects(prepareCms({ root, env: {}, fetch: async () => Response.json({ fields: {} }) }), /did not match its public schema/);
});

test("long Retry-After stops the sync immediately, with fallback only in auto mode", async t => {
    const root = await cleanCheckout(t);
    let attempts = 0;
    const limited = async () => {
        attempts++;
        return new Response(null, { status: 503, headers: { "Retry-After": "3600" } });
    };
    assert.equal(await prepareCms({ root, env: {}, fetch: limited }), "snapshot");
    assert.equal(attempts, 1);
    await assert.rejects(prepareCms({ root, env: {}, fetch: limited, mode: "live" }), /HTTP 503/);
    assert.equal(attempts, 2);
});

test("an invalid media checksum prevents any snapshot files from being published", async t => {
    const root = await cleanCheckout(t);
    const archive = new URL(snapshot, root);
    const contents = JSON.parse(gunzipSync(await readFile(archive)).toString("utf8"));
    const paths = Object.keys(contents.media);
    contents.media[paths.at(-1)] = Buffer.from("damaged").toString("base64");
    await writeFile(archive, gzipSync(JSON.stringify(contents)));
    await assert.rejects(prepareCms({ root, env: {}, mode: "snapshot" }), /checksum does not match/);
    await assert.rejects(readFile(new URL(`public${paths[0]}`, root)), { code: "ENOENT" });
    await assert.rejects(readFile(new URL("src/data/products.ts", root)), { code: "ENOENT" });
});
