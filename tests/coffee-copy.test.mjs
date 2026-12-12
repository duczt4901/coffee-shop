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
function mount(reduced) {
    let closingTop = 800, update, stopped = false, reverted = 0;
    const media = Object.assign(new EventTarget(), { matches: reduced });
    const opening = { classList: classes() };
    const closing = { classList: classes(), parentElement: { getBoundingClientRect: () => ({ top: closingTop }) } };
    const scene = { getBoundingClientRect: () => ({ top: -500, height: 1800 }) };
    const elements = { "[data-coffee-scene]": scene, '[data-display-copy="opening"]': opening, '[data-display-copy="closing"]': closing };
    const section = { classList: classes(), querySelector: selector => elements[selector] };
    const progress = [];
    const exports = {};
    vm.runInNewContext(source, { exports, window: { matchMedia: () => media }, require(name) {
        if (name.endsWith("native-motion")) return { observeScroll(sync) { update = sync; sync(); return () => { stopped = true; }; } };
        if (name.endsWith("split-words")) return { splitWords(element) {
            assert.equal(element, closing);
            return { words: [], revert() { reverted++; } };
        } };
        if (name.endsWith("scroll-viewport")) return { getScrollViewportHeight: () => 800 };
        if (name.endsWith(".css")) return { default: new Proxy({}, { get: (_, key) => key }) };
        return {};
    } });
    const cleanup = exports.setupCoffeeExperience(section, { current: { setProgress: value => progress.push(value) } });
    return { section, media, progress, cleanup, stopped: () => stopped, reverted: () => reverted,
        scroll(top) { closingTop = top; update(); return closing.classList.has("copyVisible"); } };
}

test("opening copy is always unsplit and closing copy enters at the same threshold in reduce motion", () => {
    const normal = mount(false), reduced = mount(true);
    assert(normal.section.classList.has("animated"));
    assert(reduced.section.classList.has("animated"));
    for (const [top, entered] of [[800, false], [561, false], [560, true], [470, true], [-100, true], [800, false]]) {
        assert.equal(normal.scroll(top), entered);
        assert.equal(reduced.scroll(top), entered);
    }
    assert.equal(reduced.progress.length, 0);
    assert(normal.progress.length > 0);
    normal.cleanup();
    reduced.cleanup();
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
