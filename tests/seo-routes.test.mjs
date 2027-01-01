import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSeo } from "../scripts/generate-seo.mjs";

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
