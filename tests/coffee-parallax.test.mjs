import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import vm from "node:vm";
import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const layers = JSON.parse(readFileSync("src/data/coffee-parallax.json", "utf8"));
const source = ts.transpileModule(readFileSync("src/components/experience/CoffeeParallaxScene.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;

const pageImages = {};
vm.runInNewContext(ts.transpileModule(readFileSync("src/data/page-images.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: pageImages });

function load(react, homeImages = pageImages.homeImages) {
    const exports = {};
    vm.runInNewContext(source, { exports, require(name) {
        if (name === "react") return react;
        if (name === "react/jsx-runtime") return jsxRuntime;
        if (name.endsWith("coffee-parallax.json")) return layers;
        if (name === "@/data/page-images") return { homeImages };
        if (name.endsWith(".css")) return { __esModule: true, default: new Proxy({}, { get: (_, key) => key }) };
        throw Error(`Unexpected runtime dependency: ${name}`);
    } });
    return exports.CoffeeParallaxScene;
}

test("server HTML contains the shared product photo and three independent bean layers", () => {
    const Scene = load(React);
    const html = renderToStaticMarkup(React.createElement(Scene, { ref: null }));
    assert.equal((html.match(/<picture>/g) ?? []).length, 4);
    assert.doesNotMatch(html, /<svg\b|coffee-label-original\.webp/, "labels are part of the product photograph");
    assert.deepEqual([...html.matchAll(/data-coffee-layer="([^"]+)"/g)].map(match => match[1]), ["back", "products", "middle", "front"]);
    assert.doesNotMatch(html, /<canvas[\s>]|\.glb|data-coffee-layer="background"/);
    assert.match(html, /data-parallax-ready="false"/);
    assert(html.includes(layers.desktop.products.src), "the current studio selection resolves to the new local cutout");
    for (const variant of ["desktop", "mobile"]) for (const layer of ["middle", "back", "front"]) assert(html.includes(layers[variant][layer].src));
    const nextImage = "/images/pages/wp-999-replacement.webp";
    const ChangedScene = load(React, { ...pageImages.homeImages, home_image_scene_products: nextImage });
    const changed = renderToStaticMarkup(React.createElement(ChangedScene, { ref: null }));
    assert(changed.includes(nextImage), "future WordPress image selections must remain editable");
});

test("active layers retain alpha, dimensions and a small WebP payload", async () => {
    for (const variant of ["desktop", "mobile"]) {
        let total = 0;
        for (const name of ["products", "back", "middle", "front"]) {
            const image = layers[variant][name];
            const bytes = readFileSync(`public${image.src}`);
            const metadata = await sharp(bytes).metadata();
            const stats = await sharp(bytes).stats();
            assert.equal(metadata.format, "webp");
            assert.equal(metadata.hasAlpha, true);
            assert.equal(metadata.width, image.width);
            assert.equal(metadata.height, image.height);
            assert.equal(bytes.length, image.bytes);
            assert.equal(stats.channels[3].min, 0);
            assert(stats.channels[3].max > 0);
            total += bytes.length;
        }
        assert(total < 1_000_000);
    }
});

test("the wall is transparent while the tabletop and products remain visible", async () => {
    const { data, info } = await sharp(`public${layers.desktop.products.src}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const alpha = (x, y) => data[(Math.floor(y * info.height) * info.width + Math.floor(x * info.width)) * 4 + 3];
    assert.equal(alpha(0.02, 0.10), 0);
    assert.equal(alpha(0.52, 0.10), 0);
    assert(alpha(0.07, 0.88) >= 240, "the table and its cast shadows must remain opaque");
    assert(alpha(0.36, 0.20) >= 250, "the blue bag must remain visible");
});

test("scroll only updates bounded CSS progress; cached loads and errors keep a usable image", () => {
    const refs = [], writes = [], attributes = new Set();
    let index = 0, status = "loading", effect, handle;
    const Scene = load({
        useRef(value) { return refs[index++] ??= { current: value }; },
        useState: () => [status, value => { status = typeof value === "function" ? value(status) : value; }],
        useEffect: callback => { effect = callback; },
        useImperativeHandle: (_ref, create) => { handle = create(); },
    });
    const render = () => { index = 0; return Scene({ ref: null }); };
    let tree = render();
    const images = [];
    refs[0].current = { querySelectorAll: () => images, style: { setProperty: (name, value) => writes.push([name, value]) }, toggleAttribute(name, value) { if (value) attributes.add(name); else attributes.delete(name); } };
    effect();
    tree = render();
    assert.equal(tree.props["data-parallax-ready"], false, "wait for the shared product photo before revealing beans");
    images.push({ complete: true, naturalWidth: 300, dataset: { coffeeLayer: "products" } });
    effect();
    tree = render();
    assert.equal(tree.props["data-parallax-ready"], true);
    handle.setProgress(0.5); handle.setProgress(0.5);
    assert.equal(writes.length, 1);
    assert.equal(writes[0][1], "0");
    assert(attributes.has("data-parallax-active"));
    handle.setProgress(2);
    assert.equal(writes.at(-1)[1], "0.5");
    assert(!attributes.has("data-parallax-active"));
    const pictures = tree.props.children.props.children.props.children;
    const product = pictures.find(item => item.key === "products").props.children.props.children[1];
    product.props.onError({});
    tree = render();
    assert.equal(tree.props["data-parallax-fallback"], true);
    const fallback = tree.props.children.props.children.props.children;
    assert.equal(fallback.length, 1);
    const fallbackImage = fallback[0].props.children.props.children[1];
    assert.equal(fallbackImage.props.src, layers.desktop.products.src);
    fallbackImage.props.onLoad();
    assert.equal(status, "fallback");
});
