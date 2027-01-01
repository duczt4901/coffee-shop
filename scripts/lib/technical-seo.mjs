import assert from "node:assert/strict";

const reserved = /^\/(?:api|gio-hang|thanh-toan|tra-cuu-don-hang|images|videos|data|_next|404)(?:\/|$)/;

export function redirectsFor(rows, routes) {
    const targets = new Set([...Object.keys(routes), "/bao-mat/", "/chinh-sach/"]);
    const rules = new Map();
    const normalize = value => {
        assert(/^\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]*$/.test(value) && !reserved.test(value), "Invalid redirect path: " + value);
        return value.endsWith("/") ? value : value + "/";
    };
    function add(from, to) {
        assert(!rules.has(from) && from.length + to.length + 5 <= 1000, "Invalid or duplicate redirect: " + from);
        rules.set(from, to);
    }
    for (const target of targets) {
        if (target !== "/" && /^\/[a-z0-9_/-]+\/$/.test(target)) add(target.slice(0, -1), target);
    }
    for (const row of rows) {
        const from = normalize(row.from), to = normalize(row.to);
        assert(!targets.has(from) && targets.has(to), "Redirect must go from an old URL directly to a published page: " + from);
        add(from, to);
        add(from.slice(0, -1), to);
    }
    assert(rules.size <= 2000, "Too many Cloudflare redirect rules");
    return Object.fromEntries(rules);
}

export function attachImages(routes, groups, products, origin) {
    function assign(path, sources) {
        if (!routes[path]) return;
        const images = [...new Set(sources.filter(src => /^\/images\/(?:products|pages)\/[^?#]+[.](?:webp|jpe?g|png|avif)$/i.test(src))
            .map(src => new URL(src, origin).href))];
        if (images.length) routes[path].sitemapImages = images;
    }
    for (const [path, group] of groups) {
        const sources = Object.entries(group ?? {}).filter(([key]) => !/_(share|beans_(back|middle|front)_|step_\d)/.test(key)).map(([, src]) => src);
        if (path === "/san-pham/") sources.push(...products.map(p => p.image));
        assign(path, sources);
    }
    for (const p of products) assign("/san-pham/" + p.slug + "/", [p.image, ...(p.gallery ?? []).map(photo => photo.src)]);
}
