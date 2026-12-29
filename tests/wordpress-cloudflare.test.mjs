import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { prepareCms } from "../scripts/prepare-cms.mjs";
import { releaseMetadata } from "../scripts/generate-pages.mjs";

test("Two private hooks and a static preview without order bindings", () => {
    const read = file => JSON.parse(readFileSync(new URL("../" + file, import.meta.url), "utf8"));
    const [group] = read("wordpress/lavuon-site-settings/acf-cloudflare.json");
    const fields = read("wordpress/lavuon-site-settings/fields.json");
    assert.equal(group.show_in_rest, 0);
    assert.deepEqual(group.location, []);
    assert.deepEqual(group.fields.map(field => field.name), ["lavuon_cloudflare_preview", "lavuon_cloudflare_production"]);
    for (const field of group.fields) {
        assert.equal(field.type, "password");
        assert(!Object.hasOwn(fields, field.name));
    }
    const preview = read("wrangler.preview.jsonc");
    assert.equal(preview.assets.directory, "./out");
    for (const key of ["main", "d1_databases", "queues", "kv_namespaces", "triggers"]) assert(!Object.hasOwn(preview, key));
});

test("Preview markers use the Cloudflare build and commit, Git defaults to production", () => {
    const env = { WORKERS_CI_BUILD_UUID: "fake-build", WORKERS_CI_COMMIT_SHA: "b".repeat(40) };
    assert.equal(releaseMetadata(env).target, "production");
    const preview = releaseMetadata({ ...env, LAVUON_RELEASE_TARGET: "preview" });
    assert.equal(preview.target, "preview");
    assert.equal(preview.commit, env.WORKERS_CI_COMMIT_SHA);
    assert.match(preview.marker, /^[0-9a-f]{64}$/);
    assert.throws(() => releaseMetadata({ LAVUON_RELEASE_TARGET: "preview" }), /metadata/);
});

test("Git and hook builds read live CMS data without WordPress approval or stale fallback", async () => {
    for (const extra of [{}, { WORKERS_CI_BUILD_UUID: "fake-build", CMS_BUILD_SOURCE: "snapshot" }]) {
        const requests = [];
        await assert.rejects(prepareCms({
            env: { WORKERS_CI: "1", ...extra },
            fetch: async (url, init) => {
                requests.push([new URL(url).pathname, init.method ?? "GET"]);
                return new Response(null, { status: 403 });
            },
        }), /HTTP 403/);
        assert.deepEqual(requests, [["/index.php/wp-json/lavuon/v1/site-settings", "GET"]]);
    }
});
