// Opt in by naming a public text field seo_meta_<name>. Never emit arbitrary
// HTML, private post meta, or overrides for application-controlled directives.
const reserved = /^(?:robots|googlebot.*|bingbot.*|google|viewport|referrer|charset|description|author|keywords|title|canonical|refresh|content-security-policy|http-equiv|theme-color|color-scheme|format-detection|generator|application-name|og[:.-].*|twitter[:.-].*|.*site-verification|.*(?:secret|password|token|api-key).*)$/;

export function publicMeta(...sources) {
    const customMeta = Object.create(null);
    for (const source of sources) {
        for (const [key, value] of Object.entries(source ?? {})) {
            if (!key.startsWith("seo_meta_")) {
                if (/^seo_/i.test(key)) console.warn("[SEO] Unmapped public field:", key);
                continue;
            }
            const name = key.slice(9).toLowerCase().replaceAll("__", ".").replaceAll("_", "-");
            if (!/^[a-z][a-z0-9.-]{0,79}$/.test(name) || reserved.test(name)
                || !["string", "number"].includes(typeof value) || String(value).length > 512
                || /[<>\x00-\x1f]/.test(String(value))) {
                console.warn("[SEO] Skipped unsupported public field:", key);
                continue;
            }
            const text = String(value).trim();
            if (text) customMeta[name] = text;
        }
    }
    return Object.keys(customMeta).length ? { customMeta } : {};
}
