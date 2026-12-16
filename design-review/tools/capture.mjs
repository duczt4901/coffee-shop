import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const baseline = process.env.AUDIT_OUTPUT ? resolve(process.env.AUDIT_OUTPUT) : fileURLToPath(new URL('../baseline/', import.meta.url));
const origin = new URL(process.env.AUDIT_ORIGIN || 'http://127.0.0.1:3100');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)) {
    throw new Error('Set AUDIT_ORIGIN to the local storefront.');
}

const viewports = [[1920, 1080], [1440, 900], [1280, 900], [1024, 900], [768, 1024], [390, 844], [360, 800]];
const extraRoutes = ['/thanh-toan/', '/bai-viet/', '/design-review-404/'];
const browser = await chromium.launch({
    executablePath: process.env.AUDIT_CHROME,
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});

function measure() {
    const root = document.documentElement;
    const round = (number) => Math.round(number * 10) / 10;
    const label = (node) => (node.innerText || node.getAttribute('aria-label') || node.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 130);
    function describe(node) {
        const style = getComputedStyle(node);
        const { x, y, width, height } = node.getBoundingClientRect();
        return {
            tag: node.localName,
            class: [...node.classList].join(' '),
            text: label(node),
            box: [round(x + scrollX), round(y + scrollY), round(width), round(height)],
            font: style.fontFamily,
            size: style.fontSize,
            line: style.lineHeight,
            weight: style.fontWeight,
            tracking: style.letterSpacing,
            color: style.color,
            bg: style.backgroundColor,
            padding: style.padding,
            margin: style.margin,
            gap: style.gap,
            border: style.borderWidth,
            radius: style.borderRadius,
            shadow: style.boxShadow,
            columns: style.gridTemplateColumns,
        };
    }
    const visible = (selector) => [...document.querySelectorAll(selector)].filter((node) => {
        return node.getBoundingClientRect().width > 0 && node.getBoundingClientRect().height > 0 && node.checkVisibility() && !node.closest('[inert], [aria-hidden="true"]');
    });
    const controls = visible('header a[href], main a[href], footer a[href], button, input, select, textarea, summary');
    return {
        title: document.title,
        lang: root.lang,
        document: [root.scrollWidth, root.scrollHeight],
        main: visible('main').length,
        headings: visible('h1,h2,h3').slice(0, 35).map(describe),
        text: visible('main p, main label, main small').slice(0, 25).map(describe),
        sections: visible('header, main > *, main section, main form, footer').slice(0, 25).map(describe),
        controls: controls.slice(0, 80).map((node) => ({ ...describe(node), href: node.getAttribute('href'), type: node.getAttribute('type'), name: node.getAttribute('aria-label'), disabled: node.matches(':disabled') })),
        clip: visible('h1,h2,h3,p,button,summary,label').filter((node) => node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 2).slice(0, 12).map((node) => ({ ...describe(node), scrollWidth: node.scrollWidth, overflow: getComputedStyle(node).overflowX })),
        images: visible('main img').map((node) => ({ alt: node.alt, loaded: node.complete && node.naturalWidth > 0 })),
        links: [...new Set([...document.links].filter((link) => link.origin === location.origin).map((link) => link.pathname))],
    };
}

try {
    await mkdir(baseline, { recursive: true });
    const response = await fetch(new URL('/sitemap.xml', origin));
    if (!response.ok) throw new Error(`Local sitemap returned ${response.status}`);
    const routes = [...new Set([...[...(await response.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => new URL(match[1]).pathname), ...extraRoutes])];
    const retry = process.env.AUDIT_RETRY === '1';
    const previous = retry ? JSON.parse(await readFile(resolve(baseline, 'matrix.json'), 'utf8')) : null;
    const results = previous?.results.filter(row => row.file && !row.error) ?? [];
    const completed = new Set(results.map(({route,width})=>`${route}:${width}`));
    const queue = routes.flatMap((route) => viewports.map(([width, height]) => ({ route, width, height }))).filter(({route,width})=>!completed.has(`${route}:${width}`));
    const axeResults = retry ? JSON.parse(await readFile(resolve(baseline, 'axe.json'), 'utf8')).filter(row=>completed.has(`${row.route}:${row.width}`)) : [];

    async function capture() {
        const context = await browser.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'vi-VN' });
        await context.route('**/*', (request) => {
            const url = new URL(request.request().url());
            if (url.origin !== origin.origin || !['GET', 'HEAD'].includes(request.request().method()) || url.pathname.startsWith('/api/')) return request.abort();
            return request.continue();
        });
        let page = await context.newPage();
        try {
            for (let job = queue.shift(); job; job = queue.shift()) {
                const { route, width, height } = job;
                const slug = route.replace(/^\/|\/$/g, '').replaceAll('/', '--') || 'home';
                const stem = `${slug}-${width}`;
                try {
                    if (retry) {
                        await page.close();
                        page = await context.newPage();
                    }
                    await page.setViewportSize({ width, height });
                    const navigation = await page.goto(new URL(route, origin).href, { waitUntil: 'domcontentloaded', timeout: 60000 });
                    const hydrated = await page.locator('#site-navigation[data-enhanced="true"]').waitFor({ state: 'attached', timeout: 16000 }).then(() => true, (error) => {
                        if (!retry) throw error;
                        return false;
                    });
                    await page.evaluate(async () => {
                        for (const image of document.images) image.loading = 'eager';
                        await Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 5000))]);
                        await Promise.race([Promise.allSettled([...document.images].map((image) => image.decode())), new Promise((done) => setTimeout(done, 6000))]);
                    });
                    await page.screenshot({ path: resolve(baseline, `${stem}.jpg`), type: 'jpeg', quality: 72, animations: 'disabled', timeout: 16000 });
                    const data = await page.evaluate(measure);
                    const supportsFull = [1440, 390].includes(width) && navigation.status() < 400;
                    if (supportsFull) await page.screenshot({ path: resolve(baseline, `${stem}-full.jpg`), type: 'jpeg', quality: 70, fullPage: true, animations: 'disabled', timeout: 22000 });
                    results.push({ ...job, status: navigation.status(), hydrated, file: `${stem}.jpg`, full: supportsFull ? `${stem}-full.jpg` : null, ...data });
                    console.log(`${stem}: ${navigation.status()} ${data.document.join('×')}`);
                    if (width === 390 && process.env.AUDIT_AXE && !route.includes('design-review-404')) {
                        try {
                            await page.addScriptTag({ path: process.env.AUDIT_AXE });
                            const findings = await page.evaluate(async () => {
                                const report = await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
                                return { version: report.testEngine.version, violations: report.violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) })), incomplete: report.incomplete.map(({ id, nodes }) => ({ id, count: nodes.length })) };
                            });
                            axeResults.push({ route, width, ...findings });
                        } catch (error) {
                            axeResults.push({ route, width, error: error.message });
                        }
                    }
                } catch (error) {
                    results.push({ ...job, error: error.message });
                    console.error(stem, error.message);
                }
            }
        } finally {
            await context.close();
        }
    }

    await Promise.all(Array.from({ length: retry ? 1 : 4 }, capture));
    results.sort((a, b) => routes.indexOf(a.route) - routes.indexOf(b.route) || b.width - a.width);
    await writeFile(resolve(baseline, 'matrix.json'), JSON.stringify({ browser: browser.version(), origin: origin.origin, motion: 'reduce', routes, results }));
    await writeFile(resolve(baseline, 'axe.json'), JSON.stringify(axeResults, null, 2));
} finally {
    await browser.close();
}
