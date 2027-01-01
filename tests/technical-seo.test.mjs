import { test } from "node:test";
import assert from "node:assert/strict";
import { redirectsFor, attachImages } from "../scripts/lib/technical-seo.mjs";

test("301 rules resolve either form in a single hop and protect current routes", () => {
    const routes = { "/": {}, "/shop/": {} };
    const rules = redirectsFor([{ from: "/old", to: "/shop/" }], routes);
    for (const path of ["/old", "/old/", "/shop"]) assert.equal(rules[path], "/shop/");
    assert.equal(rules["/shop/"], undefined);
    for (const [from, to] of [["/shop/", "/"], ["/api/private", "/"], ["/a/", "//bad.org/"], ["/a/", "/b/"],
        ["/", "/shop/"], ["/a", "/a/"], ["/gio-hang", "/"], ["/a?b", "/"], ["/a/../b", "/"]]) {
        assert.throws(() => redirectsFor([{ from, to }], routes));
    }
});

test("image sitemap candidates use public URLs, skip decoration and deduplicate", () => {
    const routes = { "/": {}, "/san-pham/a/": {} };
    const image = "/images/pages/a.webp";
    attachImages(routes, [["/", { hero: image, dup: image, home_beans_back_mobile: "/images/pages/b.webp" }]],
        [{ slug: "a", image, gallery: [{src: image}] }], "https://lavuon.cafe");
    for (const route of Object.values(routes)) assert.deepEqual(route.sitemapImages, ["https://lavuon.cafe" + image]);
});
