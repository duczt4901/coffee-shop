import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";

function load(file, imports = {}, globals = {}) {
    const exports = {};
    const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    });
    vm.runInNewContext(outputText, { exports, ...globals, require(name) {
        if (name in imports) return imports[name];
        if (name === "@/data/page-content") return load("src/data/page-content.ts");
        if (name === "@/data/page-images") return load("src/data/page-images.ts");
        if (name === "@/components/ui/SkeletonImage") return { SkeletonImage: () => null };
        if (name.endsWith(".css")) return { default: new Proxy({}, { get: (_, name) => name }), __esModule: true };
        throw new Error(`Unexpected dependency: ${name}`);
    } });
    return exports;
}

test("FAQ keeps native disclosures and category headings without misleading summary headings", () => {
    const Pass = ({ children }) => children;
    const content = load("src/data/page-content.ts");
    const faq = load("src/data/faq.ts", {
        "./page-content": content,
        "@/lib/product-copy": load("src/lib/product-copy.ts"),
        "@/lib/shipping-copy": { formatShippingCopy: text => text },
    });
    const { FaqContent } = load("src/app/faq/FaqContent.tsx", {
        react: React, "react/jsx-runtime": jsxRuntime,
        "next/link": ({ href, children }) => React.createElement("a", { href }, children),
        "@/data/products": load("src/data/products.ts"),
        "@/lib/product-url": load("src/lib/product-url.ts"),
        "@/data/faq": faq,
        "@/lib/smooth-scroll": { getSmoothScroll: () => undefined },
        "@/components/ui/EditorialReveal": { EditorialReveal: Pass, RevealLink: ({ href, children }) => React.createElement("a", { href }, children) },
        "@/components/ui/Dropdown": { Dropdown: () => null },
        "@/components/ui/useEnhancedDisclosure": { useEnhancedDisclosure: () => ({ detailsRef: {}, panelRef: {}, enhanced: false, open: false, nativeOpen: false, setOpen() {} }) },
    });
    const html = renderToStaticMarkup(React.createElement(FaqContent));
    const summaries = html.match(/<summary\b[\s\S]*?<\/summary>/g);
    assert.equal(summaries.length, faq.faqGroups.flatMap(group => group.questions).length);
    summaries.forEach((summary) => {
        assert.doesNotMatch(summary, /<h[1-6]\b/);
        assert.match(summary, /data-reveal-title="true" class="questionRow"/);
    });
    assert.match(html, /<h2[^>]*id="ca-phe-title"/);
    assert.doesNotMatch(html, /id="[^"]*-answer"[^>]*(?:inert|aria-hidden="true")/);
});
