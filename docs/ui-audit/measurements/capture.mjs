import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const screenshots = resolve(here, '../screenshots');
const { chromium } = createRequire(import.meta.url)(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const origin = process.env.AUDIT_ORIGIN || 'http://localhost:3000';
const stable = process.env.AUDIT_REDUCED_BASELINE === '1';
const viewports = stable ? [[390, 844], [1440, 900]] : [[320, 720], [360, 800], [390, 844], [430, 932], [600, 900], [768, 1024], [820, 1180], [1024, 900], [1280, 900], [1440, 900], [1920, 1080], [2560, 1440], [844, 390]];

function measureDocument() {
  const root = document.documentElement;
  const round = (value) => Math.round(value * 10) / 10;
  const named = (node) => (node.innerText || node.getAttribute('aria-label') || node.getAttribute('alt') || node.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 115);
  const label = (node) => node.tagName.toLowerCase() + (node.id ? '#' + node.id : '') + (typeof node.className === 'string' && node.className ? '.' + node.className.trim().split(/\s+/).join('.') : '');
  const box = (node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return [round(x), round(y + scrollY), round(width), round(height)];
  };
  function shown(node) {
    const { width, height } = node.getBoundingClientRect();
    if (width <= 0 || height <= 0 || node.closest('[inert], dialog:not([open]), [aria-hidden="true"]')) return false;
    const style = getComputedStyle(node);
    return style.display !== 'none' && style.visibility === 'visible';
  }
  function sample(node) {
    const cs = getComputedStyle(node);
    return {
      selector: label(node), text: named(node), box: box(node),
      color: cs.color, background: cs.backgroundColor, font: cs.fontFamily,
      size: cs.fontSize, line: cs.lineHeight, weight: cs.fontWeight,
      padding: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(' '),
      margin: [cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft].join(' '),
      gap: cs.gap, radius: cs.borderRadius,
    };
  }
  const elements = (selector) => [...document.querySelectorAll(selector)].filter(shown);
  const interactive = elements('a[href],button,input,select,textarea,summary,[role="button"],[tabindex="0"]');
  const heads = elements('h1,h2,h3');
  const bodies = elements('main p,main label,main small,footer p');
  const sections = elements('main > *, main > * > section, main > * > article, main section, header, footer');
  const images = elements('img');
  const textOverflow = [];
  for (const node of elements('h1,h2,h3,h4,p,button,a,span,label')) {
    if (![...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim())) continue;
    if (node.scrollWidth <= node.clientWidth + 2 || node.clientWidth < 4) continue;
    const css = getComputedStyle(node);
    if (css.display === 'inline') continue;
    textOverflow.push({ ...sample(node), contentWidth: node.scrollWidth, clientWidth: node.clientWidth, overflowX: css.overflowX, whiteSpace: css.whiteSpace });
  }
  return {
    title: document.title, lang: root.lang, viewport: [innerWidth, innerHeight],
    document: [root.scrollWidth, root.scrollHeight], main: elements('main').length,
    links: [...new Set([...document.links].filter((a) => a.origin === location.origin).map((a) => a.pathname))],
    heads: heads.map(sample), sections: sections.slice(0, 40).map(sample),
    bodies: bodies.slice(0, 40).map(sample),
    controls: interactive.slice(0, 100).map((node) => ({...sample(node), role: node.getAttribute('role'), tabIndex: node.tabIndex, href: node.getAttribute('href')})),
    images: images.length,
    failedImages: images.filter((i) => i.complete && i.naturalWidth === 0).map((i) => ({ selector: label(i), text: named(i), src: i.currentSrc || i.src })),
    pendingImages: images.filter((i) => !i.complete).length,
    textOverflow: textOverflow.slice(0, 20),
    fonts: [...document.fonts].filter((font) => font.status === 'loaded').map((font) => [font.family, font.weight]),
  };
}

async function prepare(page) {
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = 'eager';
    await Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 2500))]);
    await Promise.race([Promise.allSettled([...document.images].map((image) => image.decode())), new Promise((done) => setTimeout(done, 2500))]);
  });
}

async function revealSections(page) {
  await page.evaluate(async () => {
    const bottom = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const pause = (ms) => new Promise((done) => setTimeout(done, ms));
    const step = Math.max(innerHeight * 0.75, bottom / 18);
    for (let y = 1; y <= bottom + step; y += step) {
      window.scrollTo({top: Math.min(bottom, y), behavior: 'instant'});
      await pause(80);
    }
    await pause(200);
    window.scrollTo({top: 0, behavior: 'instant'});
  });
}

const browser = await chromium.launch({
  executablePath: process.env.AUDIT_CHROME,
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
});

try {
  await mkdir(screenshots, { recursive: true });
  const discovery = await browser.newPage();
  const xml = await (await discovery.request.get(origin + '/sitemap.xml')).text();
  const routes = new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((part) => new URL(part[1]).pathname));
  for (const route of routes) {
    await discovery.goto(origin + route, {waitUntil: 'domcontentloaded', timeout: 20000});
    const links = await discovery.evaluate(() => [...document.links].filter((a) => a.origin === location.origin).map((a) => a.pathname));
    for (const link of links) {
      if (link.startsWith('/') && !link.split('/').some((part) => part.includes('.'))) routes.add(link);
    }
    if (routes.size > 50) throw new Error('Review discovered routes before continuing.');
  }
  await discovery.close();
  routes.add('/ui-audit-page-not-found/');
  const tasks = [...routes].flatMap((route) => viewports.map(([width,height]) => ({route,width,height})));
  const records = [];
  const audit = { origin, browser: browser.version(), reducedMotion: stable, widths: viewports, routes: [...routes], records };
  async function worker(index) {
    let previous;
    let page;
    let context;
    for (let position = index; position < tasks.length; position += 4) {
      const { route, width, height } = tasks[position];
      const mobile = width <= 430 || height === 390;
      const file = (stable ? 'stable-' : '') + (route.replace(/^\/|\/$/g, '').replaceAll('/', '--') || 'trang-chu') + '-' + width + 'x' + height + '.jpg';
      const errors = [];
      try {
        if (previous !== mobile) {
          await context?.close();
          context = await browser.newContext({ isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, locale: 'vi-VN', reducedMotion: stable ? 'reduce' : 'no-preference' });
          page = await context.newPage();
          previous = mobile;
        }
        await page.setViewportSize({ width, height });
        const captureError = (error) => errors.push(error.message);
        page.on('pageerror', captureError);
        const response = await page.goto(origin + route, {waitUntil: 'domcontentloaded', timeout: 23000});
        await prepare(page);
        if (!stable) await revealSections(page);
        await page.waitForTimeout(route === '/' ? 1150 : 450);
        const measurement = await page.evaluate(measureDocument);
        await page.screenshot({path: resolve(screenshots,file), type: 'jpeg', quality: 76, fullPage: true, animations: 'disabled', timeout: 15000});
        page.off('pageerror', captureError);
        records.push({ route, width, height, status: response?.status(), screenshot: file, errors, ...measurement });
        console.log('OK', file, response?.status(), measurement.document.join('x'), measurement.failedImages.length, measurement.pendingImages);
      } catch (error) {
        records.push({ route, width, height, error: error.message });
        console.log('ERROR', file, error.message);
        await context?.close().catch(() => {});
        previous = undefined;
      }
    }
    await context?.close();
  }
  await Promise.all([0, 1, 2, 3].map(worker));
  records.sort((a,b) => tasks.findIndex((t) => t.route === a.route && t.width === a.width) - tasks.findIndex((t) => t.route === b.route && t.width === b.width));
  const basename = stable ? 'stable-matrix' : 'matrix';
  await writeFile(resolve(here, basename + '.json'), JSON.stringify(audit));
  const csv = ['route,width,height,http,document_width,document_height,images,failed,pending,screenshot,error', ...records.map((r) =>
    [r.route,r.width,r.height,r.status,...(r.document || ['', '']),r.images,r.failedImages?.length,r.pendingImages,r.screenshot,JSON.stringify(r.error || '')].join(','))].join('\n');
  await writeFile(resolve(here, basename + '.csv'), csv + '\n');
} finally {
  await browser.close();
}
