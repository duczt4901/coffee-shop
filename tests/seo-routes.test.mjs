import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSeo } from "../scripts/generate-seo.mjs";
import { publicMeta } from "../scripts/lib/public-meta.mjs";

test("opt-in SEO fields merge predictably and never override robots or expose arbitrary raw fields", () => {
    const result = publicMeta({ seo_meta_geo__region: "VN-35", seo_meta_store_code: 23,
        private_notes: "internal", seo_meta_robots: "index", seo_meta_viewport: "invalid",
        seo_meta_api_key: "private", seo_meta_example: "<script>" },
    { seo_meta_store_code: " 24 ", seo_meta_next_field: "new" });
    assert.deepEqual({ ...result.customMeta }, { "geo.region": "VN-35", "store-code": "24", "next-field": "new" });
    assert.deepEqual(publicMeta(undefined, {}, { seo_meta_empty: " " }), {});
});

const pages = {
    siteSeo: { organization: "The Roaster" },
    pageSeo: { "/": { title: "Home" } },

};
const catalog = { products: [{ slug: "coffee" }], productSeo: { coffee: { description: "Fresh" } } };

test("one path index preserves SEO overrides, noindex, public URLs and old snapshots", () => {
    const { routes } = buildSeo(pages, catalog);
    assert.equal(routes["/san-pham/coffee/"].canonical, "https://lavuon.cafe/san-pham/coffee/");
    assert.equal(routes["/san-pham/coffee/"].description, "Fresh");
    assert.doesNotMatch(JSON.stringify(routes), /editor/);
});

test("reject conflicting routes, foreign canonical and external breadcrumbs before writing files", () => {
    for (const pageSeo of [{ "/san-pham/coffee/": {} }, { "/": { canonical: "https://cms.example/" } },
        { "/": { breadcrumbs: [{ path: "//cms.example/" }] } }]) {
        assert.throws(() => buildSeo({ ...pages, pageSeo }, catalog), /Duplicate|Invalid/);
    }
});
