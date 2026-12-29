import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

const runtime = process.env.QA_NODE_MODULES || 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules';
const require = createRequire(path.join(runtime, 'qa-loader.cjs'));
const { chromium, firefox, webkit } = require('playwright');
const root = path.resolve(process.argv[2] || 'out');
const phase = process.argv[3] || 'baseline';
const evidence = path.resolve('output/experience-2026-11-16', phase);
await fs.mkdir(evidence, { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.txt': 'text/plain', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.xml': 'application/xml' };
const server = http.createServer(async (req, res) => {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return; }
    let file;
    try {
        file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
        if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
        if ((await fs.stat(file)).isDirectory()) file = path.join(file, 'index.html');
        const size = (await fs.stat(file)).size;
        res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
        const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
        if (range) {
            const start = Number(range[1]), end = Math.min(size - 1, range[2] ? Number(range[2]) : size - 1);
            if (start > end) { res.writeHead(416); res.end(); return; }
            res.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes' });
            if (req.method === 'HEAD') res.end(); else fsSync.createReadStream(file, { start, end }).pipe(res);
            return;
        }
        res.setHeader('Content-Length', size);
        if (req.method === 'HEAD') res.end(); else fsSync.createReadStream(file).pipe(res);
    } catch {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        try { res.end(await fs.readFile(path.join(root, '404.html'))); } catch { res.end('Not found'); }
    }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const report = { phase, root, at: new Date().toISOString(), environment: {}, captures: [], scenarios: [], errors: [], limitations: ['Chrome headless là emulation, không phải điện thoại thật.', 'Server kiểm thử phục vụ export, không mô phỏng Worker API hoặc CDN/cache production.', 'Số đo lab không phải Core Web Vitals p75.'] };
const record = async (name, run) => {
    try { const result = await run(); report.scenarios.push({ name, passed: true, result }); console.log(`PASS ${name}`); return result; }
    catch (error) { report.scenarios.push({ name, passed: false, error: error.stack }); console.log(`FAIL ${name}: ${error.message}`); }
};
const browser = await chromium.launch({ headless: true, executablePath: process.env.QA_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
report.environment.chromium = await browser.version();
for (const [name, type] of Object.entries({ firefox, webkit })) {
    try { const candidate = await type.launch({ headless: true }); report.environment[name] = await candidate.version(); await candidate.close(); }
    catch (error) { report.environment[name] = { available: false, reason: error.message.split('\n')[0] }; }
}
const instrument = () => {
    window.__qa = { animations: [], tasks: [], shifts: [], paints: [], events: [], loafs: [], errors: [] };
    const original = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
        window.__qa.animations.push({ at: performance.now(), path: location.pathname, target: this.getAttribute('data-reveal-curtain') !== null ? 'curtain' : this.hasAttribute('data-page-reveal') ? 'page-reveal' : this.hasAttribute('data-brand-mark') ? 'brand-mark' : this.hasAttribute('data-reveal-brand') ? 'loading-brand' : this.hasAttribute('data-site-header') ? 'header' : this.hasAttribute('data-brand-text') ? 'brand-text' : this.tagName, heading: this.closest('h1')?.textContent, revealState: document.querySelector('[data-page-reveal]')?.dataset.revealState, frames, options });
        return original.call(this, frames, options);
    };
    for (const type of ['longtask', 'layout-shift', 'largest-contentful-paint']) {
        if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
        new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
                if (type === 'longtask') window.__qa.tasks.push({ start: entry.startTime, duration: entry.duration });
                if (type === 'layout-shift') window.__qa.shifts.push({ value: entry.value, recentInput: entry.hadRecentInput, sources: entry.sources.map(s => ({ tag: s.node?.tagName ?? null, label: s.node?.hasAttribute?.('data-hero-video-control') ? 'video-control' : s.node?.getAttribute?.('aria-label') ?? null, previous: s.previousRect.toJSON(), current: s.currentRect.toJSON() })) });
                if (type === 'largest-contentful-paint') window.__qa.paints.push({ start: entry.startTime, tag: entry.element?.tagName, url: entry.url });
            }
        }).observe({ type, buffered: true });
    }
    if (PerformanceObserver.supportedEntryTypes.includes('event')) new PerformanceObserver(list => {
        window.__qa.events.push(...list.getEntries().filter(e => e.interactionId).map(e => ({ name: e.name, duration: e.duration, inputDelay: e.processingStart - e.startTime, processingDuration: e.processingEnd - e.processingStart })));
    }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) new PerformanceObserver(list => {
        window.__qa.loafs.push(...list.getEntries().map(e => ({ start: e.startTime, duration: e.duration, blockingDuration: e.blockingDuration, renderStart: e.renderStart, styleAndLayoutStart: e.styleAndLayoutStart, scripts: e.scripts.map(s => ({ duration: s.duration, forcedStyleAndLayoutDuration: s.forcedStyleAndLayoutDuration, sourceURL: s.sourceURL, sourceFunctionName: s.sourceFunctionName, invoker: s.invoker, invokerType: s.invokerType })) })));
    }).observe({ type: 'long-animation-frame', buffered: true });
};
const makeContext = async options => {
    const context = await browser.newContext({ deviceScaleFactor: 1, ...options });
    await context.addInitScript(instrument);
    // Mode A stills compare the poster; the video is independently tested as media behavior.
    await context.route('**/*.mp4', route => route.abort());
    return context;
};
const mockCheckoutConfig = async context => {
    await context.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', route => route.fulfill({
        contentType: 'application/javascript',
        body: 'window.turnstile = {render(_, options) {this.callback = options.callback; return "qa";}, execute() {this.callback("QA-ONLY");}, remove() {}};',
    }));
    await context.route('**/api/checkout-config', route => route.fulfill({
        json: { enabled: true, shippingFee: null, freeShippingThreshold: 500000, turnstileSiteKey: 'qa-site-key' },
    }));
};
const ready = async page => {
    await page.waitForFunction(() => [...document.querySelectorAll('[data-page-reveal]')].every(e => e.hidden || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden'), null, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector('[data-site-header]')?.dataset.menuEnhanced === 'true');
};
const settle = async page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const measure = async page => page.evaluate(() => {
    const rect = selector => [...document.querySelectorAll(selector)].map(element => {
        const bounds = element.getBoundingClientRect(), style = getComputedStyle(element);
        return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height, documentTop: bounds.y + scrollY, transform: style.transform, position: style.position, font: style.fontFamily, fontSize: style.fontSize };
    });
    return { route: location.pathname, viewport: [innerWidth, innerHeight], scrollY, documentHeight: document.documentElement.scrollHeight, overflow: document.documentElement.scrollWidth - innerWidth, locked: document.documentElement.style.overflow === 'hidden', inert: [...document.querySelectorAll('[data-site-content],main,[data-site-footer]')].map(e => e.inert), revealCount: document.querySelectorAll('[data-page-reveal]:not([hidden])').length, routeCoverOpacity: Number(getComputedStyle(document.querySelector('[data-route-transition]')).opacity), header: rect('[data-site-header]'), logo: rect('[data-site-header] a[aria-label="Là Vườn Coffee"]'), h1: rect('main h1'), hero: rect('[data-hero]'), scene: rect('[data-coffee-canvas]'), origin: rect('[data-coffee-origin]'), productMedia: rect('[data-product-media]'), footer: rect('[data-site-footer]'), main: rect('main'), menu: rect('#site-navigation'), drawer: rect('#site-navigation [class*="drawer"]'), menuLinks: rect('#site-navigation nav[aria-label="Điều hướng chính"] a'), hamburgerLines: rect('[data-site-header] summary i'), closeIcon: rect('[data-menu-close] svg'), faqQuestions: rect('summary[id$="-question"]'), active: document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName };
});
const capture = async (page, name) => {
    await page.waitForLoadState('networkidle');
    await page.evaluate(async () => {
        for (let pass = 0; pass < 3; pass++) {
            const running = document.getAnimations().filter(animation => animation.timeline === document.timeline && animation.playState === 'running' && Number.isFinite(animation.effect.getTiming().iterations));
            if (!running.length) break;
            await Promise.allSettled(running.map(animation => animation.finished));
        }
    });
    const data = await measure(page);
    const file = `${name}.png`;
    await page.screenshot({ path: path.join(evidence, file) });
    report.captures.push({ name, file, data });
    return data;
};
const mainProduct = '/san-pham/ca-phe-robusta-lam-dong/';

try {
    if (phase.startsWith('typography-')) {
        const routes = fsSync.readdirSync(root, { recursive: true })
            .filter(file => file.endsWith('.html'))
            .map(file => `/${file.split(path.sep).map(encodeURIComponent).join('/').replace(/(^|\/)index\.html$/, '$1')}`);
        const menuLinks = '#site-navigation nav[aria-label="Điều hướng chính"] a';
        for (const viewport of [{ width: 320, height: 700 }, { width: 1280, height: 800 }]) {
            const context = await browser.newContext({ viewport, javaScriptEnabled: false, reducedMotion: 'reduce' });
            try {
                const page = await context.newPage();
                for (const route of routes) {
                    await record(`${viewport.width}px ${route}: site typography`, async () => {
                        assert.equal((await page.goto(base + route))?.status(), 200);
                        const result = await page.evaluate(async ({ isHome, menuLinks }) => {
                            await document.fonts.ready;
                            const cormorant = element => /cormorant/i.test(getComputedStyle(element).fontFamily);
                            const homeCopy = '[data-section="coffee-processing"] :is([class*="sectionKicker"], [class*="storyKicker"], [class*="storyTitle"]), [data-coffee-experience] [data-display-copy]';
                            const footerLabels = '#footer-explore-title, #footer-menu-title, #footer-contact-title';
                            const heading = `h1, h2:not(${footerLabels}, #product-information-title, #product-specs-title)`;
                            const productCopy = '[data-section="explore"] h3';
                            const footerLinks = 'nav[aria-labelledby="footer-explore-title"] a';
                            const display = `${heading}, ${productCopy}, ${footerLinks}, ${menuLinks}, [data-product-details] h3${isHome ? `, ${homeCopy}` : ''}`;
                            const extra = [...document.body.querySelectorAll('*')].filter(element => !element.closest(display) && cormorant(element));
                            const displayElements = [...document.querySelectorAll(display)];
                            const footer = document.querySelector('[data-site-footer]');
                            const footerLabelStyles = [...footer.querySelectorAll(footerLabels)].map(label => {
                                const { fontFamily, fontWeight } = getComputedStyle(label);
                                return { fontFamily, fontWeight };
                            });
                            const { fontFamily, fontWeight } = getComputedStyle(document.body);
                            return {
                                extra: extra.map(element => element.tagName + (element.id ? `#${element.id}` : '')),
                                displayElements: displayElements.length,
                                homeCopy: document.querySelectorAll(homeCopy).length,
                                missing: displayElements.filter(element => !cormorant(element)).map(element => element.textContent.trim()),
                                fontFamily,
                                fontWeight,
                                footerWeight: getComputedStyle(footer).fontWeight,
                                footerLabelStyles,
                                overflow: document.documentElement.scrollWidth - innerWidth,
                            };
                        }, { isHome: route === '/', menuLinks });
                        assert.match(result.fontFamily, /lexend/i);
                        assert.equal(result.fontWeight, '300');
                        assert.equal(result.homeCopy, route === '/' ? 5 : 0);
                        assert.deepEqual(result.extra, [], 'Unexpected Cormorant');
                        assert.deepEqual(result.missing, [], 'Missing Cormorant');
                        assert.equal(result.footerWeight, '400');
                        assert.equal(result.footerLabelStyles.length, 3);
                        for (const label of result.footerLabelStyles) {
                            assert.match(label.fontFamily, /lexend/i);
                            assert.equal(label.fontWeight, '400');
                        }
                        assert(result.overflow <= 1, `${result.overflow}px horizontal overflow`);
                        if (route.startsWith('/san-pham/') && route !== '/san-pham/') {
                            assert.ok((await page.locator('#product-information-title').textContent()).trim());
                            assert.match(await page.locator('#product-information-title').evaluate(e => getComputedStyle(e).fontFamily), /lexend/i);
                            assert.equal(await page.getByText('Thông số sản phẩm', { exact: true }).count(), 0);
                            const specRows = page.locator('dl[data-product-specs] > div');
                            assert.equal(await specRows.count(), 6);
                            assert.ok(await specRows.evaluateAll(rows => rows.every(row => getComputedStyle(row).borderTopWidth === '1px')), 'Keep the separators between coffee specifications');
                            const purchaseControls = page.locator('[name="product-weight"] + span, [data-product-wholesale] a, [data-product-purchase-bar] button');
                            assert.ok(await purchaseControls.evaluateAll(controls => controls.every(control => {
                                const style = getComputedStyle(control);
                                return style.borderWidth === '0px' && style.borderRadius === '0px' && !style.boxShadow.includes('inset');
                            })), 'Purchase controls are square and borderless');
                            assert.equal(await page.locator('[data-product-purchase-hero] details').count(), 0);
                            const offers = page.locator('[data-product-wholesale] a');
                            assert.equal(await offers.count(), 2);
                            assert.match(await offers.first().getAttribute('href'), /\?hat=.+#footer-consultation-title$/);
                            assert.match(await offers.last().getAttribute('href'), /&mau-thu=1#footer-consultation-title$/);
                            const explore = page.locator('[data-section="explore"]');
                            assert.equal(await explore.locator('a').count(), 3);
                            assert.equal(await explore.locator('[data-reveal], [data-reveal-pending], [data-image-reveal-pending]').count(), 0);
                            assert.equal(await explore.locator('header [data-brand-mark]').count(), 1);
                            assert.equal(await explore.locator('a [data-brand-mark]').count(), 6);
                            assert.equal(await page.locator('[data-product-purchase-bar] svg, #purchase-dialog').count(), 0);
                            const frame = await page.evaluate(() => {
                                const bounds = selector => document.querySelector(selector).getBoundingClientRect();
                                const header = bounds('[data-site-header]');
                                const product = bounds('[data-page="product"]');
                                const media = bounds('[data-product-media]');
                                const related = bounds('[data-section="related-products"] ul');
                                const cards = bounds('[data-section="explore"] ul');
                                const wholesale = bounds('[data-product-wholesale]');
                                return {
                                    insets: [media.left, cards.left, related.left, innerWidth - wholesale.right, innerWidth - related.right],
                                    gutter: product.left, gap: media.top - header.bottom,
                                    controls: getComputedStyle(document.querySelector('[data-product-wholesale] a')).fontFamily,
                                };
                            });
                            assert(frame.gap >= 0 && frame.insets.every(value => Math.abs(value - frame.gutter) < 1), 'Product sections align below the site header and share the global gutter');
                            assert.match(frame.controls, /lexend/i);
                            const summaries = page.locator('[data-section="faq"] summary');
                            assert.equal(await summaries.count(), 3);
                            const rows = await summaries.evaluateAll(elements => elements.map(summary => {
                                const row = summary.firstElementChild;
                                const label = row.querySelector('[data-reveal="block"]').getBoundingClientRect();
                                const marker = row.lastElementChild.getBoundingClientRect();
                                return { gap: marker.left - label.right, height: row.offsetHeight };
                            }));
                            for (const row of rows) {
                                assert(row.gap > 0 && row.height >= 58, 'Accordion marker sits after the label within a padded row');
                            }
                            const first = summaries.first();
                            const snapshot = () => first.evaluate(summary => ({
                                open: summary.parentElement.open,
                                marker: getComputedStyle(summary.firstElementChild.lastElementChild, '::after').transform,
                            }));
                            const closed = await snapshot();
                            assert.equal(closed.open, false);
                            await first.press('Enter');
                            const opened = await snapshot();
                            assert.equal(opened.open, true);
                            assert.notEqual(opened.marker, closed.marker);
                            await first.press('Space');
                            assert.deepEqual(await snapshot(), closed);
                        }
                        if (route === '/') {
                            await page.getByLabel('Mở menu', { exact: true }).click();
                            await page.evaluate(() => document.fonts.ready);
                            const clippedLinks = await page.locator(menuLinks).evaluateAll(links => links.filter(link => {
                                const bounds = link.parentElement.getBoundingClientRect();
                                const range = document.createRange();
                                range.selectNodeContents(link.querySelector('span'));
                                return [...range.getClientRects()].some(rect => rect.right > bounds.right + 1);
                            }).map(link => link.textContent.trim()));
                            assert.deepEqual(clippedLinks, [], 'Menu labels are clipped');
                        }
                        return result;
                    });
                }
            } finally {
                await context.close();
            }
        }
    } else if (phase.startsWith('home-dom-')) {
        for (const [label, viewport] of [['desktop', { width: 1280, height: 800 }], ['tablet', { width: 768, height: 1024 }], ['mobile', { width: 390, height: 844 }], ['compact', { width: 320, height: 700 }]]) {
            await record(`${label}: home DOM and static delivery`, async () => {
                const context = await makeContext({ viewport, isMobile: label !== 'desktop', hasTouch: label !== 'desktop' });
                try {
                    const page = await context.newPage();
                    const errors = [], apiRequests = [];
                    page.on('pageerror', error => errors.push(error.message));
                    page.on('request', request => {
                        const url = new URL(request.url());
                        if (url.pathname.startsWith('/api/')) apiRequests.push(url.pathname);
                    });
                    assert.equal((await page.goto(base + '/'))?.status(), 200);
                    await ready(page);
                    await capture(page, `${label}-home`);
                    const metrics = await page.evaluate(() => {
                        const main = document.querySelector('main');
                        const elements = [...main.querySelectorAll('*')];
                        const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
                        return {
                            mainCount: document.querySelectorAll('main').length,
                            mainElements: elements.length,
                            documentElements: document.querySelectorAll('*').length,
                            maxMainDepth: Math.max(...elements.map(element => {
                                let depth = 0;
                                for (let parent = element; parent !== main; parent = parent.parentElement) depth++;
                                return depth;
                            })),
                            duplicateIds: ids.filter((id, index) => ids.indexOf(id) !== index),
                            brokenLabels: [...main.querySelectorAll('[aria-labelledby]')].flatMap(element =>
                                element.getAttribute('aria-labelledby').split(/\s+/).filter(id => !document.getElementById(id))),
                            headings: [...main.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(element => ({ tag: element.tagName, id: element.id, text: element.textContent.trim() })),
                            mainLinks: [...main.querySelectorAll('a[href]')].map(anchor => ({ href: anchor.getAttribute('href'), text: anchor.textContent.trim() })),
                            mainImages: [...main.querySelectorAll('img')].map(image => ({ src: image.getAttribute('src'), alt: image.alt })),
                            overflow: document.documentElement.scrollWidth - innerWidth,
                            lcpMs: Math.round(window.__qa.paints.at(-1)?.start ?? 0),
                            jsBytes: performance.getEntriesByType('resource').filter(entry => new URL(entry.name).pathname.endsWith('.js'))
                                .reduce((bytes, entry) => bytes + entry.decodedBodySize, 0),
                        };
                    });
                    assert.equal(metrics.mainCount, 1);
                    assert.equal(metrics.headings.filter(heading => heading.tag === 'H1').length, 1);
                    assert(metrics.overflow <= 1, `${metrics.overflow}px horizontal overflow`);
                    assert.deepEqual(metrics.duplicateIds, []);
                    assert.deepEqual(metrics.brokenLabels, []);
                    assert.deepEqual(errors, []);
                    assert.deepEqual(apiRequests, []);
                    return metrics;
                } finally {
                    await context.close();
                }
            });
        }
        await record('no JS: public pages expose the main landmark and unique H1', async () => {
            const routes = ['/', '/san-pham/', mainProduct, '/cau-chuyen/', '/ve-chung-toi/', '/faq/', '/lien-he/', '/cung-cap/'];
            const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
            try {
                const page = await context.newPage();
                for (const route of routes) {
                    assert.equal((await page.goto(base + route, { waitUntil: 'domcontentloaded' }))?.status(), 200, route);
                    assert.equal(await page.getByRole('main').count(), 1, route);
                    const title = page.getByRole('main').getByRole('heading', { level: 1 });
                    assert.equal(await title.count(), 1, route);
                    assert((await title.textContent()).trim(), route);
                }
                return routes;
            } finally {
                await context.close();
            }
        });
    } else if (phase === 'checkout-addresses') {
        const catalogue = JSON.parse(await fs.readFile(path.join(root, 'data/vietnam-addresses.json'), 'utf8'));
        const [firstProvince, secondProvince] = catalogue.provinces;
        for (const [mode, width] of [['selection', 1280], ['search', 390], ['unavailable catalogue', 320]]) {
            await record(`${width}px checkout: ${mode}`, async () => {
                const context = await makeContext({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
                const requests = [];
                const orders = [];
                try {
                    await context.addInitScript(() => {
                        if (localStorage.getItem('coffee-shop-cart-v1') === null) {
                            localStorage.setItem('coffee-shop-cart-v1', JSON.stringify([{ slug: 'trung-toan-coffee-robusta', variationId: 424, quantity: 1 }]));
                        }
                    });
                    if (mode === 'unavailable catalogue') {
                        await context.route('**/data/vietnam-addresses.json', route => route.fulfill({ status: 503 }), { times: 1 });
                    }
                    await mockCheckoutConfig(context);
                    await context.route('**/api/orders', route => {
                        orders.push(route.request().postDataJSON());
                        return route.fulfill({ status: 201, json: { orderNumber: 'QA-ONLY', subtotal: 119000, shippingFee: null, total: null } });
                    });
                    const page = await context.newPage();
                    page.on('request', request => {
                        if (new URL(request.url()).pathname.endsWith('/vietnam-addresses.json')) requests.push(request.url());
                    });
                    await page.goto(base + '/');
                    await ready(page);
                    assert.deepEqual(requests, [], 'Home must not load the address catalogue');
                    await page.goto(base + '/thanh-toan/?item=trung-toan-coffee-robusta~424:1');
                    await ready(page);
                    const form = page.locator('main form');
                    const city = form.locator('[data-address-control="city"]');
                    const ward = form.locator('[data-address-control="ward"]');
                    if (mode === 'unavailable catalogue') {
                        await form.getByText('Chưa tải được danh mục địa chỉ.', { exact: true }).waitFor();
                        assert(await city.isDisabled());
                        await form.getByRole('button', { name: 'Thử tải lại', exact: true }).click();
                    }
                    assert(await ward.isDisabled());
                    await city.click();
                    await form.getByRole('option', { name: firstProvince[1], exact: true }).click();
                    await ward.click();
                    await form.getByRole('option', { name: catalogue.wards[firstProvince[0]][0][1], exact: true }).click();
                    await city.click();
                    if (mode === 'search') {
                        const search = form.getByRole('combobox');
                        const unaccented = secondProvince[1].normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('Đ', 'D').replaceAll('đ', 'd');
                        await search.fill(unaccented);
                    }
                    await form.getByRole('option', { name: secondProvince[1], exact: true }).click();
                    assert.equal(await form.locator('[name="ward"]').inputValue(), '');
                    const name = catalogue.wards[secondProvince[0]][0][1];
                    await ward.click();
                    await form.getByRole('option', { name, exact: true }).click();
                    const expected = { city: secondProvince[1], ward: name };
                    assert.equal(requests.length, mode === 'unavailable catalogue' ? 2 : 1);
                    assert.equal(new URL(requests[0]).origin, base);
                    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
                    if (mode === 'search') await capture(page, 'mobile-address-search');
                    for (const [name, value] of Object.entries({ name: 'Khách thử nghiệm', phone: '0912345678', address: '123 Đường thử nghiệm' })) {
                        await form.locator(`[name="${name}"]`).fill(value);
                    }
                    await form.getByRole('button', { name: /Đặt hàng COD/ }).click();
                    await page.getByText('Đơn hàng QA-ONLY', { exact: true }).waitFor();
                    assert.equal(orders.length, 1);
                    const { city: savedCity, ward: savedWard } = orders[0].customer;
                    assert.deepEqual({ city: savedCity, ward: savedWard }, expected);
                    return { mode, address: expected, actualOrderCreated: false };
                } finally {
                    await context.close();
                }
            });
        }
    } else if (phase.endsWith('cart-drawer')) {
        for (const [label, viewport] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }], ['compact', { width: 320, height: 700 }]]) {
            await record(`${label}: cart drawer, shared checkout and COD retry`, async () => {
                const context = await makeContext({ viewport, isMobile: label !== 'desktop', hasTouch: label !== 'desktop' });
                await context.addInitScript(() => {
                    if (localStorage.getItem('coffee-shop-cart-v1') !== null) return;
                    localStorage.setItem('coffee-shop-cart-v1', JSON.stringify([
                        { slug: 'trung-toan-coffee-robusta', variationId: 424, quantity: 1 },
                        { slug: 'trung-toan-coffee-arabica', variationId: 421, quantity: 1 },
                    ]));
                });
                const attempts = [], errors = [];
                await mockCheckoutConfig(context);
                await context.route('**/api/orders', route => {
                    attempts.push(route.request().postDataJSON());
                    if (attempts.length === 1) return route.fulfill({ status: 429, json: { code: 'rate_limited', error: 'QA: gửi đơn quá nhanh' } });
                    if (attempts.length === 2) return route.fulfill({ status: 503, json: { code: 'checkout_unavailable', error: 'QA: thử gửi lại đơn' } });
                    return route.fulfill({ status: 201, json: { orderNumber: 'QA-ONLY', subtotal: 238000, shippingFee: null, total: null } });
                });
                const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
                await page.goto(base + mainProduct); await ready(page);
                const trigger = page.locator('[data-site-header] a[aria-controls="cart-drawer"][aria-label]');
                const drawer = page.locator('#cart-drawer');
                const closed = () => page.waitForFunction(() => !document.querySelector('#cart-drawer').open);
                await trigger.click();
                const entry = await drawer.evaluate(element => ({ open: element.open, animations: element.getAnimations().map(a => ({ frames: a.effect.getKeyframes(), timing: a.effect.getTiming() })) }));
                assert(entry.open); assert(entry.animations.some(a => a.frames.some(frame => frame.transform && frame.transform !== 'none')), 'First open must slide');
                await capture(page, `${label}-cart-drawer`);
                const bounds = await drawer.boundingBox(); assert(Math.abs(bounds.x + bounds.width - viewport.width) < 1);
                const y = await page.evaluate(() => scrollY); await page.mouse.move(5, viewport.height / 2); await page.mouse.wheel(0, 500); await page.waitForTimeout(100);
                assert.equal(await page.evaluate(() => scrollY), y, 'Drawer must contain page scroll');
                for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); assert(await drawer.evaluate(e => e.contains(document.activeElement))); }
                await drawer.locator('button[aria-label^="Tăng số lượng"]').first().click();
                assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('coffee-shop-cart-v1'))[0].quantity), 2);
                await drawer.getByRole('button', { name: 'Đóng giỏ hàng' }).click();
                assert(await drawer.evaluate(e => e.open && e.dataset.closing === 'true'), 'Close must keep the modal while sliding out');
                await closed(); assert(await trigger.evaluate(e => document.activeElement === e));
                await page.getByLabel('Mở menu', { exact: true }).click();
                await page.locator('#site-navigation').getByRole('link', { name: 'Giỏ hàng', exact: true }).click();
                await page.waitForFunction(() => document.querySelector('#cart-drawer').open);
                await page.waitForTimeout(450);
                await page.keyboard.press('Escape'); await closed();
                await trigger.click();
                if (label === 'desktop') { await page.mouse.click(5, viewport.height / 2); await closed(); await trigger.click(); }
                await drawer.getByRole('button', { name: /^Xóa / }).first().click();
                assert(await drawer.evaluate(() => document.activeElement?.closest('[data-cart-item]')?.dataset.cartItem === 'LV-AR-CD~421'));
                await drawer.getByRole('button', { name: /^Xóa / }).first().click();
                assert(await drawer.evaluate(() => document.activeElement?.textContent.includes('Xem sản phẩm')));
                await drawer.getByRole('button', { name: 'Đóng giỏ hàng' }).click(); await closed();
                const add = page.locator('[data-product-purchase-hero] [data-product-add]');
                const purchase = page.locator('[data-product-purchase-bar]');
                const quantity = purchase.getByRole('spinbutton', { name: 'Số lượng' });
                assert.equal(await quantity.inputValue(), '1');
                const price = page.locator('[data-product-price]');
                const weights = page.locator('[data-product-purchase-hero] fieldset');
                assert(await price.evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 24));
                const priceBox = await price.boundingBox();
                assert(priceBox.y + priceBox.height <= (await weights.boundingBox()).y);
                assert.equal(await purchase.locator('[data-product-price]').count(), 0);
                if (label === 'desktop') {
                    const option = weights.locator('input:enabled:not(:checked) + span').first();
                    const style = () => option.evaluate(el => {
                        const { backgroundColor, color, boxShadow } = getComputedStyle(el);
                        return { backgroundColor, color, boxShadow };
                    });
                    const before = await style();
                    await option.hover();
                    await page.waitForTimeout(200);
                    const after = await style();
                    assert.equal(after.color, before.color);
                    assert.equal(after.backgroundColor, before.backgroundColor);
                    assert.match(after.boxShadow, /inset/);
                    const buy = purchase.locator('[data-product-buy]');
                    const colors = button => button.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
                    await page.mouse.move(0, 0);
                    await page.waitForTimeout(350);
                    const normal = await Promise.all([colors(add), colors(buy)]);
                    assert.deepEqual(normal[0], [...normal[1]].reverse());
                    for (const [button, expected] of [[add, normal[1]], [buy, normal[0]]]) {
                        await button.hover();
                        await page.waitForTimeout(350);
                        assert.deepEqual(await colors(button), expected);
                    }
                }
                await quantity.fill('2');
                assert.match(await price.innerText(), /238\.000 ₫/);
                assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('coffee-shop-cart-v1'))), []);
                await add.click();
                assert.equal(await page.locator('dialog[open]').count(), 0);
                const notice = purchase.getByRole('status').filter({ hasText: 'Đã thêm 2 gói vào giỏ.' });
                await notice.waitFor();
                assert.equal(await quantity.inputValue(), '1');
                await capture(page, `${label}-purchase-confirmation`);
                await notice.getByRole('button', { name: 'Xem giỏ hàng' }).click();
                await drawer.getByRole('link', { name: 'Tiến hành thanh toán' }).click();
                await page.waitForURL(url => url.pathname === '/thanh-toan/'); await ready(page); await closed();
                const form = page.locator('main form');
                await form.getByRole('heading', { name: 'Đơn hàng của bạn' }).waitFor();
                await form.locator('[data-address-control="city"]').click();
                await form.getByRole('option').first().click();
                await form.locator('[data-address-control="ward"]').click();
                await form.getByRole('option').first().click();
                for (const [name, value] of Object.entries({ name: 'Khách thử nghiệm', phone: '0912345678', address: '123 Đường thử nghiệm' })) await form.locator(`[name="${name}"]`).fill(value);
                await capture(page, `${label}-checkout`);
                const submit = form.getByRole('button', { name: /Đặt hàng COD/ });
                await submit.click(); await page.getByRole('alert').filter({ hasText: 'QA: gửi đơn quá nhanh' }).waitFor();
                await submit.click(); await page.getByRole('alert').filter({ hasText: 'QA: thử gửi lại đơn' }).waitFor();
                await submit.click(); await page.getByText('Đơn hàng QA-ONLY', { exact: true }).waitFor();
                assert.equal(attempts.length, 3);
                assert.deepEqual(attempts[0].items, [{ slug: 'LV-RB-LD', variationId: 424, quantity: 2 }]);
                assert.equal(new Set(attempts.map(a => a.reference)).size, 3);
                for (const attempt of attempts) assert.deepEqual(attempt, { ...attempts[0], reference: attempt.reference });
                assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('coffee-shop-cart-v1'))), []);
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
                assert.deepEqual(errors, []);
                await context.close(); return { entry, bounds, attempts, errors, actualOrderCreated: false };
            });
        }
        await record('buy now: quantity and reduced motion', async () => {
            const context = await makeContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
            try {
                const page = await context.newPage();
                await page.goto(base + mainProduct); await ready(page);
                const buy = page.locator('[data-product-purchase-hero]').getByRole('button', { name: /Mua ngay/ });
                const purchase = page.locator('[data-product-purchase-bar]');
                await purchase.getByRole('button', { name: 'Tăng số lượng' }).click();
                assert.equal(await buy.locator('[data-label]').evaluate(element => getComputedStyle(element).transitionDuration), '0s');
                await buy.click();
                await page.waitForURL(url => url.pathname === '/thanh-toan/' && url.searchParams.get('item') === 'LV-RB-LD~424:2');
                assert.equal(await page.getByRole('region', { name: 'Thông báo' }).getByRole('status').textContent(), '');
                return { quantity: 2 };
            } finally {
                await context.close();
            }
        });
        await record('reduced motion: cart has no horizontal slide', async () => {
            const context = await makeContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
            const page = await context.newPage(); await page.goto(base + '/'); await ready(page);
            await page.locator('[data-site-header] a[aria-controls="cart-drawer"][aria-label]').click();
            await page.waitForFunction(() => document.querySelector('#cart-drawer').open);
            assert.equal(await page.locator('#cart-drawer').evaluate(e => getComputedStyle(e).transform), 'none');
            await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('#cart-drawer').open);
            await context.close(); return { reducedMotion: true };
        });
    } else if (phase.endsWith('mobile-polish')) {
        for (const [label, viewport] of [['mobile', { width: 390, height: 844 }], ['compact', { width: 320, height: 700 }], ['desktop', { width: 1280, height: 800 }]]) {
            await record(`${label}: hero/footer parallax, spacing and map hold`, async () => {
                const context = await makeContext({ viewport, isMobile: label !== 'desktop', hasTouch: label !== 'desktop' });
                const page = await context.newPage();
                page.on('pageerror', error => report.errors.push(error.message));
                await page.goto(base + '/'); await ready(page);
                const at = async top => { await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), top); await settle(page); };
                const heroOffset = () => page.locator('[data-hero-media] > div:first-child').evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42);
                await at(0); assert.equal(await heroOffset(), 0);
                for (const selector of ['[data-hero]', '[data-hero-media]', '[data-hero-content]']) {
                    const bounds = await page.locator(selector).boundingBox();
                    assert(Math.abs(bounds.y) < 1 && Math.abs(bounds.height - viewport.height) < 1, `${selector} should span the viewport behind the header`);
                }
                await at(300); const heroTravel = await heroOffset(); assert(Math.abs(heroTravel - 150) < 1, `${heroTravel}`);

                let mapHold, gap;
                const originSection = page.locator('[data-coffee-origin]');
                if (await originSection.count()) {
                    const origin = await originSection.evaluate(el => ({ top: el.getBoundingClientRect().top + scrollY, start: el.querySelector('[data-coffee-story-start]').offsetTop, gap: parseFloat(getComputedStyle(el.parentElement).rowGap) }));
                    gap = origin.gap;
                    assert(gap >= 64);
                    await at(origin.top);
                    await page.waitForSelector('[data-coffee-origin][data-origin-map-ready]'); await settle(page);
                    const mapMatrix = () => page.locator('[data-origin-shape]').getAttribute('transform');
                    const initial = await mapMatrix();
                    assert(initial?.startsWith('matrix('));
                    const hold = label === 'desktop' ? .25 : .12;
                    mapHold = origin.start * hold;
                    const holdSample = origin.top + mapHold * .8;
                    await at(holdSample); assert.equal(await mapMatrix(), initial);
                    await capture(page, `${label}-map-hold`);
                    await at(origin.top + origin.start * (hold + .04)); assert.notEqual(await mapMatrix(), initial);
                    await at(origin.top + origin.start * .6); const zoom = await mapMatrix(); assert.notEqual(zoom, initial);
                    await page.reload(); await ready(page); await page.waitForSelector('[data-coffee-origin][data-origin-map-ready]'); await settle(page);
                    const restored = await mapMatrix();
                    assert(Math.abs(parseFloat(zoom.slice(7)) - parseFloat(restored.slice(7))) < .05);
                    await at(holdSample); assert.equal(await mapMatrix(), initial);
                }

                const coffeeTop = await page.locator('[data-footer-coffee]').evaluate(el => el.getBoundingClientRect().top + scrollY);
                const backdrop = page.locator('[data-footer-coffee-media]');
                const footer = page.locator('[data-site-footer]');
                await at(coffeeTop - viewport.height * .6);
                await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-footer-coffee-media]')).transform !== 'none');
                const middle = await backdrop.evaluate(el => ({ travel: new DOMMatrixReadOnly(getComputedStyle(el).transform).m42, height: el.getBoundingClientRect().height }));
                assert(middle.travel < -1);
                assert.equal(await footer.evaluate(el => getComputedStyle(el).transform), 'none');
                await at(Number.MAX_SAFE_INTEGER);
                await capture(page, `${label}-footer`);
                const travel = await backdrop.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42);
                const footerBounds = await footer.boundingBox();
                assert(Math.abs(travel) < 1, 'The backdrop must fully settle at the document end');
                assert.equal((await measure(page)).overflow, 0);
                if (label !== 'desktop') {
                    await footer.screenshot({ path: path.join(evidence, `${label}-footer-detail.png`) });
                }
                await page.emulateMedia({ reducedMotion: 'reduce' }); await settle(page);
                assert.equal(await backdrop.evaluate(el => getComputedStyle(el).transform), 'none');
                await at(300); assert.equal(await heroOffset(), 0);
                await context.close();
                return { viewport, heroTravel, mapHold, gap, footer: { ...footerBounds, travel }, middle };
            });
        }
    } else if (phase.endsWith('curtain-probe')) {
        await record('Home protected: curtain controlled progress', async () => {
            const context = await makeContext({ viewport: { width: 1280, height: 800 } }); const page = await context.newPage();
            await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
            await page.waitForFunction(() => document.querySelector('[data-page-reveal]')?.dataset.revealState === 'opening');
            await page.evaluate(() => {
                const targets = ['[data-reveal-curtain]', '[data-reveal-brand]', '[data-site-header]', '[data-hero-brand] [data-brand-mark]', '[data-brand-text]'];
                window.__qaCapturedAnimations = targets.flatMap(selector => [...document.querySelectorAll(selector)].flatMap(element => element.getAnimations()));
                window.__qaCapturedAnimations.forEach(animation => animation.pause());
            });
            const states = [];
            for (const progress of [0, 0.5, 1]) {
                const state = await page.evaluate(progress => {
                    const curtain = document.querySelector('[data-reveal-curtain]');
                    const duration = Number(curtain.getAnimations()[0].effect.getTiming().duration);
                    window.__qaCapturedAnimations.forEach(animation => { animation.currentTime = duration * progress; });
                    const brand = document.querySelector('[data-reveal-brand]');
                    return { progress, duration, curtain: getComputedStyle(curtain).clipPath, brand: { rect: brand.getBoundingClientRect().toJSON(), transform: getComputedStyle(brand).transform }, log: window.__qa.animations.filter(a => ['curtain', 'loading-brand', 'brand-mark', 'brand-text', 'header'].includes(a.target)) };
                }, progress);
                await page.screenshot({ path: path.join(evidence, `curtain-${progress}.png`) }); states.push(state);
            }
            await context.close(); return states;
        });
    } else if (phase.endsWith('nojs-probe')) {
        await record('No-JS trang chủ: ẩn control video cần JavaScript', async () => {
            const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false }); const page = await context.newPage();
            await page.goto(base + '/'); assert.equal(await page.locator('[data-hero-video-control]').isVisible(), false);
            assert(await page.locator('main h1').isVisible()); await context.close(); return { controlHidden: true, headingVisible: true };
        });
    } else if (phase.endsWith('cpu-probe')) {
        for (let attempt = 0; attempt < 3; attempt++) await record(`CPU x6 lần ${attempt + 1}`, async () => {
            const context = await makeContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const page = await context.newPage();
            const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
            await page.goto(base + '/'); await ready(page);
            await page.getByLabel('Mở menu', { exact: true }).tap(); await page.waitForFunction(() => document.querySelector('#site-navigation')?.getAttribute('aria-hidden') === 'false');
            await page.getByRole('button', { name: 'Đóng menu', exact: true }).last().tap(); await page.waitForFunction(() => !document.querySelector('main')?.inert);
            await settle(page);
            const metrics = await page.evaluate(() => ({ tasks: window.__qa.tasks, loafs: window.__qa.loafs, shifts: window.__qa.shifts, eventTimings: window.__qa.events, locked: document.documentElement.style.overflow === 'hidden', reveal: document.querySelector('[data-page-reveal]')?.dataset.revealState }));
            assert.equal(metrics.locked, false); await context.close(); return metrics;
        });
    } else if (phase.endsWith('settled-probe')) {
        await record('So sánh trạng thái ổn định của horizontal/product', async () => {
            const states = [];
            for (const [label, viewport] of Object.entries({ desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } })) {
                const context = await makeContext({ viewport, isMobile: label === 'mobile', hasTouch: label === 'mobile' }); const page = await context.newPage();
                await page.goto(base + '/'); await ready(page);
                let caption;
                if (await page.locator('[data-coffee-origin]').count()) {
                    await page.evaluate(() => { const root = document.querySelector('[data-coffee-origin]'); window.__lavuonLenis?.scrollTo(root.getBoundingClientRect().top + scrollY + innerHeight * 1.6, { immediate: true }); scrollTo(0, root.getBoundingClientRect().top + scrollY + innerHeight * 1.6); });
                    await page.waitForFunction(() => document.querySelector('[data-coffee-origin]')?.dataset.originPin === 'active');
                    await capture(page, `${label}-horizontal`);
                    caption = await page.locator('[data-coffee-origin] h2').first().evaluate(e => ({ html: e.outerHTML, rect: e.getBoundingClientRect().toJSON(), font: getComputedStyle(e).font, transform: getComputedStyle(e).transform, children: [...e.children].map(x => ({ opacity: getComputedStyle(x).opacity, rect: x.getBoundingClientRect().toJSON() })) }));
                }
                await page.goto(base + mainProduct); await ready(page); await capture(page, `${label}-product`);
                const product = await page.locator('main img').evaluateAll(elements => elements.map(e => ({ src: e.currentSrc, rect: e.getBoundingClientRect().toJSON(), parent: e.parentElement.tagName, filter: getComputedStyle(e).filter, pictureChildren: e.parentElement.tagName === 'PICTURE' ? [...e.parentElement.children].map(c => ({ tag: c.tagName, display: getComputedStyle(c).display, rect: c.getBoundingClientRect().toJSON() })) : [] })));
                states.push({ label, caption, product }); await context.close();
            }
            return states;
        });
    } else if (phase.endsWith('heading-probe')) {
        await record('H1 cold-load và SPA: Animation API ownership', async () => {
            const context = await makeContext({ viewport: { width: 1280, height: 800 } }); const page = await context.newPage();
            const consoleErrors = [], failedResponses = []; page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); }); page.on('response', response => { if (response.status() >= 400) failedResponses.push({ status: response.status(), url: response.url() }); });
            await page.goto(base + '/faq/'); await ready(page); await page.waitForLoadState('networkidle'); await settle(page);
            const cold = await page.evaluate(async () => {
                const scope = document.querySelector('main h1').closest('[data-editorial-reveal]');
                const intersection = await new Promise(resolve => { const ob = new IntersectionObserver(([entry]) => { resolve({ isIntersecting: entry.isIntersecting, bounds: entry.boundingClientRect.toJSON() }); ob.disconnect(); }); ob.observe(scope); });
                return { log: window.__qa.animations, html: document.querySelector('main h1')?.outerHTML, pending: document.querySelectorAll('[data-reveal-pending]').length, scope: { display: getComputedStyle(scope).display, bounds: scope.getBoundingClientRect().toJSON(), childBounds: scope.firstElementChild.getBoundingClientRect().toJSON(), intersection }, resources: performance.getEntriesByType('resource').filter(e => e.name.includes('.js')).map(e => e.name) };
            });
            await page.getByLabel('Mở menu', { exact: true }).click(); await page.locator('#site-navigation').getByRole('link', { name: 'Sản phẩm', exact: true }).click(); await page.waitForURL('**/san-pham/'); await ready(page); await page.waitForLoadState('networkidle');
            await page.getByLabel('Mở menu', { exact: true }).click(); await page.locator('#site-navigation').getByRole('link', { name: 'FAQ', exact: true }).click(); await page.waitForURL('**/faq/'); await ready(page); await page.waitForLoadState('networkidle'); await settle(page);
            const spa = await page.evaluate(() => ({ log: window.__qa.animations, html: document.querySelector('main h1')?.outerHTML, pending: document.querySelectorAll('[data-reveal-pending]').length }));
            await context.close(); return { cold, spa, consoleErrors, failedResponses };
        });
    } else {
    for (const [label, viewport] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
        const context = await makeContext({ viewport, isMobile: label === 'mobile', hasTouch: label === 'mobile' });
        await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
        const page = await context.newPage();
        page.on('pageerror', error => report.errors.push({ label, error: error.message }));
        await record(`${label}: baseline lặp và geometry`, async () => {
            for (let repeat = 0; repeat < 3; repeat++) {
                await page.goto(base + '/', { waitUntil: 'load' }); await ready(page); await settle(page);
                await capture(page, `${label}-home-${repeat}`);
            }
            const animations = await page.evaluate(() => window.__qa.animations);
            await fs.writeFile(path.join(evidence, `${label}-home-animations.json`), JSON.stringify(animations, null, 2));
            return { repetitions: 3, animations };
        });
        await record(`${label}: menu entry/exit và bàn phím`, async () => {
            // Capture at transitionrun; remote round trips can outlast a 400ms transition.
            await page.evaluate(() => {
                const panel = document.querySelector('#site-navigation');
                const drawer = panel.querySelector('[class*="drawer"]');
                window.__qaMenuEntry = false;
                const captureStart = event => {
                    if (event.target !== drawer || event.propertyName !== 'transform') return;
                    const duration = drawer.getAnimations().find(a => a.transitionProperty === 'transform').effect.getTiming().duration;
                    for (const animation of panel.getAnimations({ subtree: true })) { animation.pause(); animation.currentTime = duration / 2; }
                    window.__qaMenuEntry = true;
                    drawer.removeEventListener('transitionrun', captureStart);
                };
                drawer.addEventListener('transitionrun', captureStart);
            });
            await page.getByLabel('Mở menu', { exact: true }).click();
            await page.waitForFunction(() => window.__qaMenuEntry);
            await page.waitForFunction(() => document.querySelector('#site-navigation')?.getAttribute('aria-hidden') === 'false');
            await settle(page);
            const transition = await page.evaluate(() => {
                const panel = document.querySelector('#site-navigation');
                return panel.getAnimations({ subtree: true }).map(animation => ({ property: animation.transitionProperty || animation.animationName, timing: animation.effect.getTiming(), frames: animation.effect.getKeyframes() }));
            });
            const iconTransition = await page.locator('[data-site-header] summary i').evaluateAll(elements => elements.map(e => ({ duration: getComputedStyle(e).transitionDuration, easing: getComputedStyle(e).transitionTimingFunction, animations: e.getAnimations().map(a => ({ property: a.transitionProperty, timing: a.effect.getTiming(), frames: a.effect.getKeyframes() })) })));
            if (phase !== 'baseline') assert(iconTransition.length === 2 && iconTransition.every(e => e.duration === '0.4s'), 'Hamburger lines must share 400ms timing');
            await page.evaluate(() => {
                const panel = document.querySelector('#site-navigation');
                const drawer = panel.querySelector('[class*="drawer"]');
                const duration = drawer.getAnimations().find(a => a.transitionProperty === 'transform')?.effect.getTiming().duration;
                if (typeof duration !== 'number') throw new Error('No drawer transition to establish shared capture clock');
                for (const a of panel.getAnimations({ subtree: true })) { a.pause(); a.currentTime = duration / 2; }
            });
            await capture(page, `${label}-menu-half`);
            await page.evaluate(async () => {
                const panel = document.querySelector('#site-navigation');
                for (const a of panel.getAnimations({ subtree: true })) a.finish();
                await Promise.resolve();
            });
            await capture(page, `${label}-menu-open`);
            assert(await page.evaluate(() => document.querySelector('main').inert || document.querySelector('#site-navigation').matches(':modal')), 'Modal background must be inert');
            await page.getByRole('button', { name: 'Đóng menu', exact: true }).last().focus();
            await page.keyboard.press('Shift+Tab');
            assert(await page.locator('#site-navigation').evaluate(e => e.contains(document.activeElement)), 'Focus must stay in panel');
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => !document.querySelector('header details')?.open && !document.querySelector('main')?.inert);
            const closed = await measure(page);
            assert.equal(closed.locked, false); assert.equal(closed.active, 'Mở menu');
            for (let i = 0; i < 3; i++) {
                await page.getByLabel('Mở menu', { exact: true }).click();
                await page.waitForFunction(() => document.querySelector('#site-navigation')?.getAttribute('aria-hidden') === 'false');
                await page.keyboard.press('Escape');
                await page.getByLabel('Mở menu', { exact: true }).click();
                await page.waitForFunction(() => document.querySelector('#site-navigation')?.getAttribute('aria-hidden') === 'false');
                await page.keyboard.press('Escape');
                await page.waitForFunction(() => !document.querySelector('header details')?.open && !document.querySelector('main')?.inert);
            }
            return { transition, iconTransition, closed, eventTimings: await page.evaluate(() => window.__qa.events) };
        });
        await record(`${label}: section ngang và reload sâu`, async () => {
            if (!(await page.locator('[data-coffee-origin]').count())) return { rendered: false };
            await page.evaluate(() => { const root = document.querySelector('[data-coffee-origin]'); window.__lavuonLenis?.scrollTo(root.getBoundingClientRect().top + scrollY + innerHeight * 1.6, { immediate: true }); scrollTo(0, root.getBoundingClientRect().top + scrollY + innerHeight * 1.6); });
            await page.waitForFunction(() => document.querySelector('[data-coffee-origin]')?.dataset.originPin === 'active'); await settle(page);
            const state = () => page.evaluate(() => { const root = document.querySelector('[data-coffee-origin]'), stage = root.querySelector('[class*="stickyViewport"]'); return { y: scrollY, top: stage.getBoundingClientRect().top, pin: root.dataset.originPin, slides: [...root.querySelectorAll('article')].map(e => getComputedStyle(e).transform) }; });
            const before = await state(); await capture(page, `${label}-horizontal`);
            await page.reload({ waitUntil: 'load' }); await ready(page); await page.waitForFunction(() => document.querySelector('[data-coffee-origin]')?.dataset.originPin === 'active'); await settle(page);
            const after = await state(); await capture(page, `${label}-horizontal-reload`);
            assert.deepEqual(after, before, 'Restored pin and slides must match before reload');
            return { before, after };
        });
        await record(`${label}: product/cart feedback đồng bộ`, async () => {
            await page.goto(base + mainProduct); await ready(page);
            await capture(page, `${label}-product`);
            const add = page.getByRole('button', { name: /Thêm vào giỏ hàng/ }).first();
            await add.scrollIntoViewIfNeeded();
            const feedbackGeometry = () => page.evaluate(() => ({ sectionHeight: document.querySelector('[data-header-hero]').getBoundingClientRect().height, statusHeight: document.querySelector('[data-product-purchase-bar] [role=status], [data-header-hero] [role=status]')?.getBoundingClientRect().height, documentHeight: document.documentElement.scrollHeight }));
            const beforeFeedback = await feedbackGeometry();
            await add.click();

            await page.waitForFunction(() => document.querySelector('[data-site-header] a[aria-controls="cart-drawer"][aria-label]')?.getAttribute('aria-label') === 'Giỏ hàng, 1 sản phẩm');
            const first = await page.getByRole('status').allTextContents();
            const afterFeedback = await feedbackGeometry();
            if (phase !== 'baseline') assert(first.some(text => /Đã thêm 1\b/.test(text)), 'Status must confirm actual added quantity');
            if (phase !== 'baseline') assert.equal(afterFeedback.sectionHeight, beforeFeedback.sectionHeight, 'Add feedback must not resize product hero');
            await add.click();

            await page.waitForFunction(() => document.querySelector('[data-site-header] a[aria-controls="cart-drawer"][aria-label]')?.getAttribute('aria-label') === 'Giỏ hàng, 2 sản phẩm');
            const cart = await page.evaluate(() => JSON.parse(localStorage.getItem('coffee-shop-cart-v1')));
            assert.equal(cart[0].quantity, 2);
            const badgeAnimations = await page.evaluate(() => window.__qa.animations.filter(a => a.options?.duration === 240 && JSON.stringify(a.frames).includes('scale(1.2)')));
            if (phase !== 'baseline') assert.equal(badgeAnimations.length, 2, 'Two actual count changes must produce two badge pulses');
            const responsiveImage = await page.locator('[data-product-media] img').evaluate(e => ({ currentSrc: e.currentSrc, naturalWidth: e.naturalWidth, renderedWidth: e.getBoundingClientRect().width, complete: e.complete }));
            await page.goto(base + '/thanh-toan/'); await ready(page);
            await page.waitForFunction(() => document.querySelector('#checkout-cart-title')?.textContent.includes('(2)'));
            await capture(page, `${label}-cart`);
            await page.getByRole('button', { name: /^Xóa / }).first().click();
            await page.waitForFunction(() => document.querySelector('#checkout-cart-title')?.textContent.includes('(0)'));
            const activeAfterRemoval = await page.evaluate(() => document.activeElement?.textContent);
            if (phase !== 'baseline') assert(activeAfterRemoval?.includes('Xem sản phẩm'), 'Last-item removal must focus empty-cart CTA');
            return { firstStatus: first, beforeFeedback, afterFeedback, cart, activeAfterRemoval, badgeAnimations, responsiveImage, afterRemoval: await page.locator('main').innerText() };
        });
        await record(`${label}: route menu → FAQ → home/history`, async () => {
            await page.getByLabel('Mở menu', { exact: true }).click();
            await page.locator('#site-navigation').getByRole('link', { name: 'FAQ', exact: true }).click();
            await page.waitForURL('**/faq/'); await ready(page);
            const faq = await measure(page); assert(!faq.locked); assert(!faq.inert.some(Boolean)); assert.equal(faq.routeCoverOpacity, 0, 'Departure cover must not hide arrival');
            const faqAnimations = await page.evaluate(() => window.__qa.animations.filter(a => a.path === '/faq/' && (a.heading || a.target === 'page-reveal')));
            await capture(page, `${label}-faq`);
            await page.locator('[data-site-header] a[aria-label="Là Vườn Coffee"]').click();
            await page.waitForURL(base + '/'); await ready(page);
            const homeAnimations = await page.evaluate(() => window.__qa.animations.filter(a => a.path === '/' && a.target === 'curtain'));
            assert(homeAnimations.some(a => a.options.duration === 900), 'Home keeps custom 900ms curtain');
            await page.goBack(); await ready(page); assert.equal(new URL(page.url()).pathname, '/faq/');
            await page.goForward(); await ready(page);
            const final = await measure(page); assert(!final.locked); assert(!final.inert.some(Boolean)); assert.equal(final.routeCoverOpacity, 0, 'History navigation must clear cover');
            return { faq, faqAnimations, homeAnimations, final };
        });
        await context.tracing.stop({ path: path.join(evidence, `${label}-interactions.zip`) });
        await context.close();
    }
    await record('reduced motion: ảnh/footer tĩnh, sticky và section ngang còn dùng được', async () => {
        const context = await makeContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }); const page = await context.newPage();
        await page.goto(base + '/'); await ready(page);
        await page.evaluate(() => { const e = document.querySelector('[data-image-reveal]'); scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight * .5); });
        await page.waitForLoadState('networkidle'); await settle(page);
        const images = await page.locator('[data-image-reveal-layer]').evaluateAll(elements => elements.map(e => getComputedStyle(e).transform));
        const coffee = page.locator('[data-footer-coffee]');
        const hasCoffee = await coffee.count() > 0;
        const area = hasCoffee ? coffee : page.locator('[data-footer-reveal]');
        const backdrop = page.locator(hasCoffee ? '[data-footer-coffee-media]' : '[data-site-footer]');
        await area.evaluate(e => scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight * .5)); await page.waitForLoadState('networkidle'); await settle(page);
        const footer = await backdrop.evaluate(e => getComputedStyle(e).transform);
        await capture(page, 'reduced-footer');
        await page.emulateMedia({ reducedMotion: 'no-preference' }); await settle(page);
        const footerWithMotion = await backdrop.evaluate(e => getComputedStyle(e).transform);
        await page.emulateMedia({ reducedMotion: 'reduce' }); await settle(page);
        const footerAfterToggle = await backdrop.evaluate(e => getComputedStyle(e).transform);
        const result = { images, footer, footerWithMotion, footerAfterToggle, videoPaused: await page.locator('video').evaluate(e => e.paused) };
        if (phase !== 'baseline') { assert(images.every(value => value === 'none'), 'Reduced motion image transform must be none'); assert.equal(footer, 'none'); }
        if (phase !== 'baseline') { assert.notEqual(footerWithMotion, 'none', 'Normal footer parallax must remain'); assert.equal(footerAfterToggle, 'none', 'Changing preference must clear transform'); }
        await context.close(); return result;
    });
    await record('no-JS: native FAQ và menu', async () => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false }); const page = await context.newPage();
        await page.goto(base + '/faq/'); await page.locator('summary[id$="-question"]').first().click();
        assert(await page.locator('main details').filter({ has: page.locator('summary[id$="-question"]') }).first().getAttribute('open') !== null);
        await page.getByLabel('Mở menu', { exact: true }).click(); assert(await page.locator('header details').getAttribute('open') !== null);
        await page.screenshot({ path: path.join(evidence, 'no-js-menu.png') }); await context.close(); return { nativeDisclosures: true };
    });
    await record('FAQ: native toggle sau hydration đồng bộ aria/inert', async () => {
        const context = await makeContext({ viewport: { width: 390, height: 844 } }); const page = await context.newPage();
        await page.goto(base + '/faq/'); await ready(page);
        const details = page.locator('main details').filter({ has: page.locator('summary[id$="-question"]') }).first();
        await details.evaluate(e => { e.open = true; }); await settle(page);
        const state = await details.evaluate(e => ({ open: e.open, expanded: e.querySelector('summary').getAttribute('aria-expanded'), inert: e.querySelector('[role=region]').inert }));
        if (phase !== 'baseline') { assert.equal(state.expanded, 'true'); assert.equal(state.inert, false); }
        await context.close(); return state;
    });
    await record('cart: MAX99 không báo thêm thành công khi không tăng', async () => {
        const context = await makeContext({ viewport: { width: 390, height: 844 } });
        await context.addInitScript(() => localStorage.setItem('coffee-shop-cart-v1', JSON.stringify([{ slug: 'trung-toan-coffee-robusta', variationId: 424, quantity: 99 }])));
        const page = await context.newPage(); await page.goto(base + mainProduct); await ready(page);
        const purchase = page.locator('[data-product-purchase-bar]');
        await purchase.getByRole('alert').filter({ hasText: 'đã có 99 gói' }).waitFor();
        assert(await purchase.getByRole('button', { name: 'Thêm vào giỏ hàng' }).isDisabled());
        const state = await page.evaluate(() => ({ cart: JSON.parse(localStorage.getItem('coffee-shop-cart-v1')), statuses: [...document.querySelectorAll('[role=status]')].map(e => e.textContent) }));
        assert.equal(state.cart[0].quantity, 99);
        if (phase !== 'baseline') assert(!state.statuses.some(text => text?.includes('Đã thêm')), 'Unchanged MAX cart must not announce add success');
        await context.close(); return state;
    });
    await record('bộ nhớ fallback: không báo thành công giả khi localStorage bị chặn', async () => {
        const context = await makeContext({ viewport: { width: 390, height: 844 } });
        await context.addInitScript(() => { Storage.prototype.getItem = () => { throw new DOMException('QA blocked', 'SecurityError'); }; Storage.prototype.setItem = () => { throw new DOMException('QA blocked', 'SecurityError'); }; });
        const page = await context.newPage(); await page.goto(base + mainProduct); await ready(page);
        await page.getByRole('button', { name: /Thêm vào giỏ hàng/ }).first().click();

        await page.waitForFunction(() => document.querySelector('[data-site-header] a[aria-controls="cart-drawer"][aria-label]')?.getAttribute('aria-label') === 'Giỏ hàng, 1 sản phẩm');
        const status = await page.getByRole('status').allTextContents();
        await context.close(); return { status, sessionMemoryCart: true };
    });
    if (phase !== 'baseline') await record('cart: xóa dòng đầu chuyển focus vào control dùng được của dòng còn lại', async () => {
        const context = await makeContext({ viewport: { width: 390, height: 844 } });
        await context.addInitScript(() => localStorage.setItem('coffee-shop-cart-v1', JSON.stringify([{ slug: 'trung-toan-coffee-robusta', variationId: 424, quantity: 1 }, { slug: 'trung-toan-coffee-arabica', variationId: 421, quantity: 1 }])));
        const page = await context.newPage(); await page.goto(base + '/thanh-toan/'); await ready(page);
        await page.getByRole('button', { name: /^Xóa / }).first().click();
        await page.waitForFunction(() => document.querySelectorAll('main li[data-cart-item]').length === 1);
        const focus = await page.evaluate(() => ({ tag: document.activeElement?.tagName, name: document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent, hidden: !!document.activeElement?.closest('[aria-hidden=true],[inert]'), tabIndex: document.activeElement?.tabIndex, row: document.activeElement?.closest('li')?.dataset.cartItem }));
        assert.equal(focus.row, 'LV-AR-CD~421'); assert.equal(focus.hidden, false); assert(focus.tabIndex >= 0);
        await context.close(); return focus;
    });
    await record('CPU ×6: reveal hoàn tất và menu còn tương tác', async () => {
        const context = await makeContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const page = await context.newPage();
        const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
        await page.goto(base + '/'); await ready(page);
        await page.getByLabel('Mở menu', { exact: true }).tap();
        await page.waitForFunction(() => document.querySelector('#site-navigation')?.getAttribute('aria-hidden') === 'false');
        await page.getByRole('button', { name: 'Đóng menu', exact: true }).last().tap();
        await page.waitForFunction(() => !document.querySelector('main')?.inert);
        const result = await page.evaluate(() => ({ tasks: window.__qa.tasks, lcp: window.__qa.paints, shifts: window.__qa.shifts, eventTimings: window.__qa.events, locked: document.documentElement.style.overflow === 'hidden', reveal: document.querySelector('[data-page-reveal]')?.dataset.revealState, animations: window.__qa.animations.filter(a => ['curtain', 'brand-text'].includes(a.target)) }));
        assert.equal(result.locked, false); await page.screenshot({ path: path.join(evidence, 'cpu6-home.png') });
        await context.close(); return result;
    });
    await record('JS đến muộn: native HTML đọc được và không khóa sau hydrate', async () => {
        const context = await makeContext({ viewport: { width: 390, height: 844 } });
        await context.route('**/_next/**/*.js', async route => { await new Promise(resolve => setTimeout(resolve, 3000)); await route.continue(); });
        const page = await context.newPage(); await page.goto(base + '/faq/', { waitUntil: 'domcontentloaded' });
        const early = await page.locator('main h1').textContent(); assert.equal(early?.trim(), 'Câu hỏi thường gặp');
        await ready(page); const final = await measure(page); assert(!final.locked); assert(!final.inert.some(Boolean));
        await context.close(); return { earlyHeading: early, final };
    });
    await record('mạng giới hạn150ms/200kBps: nội dung và navigation không bị khóa', async () => {
        const context = await makeContext({ viewport: { width: 390, height: 844 } }); const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        const conditions = { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750, connectionType: 'cellular3g' };
        await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); await cdp.send('Network.emulateNetworkConditions', conditions);
        await page.goto(base + '/faq/', { waitUntil: 'domcontentloaded' });
        const heading = await page.locator('main h1').textContent(); await ready(page);
        await page.getByLabel('Mở menu', { exact: true }).click(); await page.getByRole('button', { name: 'Đóng menu', exact: true }).last().click();
        await page.waitForFunction(() => !document.querySelector('main')?.inert);
        const result = { conditions, heading, final: await measure(page), resources: await page.evaluate(() => performance.getEntriesByType('resource').map(e => ({ name: e.name.split('/').pop(), duration: e.duration, encodedBytes: e.encodedBodySize }))) };
        assert(!result.final.locked); await context.close(); return result;
    });
    if (phase !== 'baseline') await record('video thật: autoplay, dừng ngoài viewport và reduced motion; không có nút điều khiển', async () => {
        const context = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await context.newPage();
        await page.goto(base + '/'); await ready(page);
        await page.waitForFunction(() => { const video = document.querySelector('video'); return !!video && !video.paused && video.currentTime > 0; });
        assert.equal(await page.locator('[data-hero-video-control]').count(), 0);
        await page.evaluate(() => scrollTo(0, innerHeight * 2)); await settle(page);
        await page.waitForFunction(() => document.querySelector('video').paused);
        await page.evaluate(() => scrollTo(0, 0)); await settle(page);
        await page.waitForFunction(() => !document.querySelector('video').paused);
        await page.screenshot({ path: path.join(evidence, 'hero-video.png') });
        const state = await page.locator('video').evaluate(e => ({ paused: e.paused, time: e.currentTime }));
        await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForFunction(() => document.querySelector('video').paused);
        await context.close(); return state;
    });
    if (phase !== 'baseline') await record('video phát thất bại: giữ poster và mở trang bình thường', async () => {
        const context = await makeContext({ viewport: { width: 390, height: 844 } });
        await context.addInitScript(() => { HTMLMediaElement.prototype.play = function () { return Promise.reject(new DOMException('QA blocked playback', 'NotAllowedError')); }; });
        const page = await context.newPage(); await page.goto(base + '/'); await ready(page);
        assert.equal(await page.locator('[data-hero-video-control]').count(), 0);
        const state = { paused: await page.locator('video').evaluate(e => e.paused), poster: await page.locator('video').getAttribute('poster'), locked: (await measure(page)).locked };
        assert(state.paused && state.poster && !state.locked);
        await context.close(); return state;
    });
    await record('smoke 320px: route tĩnh và metadata', async () => {
        const context = await makeContext({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' }); const page = await context.newPage(); const routes = [];
        for (const route of ['/san-pham/', '/lien-he/', '/ve-chung-toi/', '/cau-chuyen/', '/faq/', '/thanh-toan/', '/bai-viet/']) {
            const response = await page.goto(base + route); await ready(page);
            const state = await page.evaluate(() => ({ route: location.pathname, title: document.title, canonical: document.querySelector('link[rel=canonical]')?.href, overflow: document.documentElement.scrollWidth - innerWidth, heading: document.querySelector('main h1')?.textContent, locked: document.documentElement.style.overflow === 'hidden' }));
            routes.push({ ...state, status: response.status() }); assert.equal(state.overflow, 0, route); assert(!state.locked, route);
        }
        await context.close(); return routes;
    });
    }
} finally {
    await browser.close(); await new Promise(resolve => server.close(resolve));
    await fs.writeFile(path.join(evidence, 'results.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ phase, passed: report.scenarios.filter(s => s.passed).length, failed: report.scenarios.filter(s => !s.passed).length, evidence }));
    if ((phase.startsWith('typography-') || phase.startsWith('home-dom-') || phase.endsWith('cart-drawer') || phase === 'checkout-addresses') && report.scenarios.some(scenario => !scenario.passed)) process.exitCode = 1;
}
