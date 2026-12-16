import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.AUDIT_ORIGIN || 'http://127.0.0.1:3100');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)) throw new Error('A loopback audit server is required.');
const baseline = fileURLToPath(new URL('../baseline/', import.meta.url));
const browser = await chromium.launch({ executablePath: process.env.AUDIT_CHROME, headless: true });
const output = [];

async function scenario(name, width, run, reducedMotion = 'reduce') {
    const context = await browser.newContext({ locale: 'vi-VN', viewport: { width, height: width === 390 ? 844 : 900 }, reducedMotion });
    await context.route('**/*', (route) => {
        const url = new URL(route.request().url());
        return url.origin === origin.origin && !url.pathname.startsWith('/api/') && route.request().method() === 'GET' ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const shots = [];
    async function shot(state, fullPage = false) {
        const nameOnDisk = `state-${name}-${state}-${width}.jpg`;
        await page.screenshot({ path: resolve(baseline, nameOnDisk), type: 'jpeg', quality: 82, fullPage });
        shots.push(nameOnDisk);
    }
    async function go(path) {
        await page.goto(new URL(path, origin).href, { waitUntil: 'load', timeout: 30000 });
        await page.evaluate(() => document.fonts.ready);
        await page.locator('#site-navigation[data-enhanced="true"]').waitFor({ state: 'attached' });
    }
    try {
        const data = await run(page, go, shot);
        output.push({ name, width, shots, ...data });
    } catch (error) {
        output.push({ name, width, shots, error: error.message });
    } finally {
        await context.close();
    }
}
const focus = (page) => page.evaluate(() => ({ active: document.activeElement?.id || document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName, y: scrollY, hash: location.hash }));

try {
    const checkout = (width) => scenario('checkout', width, async (page, go, shot) => {
        await go('/san-pham/trung-toan-coffee-robusta/');
        await page.getByRole('button', { name: 'Thêm vào giỏ hàng', exact: true }).click();
        await page.locator('#purchase-dialog').getByRole('button', { name: 'Thêm vào giỏ hàng', exact: true }).click();
        await page.getByRole('button', { name: 'Đóng thông báo' }).click();
        await page.locator('header').getByRole('link', { name: /Giỏ hàng/ }).click();
        await shot('cart');
        await page.getByRole('link', { name: 'Tiến hành thanh toán' }).click();
        const name = page.locator('#checkout-information-name');
        const note = page.getByLabel(/Ghi chú giao hàng/);
        await name.fill('Khach Kiem Thu');
        await note.fill('Du lieu gia lap');
        const draft = { nameLengthBefore: (await name.inputValue()).length, noteLengthBefore: (await note.inputValue()).length };
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await shot('before', true);
        await page.getByRole('link', { name: 'Chỉnh sửa giỏ hàng' }).click();
        await page.getByRole('button', { name: /Tăng/ }).click();
        await page.getByRole('link', { name: 'Tiến hành thanh toán' }).click();
        await page.waitForURL(/%3A2|:2/);
        await name.waitFor();
        await page.locator('#cart-drawer[open]').waitFor({ state: 'detached' });
        const state = { ...draft, nameLengthAfter: (await name.inputValue()).length, noteLengthAfter: (await note.inputValue()).length, ...await focus(page) };
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await shot('after', true);
        return state;
    });
    await Promise.all([
        checkout(390),
        checkout(1440),
        scenario('faq', 390, async (page, go, shot) => {
            await go('/faq/');
            const topic = page.getByRole('combobox', { name: 'Chủ đề câu hỏi' });
            await topic.scrollIntoViewIfNeeded();
            await topic.focus();
            for (const key of ['ArrowDown', 'End', 'Enter']) await topic.press(key);
            await shot('category');
            const selected = await focus(page);
            await page.keyboard.press('Tab');
            await shot('tab');
            return { selected, tab: await focus(page) };
        }),
        scenario('home', 390, async (page, go, shot) => {
            await go('/');
            const benefit = page.locator('button[popovertarget="home-benefits-details"]').first();
            await benefit.scrollIntoViewIfNeeded();
            await benefit.focus();
            await page.keyboard.press('Enter');
            await page.locator('#home-benefits-details:popover-open').waitFor();
            await shot('benefit-open');
            const steps = [await focus(page)];
            for (let i = 0; i < 4; i++) {
                await page.keyboard.press('Tab');
                steps.push(await focus(page));
            }
            return { steps };
        }),
        scenario('home-motion', 390, async (page, go, shot) => {
            await go('/');
            const video = page.locator('main video').first();
            await video.evaluate((element) => new Promise((done) => {
                const timer = setInterval(() => {
                    if (element.currentTime > 5) {
                        clearInterval(timer);
                        done();
                    }
                }, 150);
                setTimeout(() => { clearInterval(timer); done(); }, 7500);
            }));
            await shot('autoplay');
            return video.evaluate((element) => ({ currentTime: element.currentTime, duration: element.duration, loop: element.loop, controls: element.controls, paused: element.paused }));
        }, 'no-preference'),
    ]);
    await writeFile(resolve(baseline, 'states.json'), JSON.stringify(output, null, 2));
    console.log(JSON.stringify(output, null, 2));
} finally {
    await browser.close();
}
