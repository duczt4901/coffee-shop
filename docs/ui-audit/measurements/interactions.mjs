import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const origin = process.env.AUDIT_ORIGIN || 'http://localhost:3000';
const product = '/san-pham/trung-toan-coffee-robusta/';
const screenshots = resolve(here, '../screenshots');
const browser = await chromium.launch({ executablePath: process.env.AUDIT_CHROME, headless: true, args: ['--enable-unsafe-swiftshader'] });
const findings = {};
const shot = (page, name, fullPage = false) => page.screenshot({ path: resolve(screenshots, name + '.jpg'), type: 'jpeg', quality: 85, fullPage, animations: 'disabled' });
const visit = async (page, route) => {
  const response = await page.goto(origin + route, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('[data-page-reveal]').waitFor({ state: 'hidden', timeout: 7000 }).catch(() => {});
  return response.status();
};

function inspect(selector) {
  const round = (n) => Math.round(n * 10) / 10;
  const p = (el) => {
    const r = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    return { tag: el.tagName, class: typeof el.className === 'string' ? el.className : '', text: (el.getAttribute('aria-label') || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 100), box: [r.x,r.y,r.width,r.height].map(round), color: css.color, background: css.backgroundColor, overflow: css.overflow, outline: css.outline, size: css.fontSize, weight: css.fontWeight, focusVisible: el.matches(':focus-visible'), scroll: [el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight] };
  };
  return { active:p(document.activeElement), scrollY, title:document.title, url:location.pathname, viewport:[innerWidth,innerHeight], rows:[...document.querySelectorAll(selector)].map(p) };
}

try {
  for (const [width,height] of [[320,720],[390,844],[844,390],[1440,900]]) {
    const ctx = await browser.newContext({ viewport: {width,height}, hasTouch: width < 900, isMobile: width < 900, locale: 'vi-VN' });
    // No order or lead submissions are allowed in this test harness.
    await ctx.route('**/*', (route) => {
      const method = route.request().method();
      return ['GET','HEAD','OPTIONS'].includes(method) ? route.continue() : route.abort();
    });
    const page = await ctx.newPage();
    const f = findings[width] = {};
    try {
      await visit(page,'/');
      f.firstTabs = [];
      for (let i=0; i<7; i++) {
        await page.keyboard.press('Tab');
        f.firstTabs.push((await page.evaluate(inspect, '[data-site-header]')).active);
      }
      await page.locator('header summary').press('Enter');
      const menu = page.locator('#site-navigation[role="dialog"]');
      await menu.waitFor({state:'visible'});
      await page.waitForTimeout(900);
      f.menu = await page.evaluate(inspect,'#site-navigation, #site-navigation nav, #site-navigation a, #site-navigation button');
      f.menu.focusSequence = [];
      for (let i=0;i<17;i++) {
        await page.keyboard.press('Tab');
        f.menu.focusSequence.push((await page.evaluate(inspect,'#site-navigation')).active);
      }
      await shot(page,'state-menu-'+width);
      await page.keyboard.press('Escape');
      await menu.waitFor({state:'hidden'});
      await page.waitForTimeout(750);
      f.menuEscape = await page.evaluate(inspect,'header summary');

      await page.locator('header summary').click();
      await menu.waitFor({state:'visible'});
      await menu.getByRole('link',{name:'Giỏ hàng'}).click();
      const cart = page.locator('#cart-drawer');
      await cart.waitFor({state:'visible'});
      await page.waitForTimeout(500);
      f.emptyCart = await page.evaluate(inspect,'#cart-drawer, #cart-drawer a, #cart-drawer button');
      await shot(page,'state-cart-empty-'+width);
      await page.keyboard.press('Escape');
      await cart.waitFor({state:'hidden'});
      f.cartEscapeFromMenu = await page.evaluate(inspect,'header summary');

      await visit(page,product);
      const gallery = page.getByRole('button',{name:/Xem ảnh 2/});
      await gallery.click();
      f.gallery = { secondSelected:await gallery.getAttribute('aria-pressed') };
      const add = page.getByRole('button',{ name:'Thêm vào giỏ hàng' });
      await add.click();
      const dialog = page.locator('dialog[open]').filter({hasText:/Thêm vào giỏ hàng/});
      await dialog.waitFor({state:'visible'});
      await page.waitForTimeout(450);
      f.purchase = { snapshot:await dialog.ariaSnapshot(), box:await page.evaluate(inspect,'dialog[open],dialog[open] button,dialog[open] input,dialog[open] label') };
      await shot(page,'state-purchase-'+width);
      await dialog.getByRole('button',{name:/Thêm vào giỏ hàng/}).click();
      await dialog.waitFor({state:'hidden'});
      if (!(await cart.isVisible())) {
        await page.getByRole('link',{name:/Giỏ hàng, \d+ sản phẩm/}).click();
      }
      await cart.waitFor({state:'visible'});
      await page.waitForTimeout(550);
      f.cartFilled = {snapshot:await cart.ariaSnapshot(), geometry:await page.evaluate(inspect,'#cart-drawer,#cart-drawer a,#cart-drawer button,#cart-drawer input,#cart-drawer label')};
      await shot(page,'state-cart-filled-'+width);
      await cart.getByRole('checkbox',{name:'Chọn tất cả'}).uncheck();
      f.cartDisabled = await cart.getByRole('button',{name:'Tiến hành thanh toán'}).isDisabled();
      await cart.getByRole('checkbox',{name:'Chọn tất cả'}).check();
      await cart.getByRole('link',{name:'Tiến hành thanh toán'}).click();
      await page.waitForURL('**/thanh-toan/**');
      await page.waitForTimeout(1200);
      f.checkout = {snapshot:await page.locator('main').ariaSnapshot(), geometry:await page.evaluate(inspect,'main input,main select,main button,main textarea,main label')};
      const heading = page.locator('main h1');
      await heading.scrollIntoViewIfNeeded();
      await shot(page,'state-checkout-filled-'+width,true);
      const firstAddress = page.locator('main select').first();
      if (await firstAddress.count() && await firstAddress.isEnabled()) {
        f.addressChoice = await firstAddress.evaluate((el) => [...el.options].slice(0,4).map(o => o.text));
      }
    } catch(error) {
      f.error = error.message;
    }
    try {
      await visit(page,'/faq/');
      const summary = page.locator('main summary').first();
      await summary.press('Enter');
      await page.waitForTimeout(750);
      f.faq = { expanded:await summary.getAttribute('aria-expanded'), body:await summary.locator('..').innerText() };
      await shot(page,'state-faq-open-'+width);
      const topic = page.getByRole('combobox',{name:'Chủ đề câu hỏi'});
      if (await topic.isVisible()) {
        await topic.press('ArrowDown');
        await topic.press('ArrowDown');
        await topic.press('Enter');
        await page.waitForTimeout(1200);
        f.faq.category = await page.evaluate(inspect,'main select, main h2');
      }
    } catch(error) { f.faqError = error.message; }
    try {
      await visit(page,'/lien-he/');
      const form = page.locator('footer form');
      const submit = form.getByRole('button',{name:'Nhận tư vấn'});
      await submit.click();
      f.contactValidation = await page.evaluate(inspect,'footer form input,footer form button');
      f.contactValidity = await form.locator('input').evaluateAll((inputs)=>inputs.map(x=>({name:x.name,valid:x.validity.valid,message:x.validationMessage})));
      await shot(page,'state-contact-validation-'+width);
    } catch(error) { f.contactError = error.message; }
    await ctx.close();
    console.log(width, Object.keys(f).join(', '), f.error || '');
    await writeFile(resolve(here,'interactions.json'), JSON.stringify(findings,null,2) + '\n');
  }

  for (const mode of ['reduce','no-preference']) {
    const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:mode});
    const f = findings['motion-' + mode] = {};
    await visit(page,'/');
    await page.waitForTimeout(1200);
    f.before = await page.locator('video').evaluateAll((videos)=>videos.map(v=>({paused:v.paused,time:v.currentTime,auto:v.autoplay,loop:v.loop,visible:!!v.getBoundingClientRect().height})));
    await page.waitForTimeout(1100);
    f.after = await page.locator('video').evaluateAll((videos)=>videos.map(v=>({paused:v.paused,time:v.currentTime,auto:v.autoplay,loop:v.loop,visible:!!v.getBoundingClientRect().height})));
    f.heroControls = await page.locator('main').locator('button').allTextContents();
    await page.close();
  }
  await writeFile(resolve(here,'interactions.json'), JSON.stringify(findings,null,2) + '\n');
} finally {
  await browser.close();
}
