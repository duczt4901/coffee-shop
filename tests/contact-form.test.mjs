import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import * as React from "react";

const compiled = ts.transpileModule(readFileSync("src/components/ui/ContactForm.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

const pages = JSON.parse(readFileSync("wordpress/page-fields.json", "utf8"));
const fieldDefaults = ({ fields }) => Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.default]));
const siteContent = fieldDefaults(pages.site);
const contactContent = fieldDefaults(pages.contact);
const wholesaleContent = fieldDefaults(pages.wholesale);
const wholesale = {};
vm.runInNewContext(ts.transpileModule(readFileSync("src/lib/wholesale.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: wholesale, require: () => ({ products: [] }) });

function render(endpoint, query) {
    const exports = {};
    vm.runInNewContext(compiled, {
        exports, URL, process: { env: { NEXT_PUBLIC_CONTACT_ENDPOINT: endpoint } },
        require(name) {
            if (name === "react/jsx-runtime") return jsxRuntime;
            if (name === "react") return React;
            if (name === "next/navigation") return { usePathname: () => query ? "/lien-he/" : "/", useSearchParams: () => new URLSearchParams(query) };
            if (name === "@/data/page-content") return { siteContent, contactContent, wholesaleContent };
            if (name === "@/lib/wholesale") return wholesale;
            if (name === "@/data/contact") return { ZALO_URL: "https://zalo.me/0356597539" };
            if (name.endsWith("Button")) return { Button: ({ dark, fullWidth, className, ...props }) => jsxRuntime.jsx("button", { ...props, className: fullWidth ? "fullWidth" : className }) };
            if (name.endsWith("LinkMarker")) return { LinkMarker: () => null };
            if (name.endsWith(".css")) return { default: {}, __esModule: true };
            throw Error(name);
        },
    });
    return renderToStaticMarkup(jsxRuntime.jsx(exports.ContactForm, {}));
}

test("unconfigured contact form cannot silently send personal data to the current URL", () => {
    const html = render(undefined);
    assert.equal((html.match(/disabled=""/g) ?? []).length, 3);
    assert(html.includes("Soạn tin nhắn Zalo"));
    assert(html.includes(siteContent.site_contact_draft_hint));
    assert(html.includes('method="post"'));
    assert(html.includes('autoComplete="name"'));
    assert(html.includes('type="tel" autoComplete="tel"'));
    assert(!html.includes("action="));
});

test("quote links keep a recognized coffee category in the local consultation", () => {
    assert.ok(render(undefined, "hat=arabica").includes(`>${wholesaleContent.wholesale_contact_cta} · Arabica</p>`));
    assert.ok(render(undefined, "hat=robusta&mau-thu=1").includes(`>${wholesaleContent.wholesale_benefit_3_title} · Robusta</p>`));
    assert.doesNotMatch(render(undefined, "hat=unknown&mau-thu=1"), /data-contact-quote/);
    assert.doesNotMatch(render(undefined, "hat=unknown"), /data-contact-quote/);
});

test("the contact page includes a labeled message field for general enquiries", () => {
    const html = render("https://receiver.example/contact", "source=menu");
    assert.match(html, new RegExp(`<label[^>]*>${contactContent.contact_message_label}</label><textarea[^>]+name="needs"`));
    assert.doesNotMatch(html, /name="request"/);
});

test("contact, quote and sample forms share the short label without extra instructions", () => {
    for (const query of ["source=menu", "bao-gia=1", "hat=robusta&mau-thu=1"]) {
        const html = render(undefined, query);
        assert.match(html, /<label[^>]*>Nội dung<\/label><textarea[^>]+name="needs"/);
        for (const text of [siteContent.site_contact_draft_hint, wholesaleContent.wholesale_contact_title, wholesaleContent.wholesale_contact_intro]) {
            assert(!html.includes(text));
        }
    }
});

test("configured receiver uses a native POST contract without claiming success in advance", () => {
    const html = render(" https://receiver.example/contact ");
    assert(html.includes('action="https://receiver.example/contact"'));
    assert(html.includes('method="post"'));
    assert(html.includes('name="contactInfo"'));
    assert(html.includes('name="name"'));
    assert(html.includes("Nhận tư vấn"));
    assert(!html.includes("disabled="));
    assert(!html.includes("Soạn tin nhắn Zalo"));
});

test("invalid contact destinations keep personal details in the local draft", () => {
    for (const target of ["/api/contact", "http://receiver.example", "bad-url", "https://user@receiver.example/form"]) {
        const html = render(target);
        assert(html.includes("Soạn tin nhắn Zalo"));
        assert(!html.includes("action="));
    }
});
