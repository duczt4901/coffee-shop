import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(readFileSync("src/components/experience/coffee-experience-runtime.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
function classes() {
    const values = new Set();
    return { add: value => values.add(value), remove: (...names) => names.forEach(name => values.delete(name)),
        toggle(value, enabled) { if (enabled) values.add(value); else values.delete(value); }, has: value => values.has(value) };
}
function mount(reduced, mobile = false, nativeTimeline = false) {
    let sceneTop = 0, photoTop = 300, update, stopped = false, reverted = 0;
    const media = Object.assign(new EventTarget(), { matches: reduced });
    const copy = { classList: classes(), getBoundingClientRect: () => ({ bottom: 400, height: 140 }) };
    const photo = { getBoundingClientRect: () => ({ top: photoTop, height: 300 }) };
    const section = { classList: classes(), querySelector: selector => selector === "[data-coffee-scene]" ? scene : copy };
    const progress = [];
    const scene = { getBoundingClientRect: () => ({ top: sceneTop, height: 1000 }), querySelector: () => photo };
    const exports = {};
    vm.runInNewContext(source, { exports, CSS: { supports: () => nativeTimeline }, window: { matchMedia: query => query.includes("max-width") ? { matches: mobile } : media }, require(name) {
        if (name.endsWith("native-motion")) return { observeScroll(sync) { update = sync; sync(); return () => { stopped = true; }; } };
        if (name.endsWith("split-words")) return { splitWords: () => ({ words: [], revert() { reverted++; } }) };
        if (name.endsWith("scroll-viewport")) return { getScrollViewportHeight: () => 800 };
        if (name.endsWith(".css")) return { default: new Proxy({}, { get: (_, key) => key }) };
        return {};
    } });
    const cleanup = exports.setupCoffeeExperience(section, { current: { setProgress: value => progress.push(value) } });
    return { section, media, progress, cleanup, stopped: () => stopped, reverted: () => reverted,
        scroll(top, imageTop = photoTop) {
            sceneTop = top;
            photoTop = imageTop;
            update();
            return [copy.classList.has("copyVisible"), copy.classList.has("copyAbove")];
        } };
}

test("native scroll timelines leave bean motion to CSS while the copy still responds in both directions", () => {
    const scene = mount(false, false, true);
    assert.deepEqual(scene.scroll(-400), [false, true]);
    assert.deepEqual(scene.scroll(200), [true, false]);
    scene.media.matches = true;
    scene.media.dispatchEvent(new Event("change"));
    scene.cleanup();
    assert.deepEqual(scene.progress, []);
});

test("reduced motion keeps the same sticky copy sequence without rotating the model", () => {
    const normal = mount(false), reduced = mount(true);
    assert(normal.section.classList.has("animated"));
    assert(reduced.section.classList.has("animated"));
    for (const top of [800, 200, 0, -180, -400]) assert.deepEqual(reduced.scroll(top), normal.scroll(top));
    assert.equal(reduced.progress.length, 0);
    assert(normal.progress.length > 0);
    normal.cleanup();
    reduced.cleanup();
});

test("mobile opening copy stays until the product photo reaches its last line", () => {
    const desktop = mount(false), mobile = mount(false, true);
    assert.deepEqual(desktop.scroll(-180, 390), [false, true]);
    assert.deepEqual(mobile.scroll(-180, 390), [true, false]);
    assert.deepEqual(mobile.scroll(-220, 358), [false, true]);
    assert.deepEqual(mobile.scroll(-180, 390), [true, false]);
    desktop.cleanup();
    mobile.cleanup();
});

test("changing motion preference preserves sticky setup and releases listeners on unmount", () => {
    const scene = mount(false);
    scene.media.matches = true;
    scene.media.dispatchEvent(new Event("change"));
    assert.equal(scene.progress.at(-1), 0.5);
    const calls = scene.progress.length;
    scene.scroll(470);
    assert.equal(scene.progress.length, calls);
    assert(scene.section.classList.has("animated"));
    scene.cleanup();
    assert(scene.stopped());
    assert.equal(scene.reverted(), 1);
    assert(!scene.section.classList.has("animated"));
    const afterCleanup = scene.progress.length;
    scene.media.dispatchEvent(new Event("change"));
    assert.equal(scene.progress.length, afterCleanup);
});
