import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const origin = new URL(process.env.AUDIT_ORIGIN || 'http://127.0.0.1:3100');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)) throw new Error('A loopback audit server is required.');
if (!process.env.AUDIT_OUTPUT) throw new Error('Set AUDIT_OUTPUT to a review evidence directory.');
const folder = resolve(process.env.AUDIT_OUTPUT);
const browser = await chromium.launch({ executablePath:process.env.AUDIT_CHROME, headless:true });
const robusta = { slug:'trung-toan-coffee-robusta', variationId:424, quantity:1 };
const arabica = { slug:'trung-toan-coffee-arabica', variationId:421, quantity:1 };
const cartKey = 'coffee-shop-cart-v1';
const config = { enabled:true, freeShippingThreshold:300000, shippingFee:20000, turnstileSiteKey:'fixture-site-key' };
const mode = process.env.AUDIT_EXPECT || 'after';
const url = new URL('/thanh-toan/',origin);
for (const item of [robusta,arabica]) url.searchParams.append('item',item.slug+'~'+item.variationId+':1');

async function measure(width,height) {
    const requests = [];
    const screenshots = [];
    const steps = [];
    const context = await browser.newContext({ viewport:{width,height}, reducedMotion:'reduce', locale:'vi-VN', serviceWorkers:'block' });
    await context.addInitScript(({ items, cartKey, origin }) => {
        if (location.origin !== origin) return;
        if (!sessionStorage.getItem('audit-checkout-seeded')) {
            localStorage.setItem(cartKey,JSON.stringify(items));
            sessionStorage.setItem('audit-checkout-seeded','true');
        }
        let callback;
        window.turnstile = {
            render(_element, options) {
                callback = options.callback;
                return 'fixture-widget';
            },
            execute() { queueMicrotask(() => callback('local-fixture-token')); },
            remove() { callback = undefined; },
        };
    }, { items:[robusta,arabica], cartKey, origin:origin.origin });
    await context.route('**/*', async (route) => {
        const request = route.request();
        const target = new URL(request.url());
        if (target.origin !== origin.origin) return route.abort();
        if (target.pathname === '/api/checkout-config' && request.method() === 'GET') return route.fulfill({ json:config });
        if (target.pathname === '/api/orders' && request.method() === 'POST') {
            const payload = request.postDataJSON();
            requests.push(payload);
            if (requests.length === 1) return route.fulfill({ status:409, json:{ code:'shipping_changed', error:'Phí giao hàng đã thay đổi trong dữ liệu kiểm thử.', policy:{ ...config,shippingFee:25000 } } });
            return route.fulfill({ status:201, json:{ orderNumber:'FIXTURE-001', subtotal:119000, shippingFee:25000, total:144000 } });
        }
        if (target.pathname.startsWith('/api/') || request.method() !== 'GET') return route.abort();
        return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    const form = page.locator('form[action="/api/orders"]');
    const order = () => page.getByRole('button',{name:/Đặt hàng COD/});
    const drawer = page.locator('#cart-drawer');
    const edit = () => page.getByRole('link',{name:'Chỉnh sửa giỏ hàng'});
    const apply = () => drawer.getByRole('link',{name:'Tiến hành thanh toán'});
    const selected = () => page.evaluate(() => new URLSearchParams(location.search).getAll('item'));
    const focus = () => page.evaluate(() => ({
        tag:document.activeElement?.localName,
        id:document.activeElement?.id,
        text:document.activeElement?.localName==='body'?'':document.activeElement?.innerText?.trim().slice(0,130),
    }));
    async function picture(state) {
        const file = 'checkout-'+state+'-'+width+'.jpg';
        await page.evaluate(() => scrollTo({top:0,behavior:'instant'}));
        await page.screenshot({ path:resolve(folder,file), type:'jpeg', quality:83, fullPage:true, animations:'disabled' });
        screenshots.push(file);
    }
    async function waitForSubmit() {
        await page.waitForFunction(() => {
            const submit = document.querySelector('form[action="/api/orders"] button[type="submit"]');
            return submit && !submit.disabled;
        });
    }
    async function selectAddress(name, search) {
        await form.locator('[data-address-control="'+name+'"]').click();
        const picker = form.getByRole('combobox');
        if (search) await picker.fill(search);
        const item = form.getByRole('option').first();
        const text = await item.innerText();
        await item.click();
        return text;
    }
    function draft() {
        return form.evaluate(node => Object.fromEntries([...new FormData(node)].filter(([key])=>key!=='website')));
    }
    async function adjust(name) {
        const line = drawer.locator('[data-cart-item="'+robusta.slug+'~'+robusta.variationId+'"]');
        await line.getByRole('button',{name:new RegExp(name)}).click();
    }
    async function checkQuantity(quantity, count) {
        await page.waitForFunction(([quantity,count]) => {
            const items = new URLSearchParams(location.search).getAll('item');
            return items.length===count && items.includes('trung-toan-coffee-robusta~424:'+quantity);
        },[quantity,count]);
        await drawer.waitFor({state:'hidden'});
        await form.waitFor();
    }
    try {
        await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000});
        await waitForSubmit();
        const fake = { name:'Khach Kiem Thu', phone:'0900000000', email:'kiem-thu@example.invalid', address:'123 Duong Kiem Thu', notes:'Du lieu gia lap' };
        for (const [name,value] of Object.entries(fake)) await form.locator('[name="'+name+'"]').fill(value);
        fake.city = await selectAddress('city','Hà Nội');
        fake.ward = await selectAddress('ward');
        assert.deepEqual(await draft(),fake);
        await picture('filled');
        await edit().click();
        await adjust('Tăng');
        await page.waitForFunction(() => document.querySelector('#cart-drawer a[href*="%3A2"]') !== null);
        await apply().click();
        await checkQuantity(2,2);
        const increased = await draft();
        const increasedFocus = await focus();
        steps.push({ label:'tăng 1 thành 2', selected:await selected(), draftPreserved:Object.entries(fake).every(([key,value])=>increased[key]===value), focus:increasedFocus, totals:(await form.locator('dd').allTextContents()).slice(-3) });
        await picture('increased');
        if (mode==='before') {
            assert.equal(increased.name,'');
            assert.equal(increased.notes,'');
            return { width,height,steps,screenshots,requestCount:0 };
        }
        assert.deepEqual(increased,fake);
        assert.notEqual(increasedFocus.tag,'body','Focus must return to a visible checkout control.');
        assert((await form.locator('dd').allTextContents()).includes('Miễn phí'));
        await edit().click();
        await adjust('Giảm');
        await drawer.getByRole('checkbox',{name:/Chọn .*Arabica/}).uncheck();
        await apply().click();
        await checkQuantity(1,1);
        assert.deepEqual(await draft(),fake);
        assert((await form.locator('dd').allTextContents()).includes('20.000 ₫'));
        steps.push({ label:'giảm 2 còn 1 và bỏ chọn Arabica',selected:await selected(),draftPreserved:true,focus:await focus(),totals:(await form.locator('dd').allTextContents()).slice(-3) });
        await picture('decreased');
        await edit().click();
        await drawer.getByRole('checkbox',{name:/Chọn .*Robusta/}).uncheck();
        assert(await drawer.getByRole('button',{name:'Tiến hành thanh toán'}).isDisabled());
        await page.keyboard.press('Escape');
        await drawer.waitFor({state:'hidden'});
        assert.deepEqual(await draft(),fake);
        steps.push({ label:'bỏ chọn toàn bộ rồi Escape',draftPreserved:true,focus:await focus() });
        await order().click();
        await page.getByRole('alert').filter({hasText:'Phí giao hàng đã thay đổi'}).waitFor();
        assert.deepEqual(await draft(),fake);
        assert((await form.locator('dd').allTextContents()).includes('25.000 ₫'));
        assert.equal(requests.length,1);
        assert.equal(requests[0].shippingFee,20000);
        await page.locator('details[open] li[data-state="failed"]').filter({hasText:'phí giao hàng'}).waitFor();
        assert.deepEqual(requests[0].items,[robusta]);
        await picture('shipping-changed');
        await order().click();
        await page.getByText('Đơn hàng FIXTURE-001').waitFor();
        await page.waitForFunction(() => window.scrollY === 0);
        assert.equal(await page.locator('details li[data-state="done"]').count(),8);
        assert.equal(requests.length,2);
        assert.equal(requests[1].shippingFee,25000);
        assert.notEqual(requests[1].reference,requests[0].reference);
        assert.equal(requests[1].turnstileToken,'local-fixture-token');
        assert.deepEqual(requests[1].customer,Object.fromEntries(Object.entries(fake).filter(([key])=>key!=='notes')));
        assert.equal(requests[1].notes,fake.notes);
        assert.deepEqual(await page.evaluate((key)=>JSON.parse(localStorage.getItem(key)),cartKey),[arabica]);
        steps.push({ label:'phí đổi 20.000→25.000, thử lại và nhận xác nhận mô phỏng',draftPreserved:true,distinctReferences:true,cartRemaining:'Arabica ×1',focus:await focus() });
        await picture('receipt');
        await page.getByRole('link',{name:'Tiếp tục mua sắm'}).click();
        await page.waitForURL(/\/san-pham\//);
        await page.locator('header').getByRole('link',{name:/Giỏ hàng/}).click();
        await drawer.getByRole('checkbox',{name:/Chọn .*Arabica/}).check();
        await drawer.getByRole('link',{name:'Tiến hành thanh toán'}).click();
        await form.waitFor();
        assert.equal((await draft()).name,'');
        steps.push({ label:'rời và quay lại checkout',recipientCleared:true });
        return { width,height,steps,screenshots,requestCount:requests.length };
    } catch (error) {
        await picture('failure').catch(()=>{});
        const diagnostics = await page.evaluate(() => ({ search:location.search,drawerOpen:document.querySelector('#cart-drawer')?.open,focus:document.activeElement?.localName })).catch(()=>({}));
        return { width,height,steps,screenshots,requestCount:requests.length,diagnostics,error:error.message };
    } finally {
        await context.close();
    }
}

try {
    await mkdir(folder,{recursive:true});
    const results = await Promise.all([measure(390,844),measure(1440,900)]);
    await writeFile(resolve(folder,'checkout.json'),JSON.stringify(results,null,2)+'\n');
    console.log(JSON.stringify(results,null,2));
    if (results.some(result=>result.error)) process.exitCode=1;
} finally {
    await browser.close();
}
