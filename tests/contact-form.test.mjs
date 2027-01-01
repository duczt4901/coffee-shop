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
const feedback = {};
vm.runInNewContext(ts.transpileModule(readFileSync("src/components/ui/useButtonFeedback.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: feedback, require: () => React });
const fieldDefaults = ({ fields }) => Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.default]));
const siteContent = fieldDefaults(pages.site);
const contactContent = fieldDefaults(pages.contact);
const wholesaleContent = fieldDefaults(pages.wholesale);
const wholesale = {};
vm.runInNewContext(ts.transpileModule(readFileSync("src/lib/wholesale.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: wholesale, require: () => ({ products: [] }) });

const topics = {};
vm.runInNewContext(ts.transpileModule(readFileSync("src/lib/contact-topics.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: topics });

function render(query) {
    const exports = {};
    vm.runInNewContext(compiled, {
        exports, URL,
        require: function require(name) {
            if (name === "react/jsx-runtime") return jsxRuntime;
            if (name === "react") return React;
            if (name === "./SelectField") {
                const field = {};
                vm.runInNewContext(ts.transpileModule(readFileSync("src/components/ui/SelectField.tsx", "utf8"), {
                    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
                }).outputText, { exports: field, require });
                return field;
            }
            if (name.endsWith("/Chevron")) return { ChevronDownIcon: () => null };
            if (name === "next/navigation") return { usePathname: () => query ? "/lien-he/" : "/", useSearchParams: () => new URLSearchParams(query) };
            if (name === "@/data/page-content") return { siteContent, contactContent, wholesaleContent };
            if (name === "@/lib/wholesale") return wholesale;
            if (name === "@/lib/contact-topics") return topics;
            if (name === "@/lib/analytics") return { measure() {} };
            if (name === "@/lib/checkout-turnstile") return {};
            if (name === "@/components/ui/useButtonFeedback") return feedback;
            if (name.endsWith("Button")) return { Button: ({ dark, fullWidth, className, feedback, ...props }) => jsxRuntime.jsx("button", { ...props, className: fullWidth ? "fullWidth" : className }) };
            if (name.endsWith("LinkMarker")) return { LinkMarker: () => null };
            if (name.endsWith(".css")) return { default: {}, __esModule: true };
            throw Error(name);
        },
    });
    return renderToStaticMarkup(jsxRuntime.jsx(exports.ContactForm, { contactPage: query !== undefined }));
}

test("footer explains consultation consent below the submit button", () => {
    const html = render();
    assert.match(html, /method="post" action="\/api\/contact"|action="\/api\/contact" method="post"/);
    assert.match(html, /name="topic"[\s\S]*name="needs"[\s\S]*<\/button>[\s\S]*Khi bấm[\s\S]*href="\/bao-mat\/"/);
    assert.doesNotMatch(html, /type="checkbox"/);
    assert.match(html, /Nhận tư vấn/);
    assert.doesNotMatch(html, /Soạn tin nhắn Zalo/);
});

test("contact links select the requested topic and preserve legacy wholesale links", () => {
    for (const [query, topic] of [["", "ca-phe"], ["chu-de=don-hang", "don-hang"], ["bao-gia=1", "ban-si"], ["hat=arabica", "ban-si"], ["hat=robusta&mau-thu=1", "mau-thu"]]) {
        const html = render(query);
        assert.match(html, new RegExp('name="topic" value="' + topic + '"'));
        assert.match(html, /role="combobox"/);
        assert.doesNotMatch(html, /type="search"/);
    }
    assert.match(render("hat=arabica"), />Arabica<\/p>/);
});
