import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.AUDIT_ORIGIN || 'http://127.0.0.1:3100');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)) throw new Error('A loopback audit server is required.');
if (!process.env.AUDIT_OUTPUT) throw new Error('Set AUDIT_OUTPUT to a review evidence directory.');
const folder = resolve(process.env.AUDIT_OUTPUT);
const retry = process.env.AUDIT_RETRY === '1';
const browser = await chromium.launch({ executablePath: process.env.AUDIT_CHROME, headless: true, args: ['--enable-unsafe-swiftshader'] });
const records = retry ? JSON.parse(await readFile(resolve(folder,'flows.json'),'utf8')).filter(row=>!row.error) : [];
const completed = new Set(records.map(({name,width})=>`${name}:${width}`));

async function check(name, width, run, motion = 'reduce') {
    if (completed.has(`${name}:${width}`)) return;
    const height = { 360:800, 390:844, 768:1024, 1920:1080 }[width] || 900;
    const context = await browser.newContext({ viewport:{ width,height }, reducedMotion:motion, locale:'vi-VN', serviceWorkers:'block' });
    await context.route('**/*', (route) => {
        const request = route.request();
        const url = new URL(request.url());
        return url.origin === origin.origin && request.method() === 'GET' && !url.pathname.startsWith('/api/') ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(22000);
    const shots = [];
    async function go(path) {
        const response = await page.goto(new URL(path, origin).href, { waitUntil:'domcontentloaded', timeout:60000 });
        if (!response?.ok()) throw new Error(`Navigation returned ${response?.status()}`);
        await page.locator('#site-navigation[data-enhanced="true"]').waitFor({state:'attached'});
        await page.evaluate(() => Promise.race([document.fonts.ready, new Promise(resolve=>setTimeout(resolve,1800))]));
    }
    async function shot(suffix) {
        const file = `${name}-${suffix}-${width}.jpg`;
        await page.screenshot({ path:resolve(folder,file), type:'jpeg', quality:84, animations:'disabled' });
        shots.push(file);
    }
    try {
        records.push({ name,width,height,shots,...await run(page,go,shot) });
    } catch (error) {
        records.push({ name,width,height,shots,error:error.message });
    } finally {
        await context.close();
    }
}

const state = (page) => page.evaluate(() => {
    const focused = document.activeElement;
    return {
        hash:location.hash,
        scroll:Math.round(scrollY),
        focus:focused?.id || focused?.getAttribute('aria-label') || (focused?.tagName !== 'BODY' && focused?.textContent?.trim().slice(0,100)) || focused?.tagName,
        focusInModal:!!focused?.closest('dialog:modal'),
    };
});
const rob = '/san-pham/trung-toan-coffee-robusta/';
const grand = '/san-pham/trung-toan-coffee-robusta-1000g/';
const rotate = (page, y) => page.evaluate((top) => window.scrollTo({ top, behavior:'instant' }), y);
const settled = (page, ms=240) => page.waitForTimeout(ms);

const caseContact = (width) => check('contact',width,async (page,go,shot) => {
    await go('/lien-he/');
    const form = page.locator('form').filter({ has:page.locator('input[name="contactInfo"]') }).first();
    await form.scrollIntoViewIfNeeded();
    await shot('empty');
    const button = form.locator('button[type="submit"]');
    const label = await button.innerText();
    await form.locator('input[name="name"]').fill('Khach Kiem Thu');
    await form.locator('input[name="contactInfo"]').fill('0900000000');
    await button.click();
    const draft = page.locator('textarea[readonly]').first();
    await draft.waitFor();
    await settled(page);
    await shot('draft');
    return { label, hasDraft:(await draft.inputValue()).includes('Khach Kiem Thu'), ...await state(page) };
});
const caseWholesale = (width) => check('wholesale',width,async (page,go,shot) => {
    await go('/cung-cap/');
    const catalogue = page.locator('main a[href="#bang-gia-si"]').first();
    const label = await catalogue.innerText();
    await catalogue.click();
    await settled(page,700);
    await shot('catalogue');
    const section = page.locator('#nhan-bao-gia');
    const quote = section.locator('a[href^="/lien-he"]').first();
    await quote.scrollIntoViewIfNeeded();
    await shot('quote');
    const href = await quote.getAttribute('href');
    await quote.click();
    await page.waitForURL(/\/lien-he\//);
    await settled(page,600);
    await shot('destination');
    return { label,href, ...await state(page) };
});
const casePurchase = (width) => check('purchase',width,async (page,go,shot) => {
    await go(width===360 ? grand : rob);
    const add = page.locator('[data-product-add]').first();
    const purchaseBar = page.locator('[data-product-purchase-bar]');
    await add.waitFor({state:'visible'});
    const initial = await add.boundingBox();
    await shot('top');
    await rotate(page,Math.ceil(initial.y+initial.height+72));
    await settled(page);
    await shot('scrolled');
    const scrolled = await state(page);
    const sticky = await purchaseBar.evaluate((element) => ({ inert:element.inert, visibility:getComputedStyle(element).visibility }));
    return { initial, sticky, ...scrolled };
});
const caseStory = (slug,width) => check(slug,width,async(page,go,shot) => {
    await go(`/san-pham/${slug}/`);
    const area = page.locator('section[aria-labelledby="product-story-title"]');
    const location = await area.evaluate(e => e.getBoundingClientRect().top+scrollY);
    await rotate(page,Math.max(0,Math.round(location)-60));
    await settled(page);
    await shot('story');
    const palette = await area.evaluate((section) => {
        const bg = getComputedStyle(section).backgroundColor;
        const roles = ['h2','p','a','figcaption'].map((selector) => {
            const element=section.querySelector(selector);
            const css=element && getComputedStyle(element);
            return {selector, color:css?.color, border:css?.borderTopColor, size:css?.fontSize};
        });
        return {bg,roles};
    });
    return { palette };
});
const caseFaq = (width) => check('faq',width,async (page,go,shot) => {
    await go('/faq/');
    if (width<768) {
        const picker = page.getByRole('combobox', { name:'Chủ đề câu hỏi' });
        await picker.scrollIntoViewIfNeeded();
        await picker.focus();
        for (const key of ['ArrowDown','End','Enter']) await picker.press(key);
    } else {
        const link = page.locator('main a[href="#hop-tac"]:visible').first();
        await link.focus();
        await page.keyboard.press('Enter');
    }
    await settled(page,700);
    await shot('category');
    const selected = await state(page);
    await page.keyboard.press('Tab');
    await shot('tab');
    return { selected,tab:await state(page) };
});
const caseBenefits = (width) => check('benefits',width,async (page,go,shot) => {
    await go('/');
    const section = page.locator('[data-section="benefits"]');
    const trigger = section.locator('button').first();
    await trigger.scrollIntoViewIfNeeded();
    await trigger.focus();
    await page.keyboard.press('Enter');
    const panel = page.locator('#home-benefits-details');
    await panel.waitFor({state:'visible'});
    await shot('open');
    const open = await state(page);
    const tabSteps=[];
    for (let i=0;i<3;i++) {
        await page.keyboard.press('Tab');
        tabSteps.push(await state(page));
    }
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    await settled(page);
    await shot('closed');
    const escaped = await trigger.evaluate(e=>e===document.activeElement);
    return {open,tabSteps,escaped};
});
const caseCart = (width) => check('menu-cart',width,async (page,go,shot) => {
    await go('/san-pham/');
    const menu = page.getByLabel('Mở menu');
    await menu.click();
    const menuCart = page.locator('#site-navigation [aria-controls="cart-drawer"]');
    await menuCart.click();
    const drawer = page.locator('#cart-drawer');
    await drawer.waitFor({state:'visible'});
    await shot('open');
    await page.keyboard.press('Escape');
    await drawer.waitFor({state:'hidden'});
    await settled(page);
    await shot('closed');
    return await state(page);
});
const caseVideo = (width,motion) => check(motion==='reduce'?'video-reduce':'video',width,async (page,go,shot) => {
    await go('/');
    const video = page.locator('main video').first();
    const read = () => video.evaluate(e=>({paused:e.paused,currentTime:e.currentTime,source:!!e.getAttribute('src'),duration:Number.isFinite(e.duration)?e.duration:null}));
    await settled(page,900);
    const initial = await read();
    await shot('initial');
    const pause = page.getByRole('button',{name:/Tạm dừng.*video/i});
    const play = page.getByRole('button',{name:/Phát.*video/i});
    const hadControl = await pause.or(play).count();
    if (!hadControl) return {initial,hadControl};
    if (await pause.isVisible()) await pause.click();
    const paused = await read();
    await shot('paused');
    await rotate(page,2*await page.evaluate(()=>innerHeight));
    await settled(page,500);
    await rotate(page,0);
    await settled(page,500);
    const returned = await read();
    if (await play.isVisible()) await play.click();
    await settled(page,650);
    const resumed = await read();
    await shot('resume');
    return {initial,hadControl,paused,returned,resumed};
}, motion);
const caseScene = (width,motion) => check(motion==='reduce'?'scene-reduce':'scene-motion',width,async(page,go,shot)=>{
    await go('/');
    const scene=page.locator('[data-coffee-scene]');
    await scene.scrollIntoViewIfNeeded();
    await scene.evaluate(async element=>{
        for(const image of element.querySelectorAll('img')) image.loading='eager';
        await Promise.race([Promise.allSettled([...element.querySelectorAll('img')].map(image=>image.decode())),new Promise(resolve=>setTimeout(resolve,5000))]);
    });
    await settled(page,600);
    await shot('artwork');
    return {scene:await scene.evaluate(element=>{
        const box=node=>{
            const {x,y,width,height}=node.getBoundingClientRect();
            return [x,y,width,height].map(Math.round);
        };
        return {bounds:box(element),images:[...element.querySelectorAll('img')].map(image=>({loaded:image.naturalWidth>0,shown:image.checkVisibility(),bounds:box(image)}))};
    })};
},motion);

try {
    await mkdir(folder,{recursive:true});
    const runColorStories = ['trung-toan-coffee-robusta','trung-toan-coffee-arabica','trung-toan-coffee-robusta-500g','trung-toan-coffee-robusta-1000g'];
    const actions = [
        ...[390,1440].flatMap(width=>[()=>caseContact(width),()=>caseWholesale(width),()=>caseFaq(width)]),
        ...[360,390,1440].map(width=>()=>casePurchase(width)),
        ...runColorStories.map(slug=>()=>caseStory(slug,390)),
        ()=>caseBenefits(390),()=>caseBenefits(1440),()=>caseCart(390),
        ()=>caseVideo(390,'no-preference'),()=>caseVideo(390,'reduce'),
        ...[390,1440].flatMap(width=>[()=>caseScene(width,'reduce'),()=>caseScene(width,'no-preference')]),
    ];
    await Promise.all(Array.from({length:retry?1:3},async()=>{for(let action=actions.shift();action;action=actions.shift())await action();}));
    records.sort((a,b)=>a.name.localeCompare(b.name)||a.width-b.width);
    await writeFile(resolve(folder,'flows.json'),JSON.stringify(records,null,2)+'\n');
    console.log(JSON.stringify(records.map(({name,width,shots,error})=>({name,width,shots:shots.length,error})),null,2));
    if (records.some(result=>result.error)) process.exitCode=1;
} finally {
    await browser.close();
}
