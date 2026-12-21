import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

const compiled = ts.transpileModule(readFileSync(new URL("../src/lib/reveal.ts", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
});
const { REVEAL, isRevealVisible } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputText).toString("base64")}`);

test("text and images use a 150 ms stagger with the original duration and easing", () => {
    assert.equal(REVEAL.elementStagger, 150);
    assert.equal(REVEAL.duration, 1600);
    assert.equal(REVEAL.easing, "cubic-bezier(0.22, 1, 0.36, 1)");
});

test("text and images enter at 90%, without revealing content outside the viewport", () => {
    assert.equal(isRevealVisible({ top: 901, height: 100 }, 1000), false);
    assert.equal(isRevealVisible({ top: 899, height: 100 }, 1000), true);
    assert.equal(isRevealVisible({ top: -101, height: 200 }, 1000), false);
    assert.equal(isRevealVisible({ top: -99, height: 200 }, 1000), true);
    assert.equal(isRevealVisible({ top: 500, height: 0 }, 1000), false);
});

test("visible content at the page end reveals even when its normal trigger is unreachable", () => {
    assert.equal(isRevealVisible({ top: 950, height: 30 }, 1000), false);
    assert.equal(isRevealVisible({ top: 950, height: 30 }, 1000, true), true);
    assert.equal(isRevealVisible({ top: 1001, height: 30 }, 1000, true), false);
    assert.equal(isRevealVisible({ top: -31, height: 30 }, 1000, true), false);
});
