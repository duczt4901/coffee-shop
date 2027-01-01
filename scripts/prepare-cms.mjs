import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { configuredPageIds, defaultBase, generatePages, readReleaseRevision } from "./generate-pages.mjs";
import { generateProducts } from "./generate-products.mjs";
import { generatedFiles, mediaPaths, mediaReference, readStorefrontData } from "./lib/storefront-media.mjs";
import { generateSeo } from "./generate-seo.mjs";

const snapshotPath = "wordpress/storefront-snapshot.json.gz";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

function sourceFor(env) {
    const baseUrl = new URL(env.WOOCOMMERCE_API_BASE_URL || defaultBase);
    if (!baseUrl.searchParams.has("rest_route")) baseUrl.pathname = `${baseUrl.pathname.replace(/\/+$/, "")}/`;
    return { baseUrl: baseUrl.href, pages: configuredPageIds(env, baseUrl.href) };
}

export async function captureSnapshot(root, env = process.env, createdAt = new Date().toISOString()) {
    const data = await readStorefrontData(root);
    const media = Object.fromEntries(await Promise.all(mediaPaths(data).map(async path => [path, (await readFile(new URL(`public${path}`, root))).toString("base64")])));
    return { source: sourceFor(env), createdAt, data, media };
}

function mediaFiles(snapshot) {
    const paths = mediaPaths(snapshot.data);
    assert.deepEqual(Object.keys(snapshot.media).sort(), paths, "Snapshot media must match the generated references");
    return paths.map(path => {
        const bytes = Buffer.from(snapshot.media[path], "base64");
        const hash = [...path.matchAll(mediaReference)][0][1];
        assert(digest(bytes).startsWith(hash), `Snapshot media checksum does not match ${path}`);
        return [`public${path}`, bytes];
    });
}

async function writeChanged(root, file, data) {
    const target = new URL(file, root);
    const bytes = Buffer.from(data);
    const previous = await readFile(target).catch(error => { if (error.code !== "ENOENT") throw error; });
    if (previous?.equals(bytes)) return;
    await mkdir(new URL("./", target), { recursive: true });
    const temporary = new URL(`${target.href}.${randomUUID()}.tmp`);
    try {
        await writeFile(temporary, bytes);
        await rename(temporary, target);
    } finally {
        await rm(temporary, { force: true });
    }
}

async function readSnapshot(root) {
    return JSON.parse(gunzipSync(await readFile(new URL(snapshotPath, root))).toString("utf8"));
}

async function materialize(root, snapshot) {
    const media = mediaFiles(snapshot);
    const data = { ...snapshot.data };
    const seo = generateSeo(data);
    for (const [file, bytes] of media) await writeChanged(root, file, bytes);
    for (const file of generatedFiles) await writeChanged(root, file, data[file]);
    await writeChanged(root, "src/data/seo.ts", seo);
}

async function restoreSnapshot(root, env) {
    const snapshot = await readSnapshot(root);
    assert.deepEqual(snapshot.source, sourceFor(env), "CMS snapshot was created for a different WordPress source");
    await materialize(root, snapshot);
    console.log(`Using WordPress snapshot from ${snapshot.createdAt}.`);
}

function availabilityError(error) {
    if (!error) return false;
    if (error.name === "WordPressApiError") return [403, 408, 429, 500, 502, 503, 504].includes(error.status) || /network request failed or timed out/.test(error.message);
    return ["AbortError", "TimeoutError"].includes(error.name)
        || ["ECONNRESET", "ENOTFOUND", "EAI_AGAIN", "ETIMEDOUT", "ECONNREFUSED", "UND_ERR_SOCKET", "UND_ERR_CONNECT_TIMEOUT"].includes(error.code)
        || availabilityError(error.cause);
}

export async function prepareCms({ root = new URL("../", import.meta.url), env = process.env, fetch = globalThis.fetch, mode = env.CMS_BUILD_SOURCE || "auto" } = {}) {
    if (env.WORKERS_CI === "1") mode = "live";
    assert(["auto", "live", "snapshot"].includes(mode), "CMS_BUILD_SOURCE must be auto, live or snapshot");
    const expectedRevision = env.WORKERS_CI === "1" ? await readReleaseRevision(env, fetch) : undefined;
    if (mode === "snapshot") {
        await restoreSnapshot(root, env);
        return "snapshot";
    }

    const temporary = await mkdtemp(join(tmpdir(), "lavuon-cms-"));
    const staging = pathToFileURL(`${temporary}/`);
    try {
        const options = { root: staging, baseUrl: sourceFor(env).baseUrl, env, fetch };
        let snapshot;
        try {
            const sharedSettings = {};
            await generateProducts({ ...options, onSettings(value) { sharedSettings.value = value; } });
            await generatePages({ ...options, sharedSettings, expectedRevision });
            snapshot = await captureSnapshot(staging, env);
        } catch (error) {
            if (mode === "live" || !availabilityError(error)) throw error;
            console.warn(`WordPress sync unavailable: ${error.message}`);
            await restoreSnapshot(root, env);
            return "snapshot";
        }

        // Publish only after both generators and all referenced media have succeeded.
        const previous = await readSnapshot(root).catch(error => {
            if (!(error instanceof SyntaxError) && !["ENOENT", "Z_DATA_ERROR", "Z_BUF_ERROR"].includes(error.code)) throw error;
        });
        if (previous && JSON.stringify({ ...previous, createdAt: snapshot.createdAt }) === JSON.stringify(snapshot)) snapshot = previous;
        await materialize(root, snapshot);
        await writeChanged(root, snapshotPath, gzipSync(JSON.stringify(snapshot), { level: 9 }));
        console.log("WordPress storefront snapshot verified.");
        return "live";
    } finally {
        await rm(temporary, { recursive: true, force: true });
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const require = createRequire(import.meta.url);
    createRequire(require.resolve("next/package.json"))("@next/env").loadEnvConfig(process.cwd());
    try {
        await prepareCms({ mode: process.argv.includes("--live") ? "live" : undefined });
    } catch (error) {
        console.error(`CMS preparation failed: ${error.message}`);
        process.exitCode = 1;
    }
}
