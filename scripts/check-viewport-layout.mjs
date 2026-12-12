import assert from "node:assert/strict";
import fs from "node:fs";

// Also evaluated in the browser by the visual checks.
export function collectViewportLayout() {
    const measure = (selector) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return { width: rect.width, height: rect.height, top: rect.top + scrollY, position: getComputedStyle(element).position };
    };
    const canvas = document.querySelector("[data-coffee-canvas] canvas");
    const copies = [...document.querySelectorAll("[data-display-copy]")];
    const visibleHeaderHeight = Math.max(0, document.querySelector("[data-site-header]").getBoundingClientRect().bottom);
    return {
        width: innerWidth,
        height: innerHeight,
        stableHeight: document.querySelector("[data-scroll-viewport]").clientHeight,
        documentHeight: document.documentElement.scrollHeight,
        overflow: document.documentElement.scrollWidth - innerWidth,
        header: measure("[data-site-header]"),
        visibleHeaderHeight,
        scrollPaddingTop: parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart),
        hero: measure("[data-hero]"),
        origin: measure("[data-coffee-origin]"),
        canvas: measure("[data-coffee-canvas]"),
        coffeeFrame: measure("[data-coffee-frame]"),
        canvasMinimumHeight: canvas ? parseFloat(getComputedStyle(canvas.closest("[data-coffee-canvas]")).minHeight) : null,
        canvasPaddingTop: canvas ? parseFloat(getComputedStyle(canvas.closest("[data-coffee-canvas]")).paddingTop) : null,
        canvasBuffer: canvas ? [canvas.width, canvas.height] : null,
        canvasPixelRatio: canvas ? canvas.width / canvas.getBoundingClientRect().width : null,
        coffeeStage: measure("[data-coffee-stage]"),
        coffeeScene: measure("[data-coffee-scene]"),
        coffeeText: copies.length ? {
            openingVisible: getComputedStyle(copies[0]).visibility === "visible" && !copies[0].querySelector('[class*="__revealWord"]'),
            closingVisible: [...copies[1].classList].some((name) => name.includes("__copyVisible")),
            closingTop: copies[1].parentElement.getBoundingClientRect().top,
        } : null,
        gallery: measure("[data-process-gallery]"),
        feature: measure("[data-process-feature]"),
        featureClip: document.querySelector("[data-process-feature] img") ? getComputedStyle(document.querySelector("[data-process-feature] img")).clipPath : null,
        products: measure("#product-title"),
        productMedia: measure("[data-product-media]"),
        footer: measure("[data-site-footer]"),
    };
}

if (process.argv[1]?.endsWith("check-viewport-layout.mjs")) {
    const reports = JSON.parse(fs.readFileSync(process.argv[2] || ".next/viewport-layout/checks.json", "utf8"));
    assert(reports.length >= 3, "Capture desktop, mobile and a simulated toolbar resize");
    for (const report of reports) {
        const snapshot = report.after;
        const label = `${report.name} ${snapshot.width}×${snapshot.height}`;
        assert(snapshot.overflow <= 1, `${label}: horizontal overflow`);
        assert(Math.abs(snapshot.scrollPaddingTop - snapshot.visibleHeaderHeight) <= 1, `${label}: anchor clearance must match the visible header`);
        if (snapshot.hero) assert(Math.abs(snapshot.hero.top - snapshot.header.height) <= 1, `${label}: hero must start below the header`);
        if (report.revealed) assert.equal(snapshot.featureClip, "none", `${label}: completed sticky image must not remain clipped`);
        if (snapshot.feature) {
            const sticky = snapshot.width >= 768;
            assert.equal(snapshot.feature.position, sticky ? "sticky" : "relative", `${label}: gallery positioning`);
            const expectedHeight = sticky ? snapshot.stableHeight - snapshot.visibleHeaderHeight - 20 : (snapshot.feature.width * 5) / 4;
            assert(Math.abs(snapshot.feature.height - expectedHeight) <= 1, `${label}: gallery must fit below the header or keep its mobile aspect ratio`);
        }
        if (snapshot.canvas) {
            const [width, height] = snapshot.canvasBuffer;
            assert(Math.abs(width - snapshot.coffeeFrame.width * snapshot.canvasPixelRatio) <= 1, `${label}: canvas buffer width must preserve render resolution`);
            assert(Math.abs(height - snapshot.coffeeFrame.height * snapshot.canvasPixelRatio) <= 1, `${label}: canvas buffer height must preserve render resolution`);
            assert(Math.abs(width / height - snapshot.coffeeFrame.width / snapshot.coffeeFrame.height) < 0.005, `${label}: buffer aspect ratio`);
            assert.equal(snapshot.coffeeStage.position, "relative", `${label}: coffee stage must stay in document flow`);
            assert(snapshot.coffeeFrame.height >= snapshot.canvasMinimumHeight, `${label}: frame must respect 100vh minimum`);
            const expectedPaddingTop = snapshot.width < 768 ? 0 : snapshot.coffeeFrame.height / 2;
            assert(Math.abs(snapshot.canvasPaddingTop - expectedPaddingTop) <= 1, `${label}: top padding must match the responsive frame spacing`);
            assert(Math.abs(snapshot.canvas.height - snapshot.coffeeFrame.height - snapshot.canvasPaddingTop) <= 1, `${label}: padding must not stretch the render frame`);
            assert(Math.abs(snapshot.coffeeStage.height - snapshot.canvas.height) <= 1, `${label}: stage height must follow canvas`);
            assert(Math.abs(snapshot.coffeeScene.height - snapshot.canvas.height) <= 1, `${label}: scene height must follow canvas`);
            assert(snapshot.coffeeText.openingVisible, `${label}: opening copy stays visible`);
            assert.equal(snapshot.coffeeText.closingVisible, snapshot.coffeeText.closingTop <= snapshot.stableHeight * 0.7, `${label}: closing copy enters on scroll`);
        }
        if (snapshot.productMedia) assert(Math.abs(snapshot.productMedia.height - snapshot.productMedia.width) <= 1, `${label}: product media must be square`);
        if (report.before) {
            assert.notEqual(report.before.height, snapshot.height, `${label}: simulate a change in dynamic viewport height`);
            assert.equal(report.before.documentHeight, snapshot.documentHeight, `${label}: toolbar resize changed document height`);
            assert.equal(report.before.stableHeight, snapshot.stableHeight, `${label}: toolbar resize changed the stable reference`);
            for (const key of ["origin", "canvas", "gallery", "products", "productMedia"]) {
                if (!snapshot[key]) continue;
                for (const dimension of ["width", "height", "top"]) {
                    assert(Math.abs(report.before[key][dimension] - snapshot[key][dimension]) <= 1, `${label}: toolbar resize moved ${key}.${dimension}`);
                }
            }
        }
    }
    console.log(`Passed ${reports.length} viewport layout checks.`);
}
