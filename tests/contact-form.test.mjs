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

const siteContent = Object.fromEntries(Object.entries(JSON.parse(readFileSync("wordpress/page-fields.json", "utf8")).site.fields).map(([key, field]) => [key, field.default]));

function render(endpoint) {
    const exports = {};
    vm.runInNewContext(compiled, {
        exports, process: { env: { NEXT_PUBLIC_CONTACT_ENDPOINT: endpoint } },
        require(name) {
            if (name === "react/jsx-runtime") return jsxRuntime;
            if (name === "react") return React;
            if (name === "@/data/page-content") return { siteContent };
            if (name === "@/data/contact") return { ZALO_URL: "https://zalo.me/0356597539" };
            if (name.endsWith("Button")) return { Button: ({ fullWidth, className, ...props }) => jsxRuntime.jsx("button", { ...props, className: fullWidth ? "fullWidth" : className }) };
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
    assert(html.includes("Nhận tư vấn"));
    assert(html.includes('method="post"'));
    assert(html.includes('autoComplete="name"'));
    assert(html.includes('type="tel" autoComplete="tel"'));
    assert(!html.includes("action="));
});

test("configured receiver uses a native POST contract without claiming success in advance", () => {
    const html = render(" /api/contact ");
    assert(html.includes('action="/api/contact"'));
    assert(html.includes('method="post"'));
    assert(html.includes('name="contactInfo"'));
    assert(html.includes('name="name"'));
    assert(html.includes("Nhận tư vấn"));
    assert(!html.includes("disabled="));
    assert(!html.includes("Soạn tin nhắn Zalo"));
});
