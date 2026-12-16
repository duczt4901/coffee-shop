import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const origin = process.env.AUDIT_ORIGIN || 'http://localhost:3000';
const product = '/san-pham/trung-toan-coffee-robusta/';
const browser = await chromium.launch({ executablePath: process.env.AUDIT_CHROME, headless: true, args: ['--enable-unsafe-swiftshader'] });
const output = {};
const shot = (page, name) => page.screenshot({ path: resolve(here, '../screenshots', name + '.jpg'), type: 'jpeg', quality: 88, animations: 'disabled' });

async function visit(page, route) {
  const response = await page.goto(origin + route, { waitUntil: 'load', timeout: 18000 });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('[data-page-reveal]').waitFor({ state: 'hidden', timeout: 7000 }).catch(() => {});
  return response.status();
}

function geometry(node) {
  const rounded = (n) => Math.round(n * 10) / 10;
  const b = node.getBoundingClientRect();
  const css = getComputedStyle(node);
  return { tag: node.tagName, name: (node.getAttribute('aria-label') || node.innerText || '').trim().replace(/\s+/g,' ').slice(0,110), class: node.className, rect: [b.x,b.y,b.width,b.height,b.right,b.bottom].map(rounded), font: [css.fontSize,css.fontWeight,css.lineHeight], overflow: css.overflow, opacity: css.opacity, visibility: css.visibility, color: css.color, background: css.backgroundColor };
}

async function withPage(viewport, task) {
  const ctx = await browser.newContext({viewport, isMobile:viewport.width<=430 || viewport.height<450, hasTouch:viewport.width<=430 || viewport.height<450, locale:'vi-VN'});
  await ctx.route('**/*',(route)=>['GET','HEAD','OPTIONS'].includes(route.request().method()) ? route.continue() : route.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(7000);
  try { return await task(p, ctx); } finally { await ctx.close(); }
}

const run = async (name, fn) => {
  try { output[name] = await fn(); }
  catch (error) { output[name] = { error: error.message }; }
  console.log(name, output[name].error || 'done');
};

try {
  const scenarios = [
    ['focus-menu-cart-390', () => withPage({width:390,height:844}, async (p) => {
      await visit(p,'/');
      const toggle = p.locator('header summary');
      const cart = p.locator('#cart-drawer');
      const menu = p.locator('#site-navigation');
      const state = () => p.evaluate(() => ({ active:document.activeElement.tagName, label:document.activeElement.getAttribute('aria-label'), nativeMenu:document.querySelector('header details').open, cart:document.querySelector('#cart-drawer').open }));
      await p.keyboard.press('Tab');
      await p.keyboard.press('Enter');
      await p.waitForTimeout(900);
      const menuOpen = await state();
      await p.keyboard.press('Escape');
      await p.waitForTimeout(950);
      const menuClosed = await state();
      await toggle.press('Enter');
      await p.waitForTimeout(900);
      const menuCartLink = menu.getByRole('link',{name:'Giỏ hàng'});
      await menuCartLink.press('Enter');
      await p.waitForTimeout(950);
      const cartOpen = await state();
      await shot(p,'evidence-cart-focus-open-390');
      await p.keyboard.press('Escape');
      await cart.waitFor({state:'hidden'});
      await p.waitForTimeout(800);
      const cartClosed = await state();
      await p.keyboard.press('Shift+Tab');
      const backward = await state();
      await p.getByRole('link',{name:/Giỏ hàng, 0 sản phẩm/}).press('Enter');
      await cart.waitFor({state:'visible'});
      await p.keyboard.press('Escape');
      await cart.waitFor({state:'hidden'});
      await p.waitForTimeout(800);
      return { menuOpen, menuClosed, cartOpen, cartClosed, backward, directCartClosed:await state() };
    })],
    ['menu-landscape', () => withPage({width:844,height:390},async(p)=>{
      await visit(p,'/faq/');
      await p.locator('header summary').click();
      const menu = p.locator('#site-navigation[role="dialog"]');
      await menu.waitFor({state:'visible'});
      await p.waitForTimeout(850);
      const close = menu.locator('[data-menu-close]');
      const zalo = menu.getByRole('link',{name:/Liên hệ Zalo/});
      const before = { close:await close.evaluate(geometry), zalo:await zalo.evaluate(geometry) };
      await shot(p,'evidence-menu-landscape-top');
      await zalo.scrollIntoViewIfNeeded();
      await p.waitForTimeout(250);
      const after = { close:await close.evaluate(geometry), zalo:await zalo.evaluate(geometry) };
      await shot(p,'evidence-menu-landscape-bottom');
      return { before,after };
    })],
    ['faq-topic-320', () => withPage({width:320,height:720},async(p)=>{
      await visit(p,'/faq/');
      const combo=p.getByRole('combobox',{name:'Chủ đề câu hỏi'});
      await combo.press('ArrowDown');
      await combo.press('ArrowDown');
      const list=p.getByRole('listbox',{name:'Chủ đề câu hỏi'});
      const options=await list.getByRole('option').allTextContents();
      await shot(p,'evidence-faq-topic-open-320');
      await combo.press('Enter');
      await p.waitForTimeout(1250);
      const title=p.getByRole('heading',{name:'Bảo quản',exact:true});
      const summary=title.locator('..').locator('summary').first();
      const outcome = {options, value:await combo.innerText(), heading:await title.evaluate(geometry), combo:await combo.evaluate(geometry)};
      await shot(p,'evidence-faq-topic-destination-320');
      if(await summary.count()) {
        await summary.press('Enter'); 
        await p.waitForTimeout(650);
        outcome.expanded=await summary.getAttribute('aria-expanded');
      }
      return outcome;
    })],
    ['checkout-address-390', () => withPage({width:390,height:844}, async(p,ctx)=>{
      const api = [];
      p.on('response',(r)=>{if(r.url().includes('/api/checkout-config'))api.push(r.status());});
      await visit(p,product);
      const buy=p.getByRole('button',{name:/Mua ngay ·/});
      await buy.click();
      const dialog=p.locator('#purchase-dialog[open]');
      await dialog.getByRole('button',{name:'Tiến hành thanh toán'}).click();
      await p.waitForURL('**/thanh-toan/**');
      const failure=p.getByText('Chưa tải được thông tin giao hàng.');
      await failure.waitFor();
      await failure.scrollIntoViewIfNeeded();
      await shot(p,'evidence-checkout-unavailable-390');
      const local={api:[...api], url:p.url(), error:await failure.innerText(), cta:await p.getByRole('button',{name:'Đặt hàng COD'}).isDisabled()};
      await ctx.route('**/api/checkout-config',(route)=>route.fulfill({status:200,json:{enabled:true,freeShippingThreshold:300000,shippingFee:30000,turnstileSiteKey:'ui-audit-placeholder'}}));
      await failure.getByRole('button',{name:'Thử lại'}).click();
      await failure.waitFor({state:'hidden'});
      const city=p.locator('[data-address-control=city]');
      await city.click();
      const search=p.getByRole('combobox',{name:/Tìm tỉnh/});
      await search.fill('zzzzzzz');
      const noResult=await p.getByText('Không tìm thấy kết quả.').isVisible();
      await shot(p,'fixture-address-empty-390');
      await search.fill('lam dong');
      const matches=await p.getByRole('listbox').getByRole('option').allTextContents();
      await search.press('Enter');
      const cityText=await city.innerText();
      const ward=p.locator('[data-address-control=ward]');
      await ward.click();
      const wardResults=await p.getByRole('listbox').getByRole('option').allTextContents();
      await shot(p,'fixture-address-list-390');
      await p.keyboard.press('Escape');
      const afterEscape=await p.evaluate(()=>document.activeElement.getAttribute('data-address-control'));
      return { local, fixture: {noResult, matches, cityText, wardCount:wardResults.length, afterEscape, ctaDisabled:await p.getByRole('button',{name:'Đặt hàng COD'}).isDisabled()} };
    })],
    ['home-editorial-390', () => withPage({width:390,height:844},async(p)=>{
      await visit(p,'/');
      const intro=p.locator('[data-section=coffee-intro]');
      const title=intro.locator('h2');
      await p.evaluate(()=>window.scrollTo({top:1460,behavior:'instant'}));
      await p.waitForTimeout(1600);
      await shot(p,'evidence-home-intro-in-view-390');
      const live={section:await intro.evaluate(geometry), title:await title.evaluate(geometry), body:await intro.innerText()};
      const section=p.locator('main section').filter({has:p.getByRole('heading',{name:/CÁI ĐANH/i})}).last();
      const header=section.getByRole('heading',{name:/CÁI ĐANH/i});
      await header.scrollIntoViewIfNeeded();
      await p.waitForTimeout(1300);
      await shot(p,'evidence-home-coffee-process-copy-390');
      return {live,process:(await section.innerText()).slice(0,1100)};
    })],
    ['breakpoints', () => withPage({width:768,height:1000}, async(p)=>{
      const values=[];
      for (const w of [575,576,719,720,721,767,768,769,895,896,897,1023,1024,1025]) {
        await p.setViewportSize({width:w,height:1000});
        await visit(p,'/san-pham/');
        values.push(await p.evaluate(()=>{
          const main=document.querySelector('main');
          const grid=main.querySelector('#bo-suu-tap ul');
          const first=main.querySelector('h2');
          return [innerWidth,document.documentElement.scrollWidth,getComputedStyle(grid).gridTemplateColumns,Math.round(first.getBoundingClientRect().width)];
        }));
      }
      return values;
    })],
    ['availability-and-contrast', () => withPage({width:390,height:844}, async(p)=>{
      const record=[];
      for (const suffix of ['','-500g','-1000g', 'arabica']) {
        const slug=suffix==='arabica' ? 'trung-toan-coffee-arabica' : 'trung-toan-coffee-robusta'+suffix;
        await visit(p,'/san-pham/'+slug+'/');
        const actions=p.locator('[data-product-purchase-hero]');
        const item={slug, actions:await actions.getByRole('button').allTextContents(), disabled:await actions.getByRole('button').evaluateAll(a=>a.map(b=>b.disabled))};
        if (suffix==='-500g') {
          await actions.scrollIntoViewIfNeeded();
          await p.waitForTimeout(650);
          await shot(p,'evidence-large-pack-sold-out-390');
        }
        const originStory=p.locator('[aria-labelledby=product-story-title]');
        const paragraph=originStory.locator('p').first();
        const body=await paragraph.evaluate(geometry);
        const background=await originStory.evaluate(x=>getComputedStyle(x).backgroundColor);
        const luma=(css)=>css.match(/\d+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[0.2126,0.7152,0.0722][i],0);
        const [dark,light]=[luma(body.color),luma(background)].sort((a,b)=>a-b);
        item.story={ text:body.name, font:body.font, color:body.color, background, ratio:Number(((light+0.05)/(dark+0.05)).toFixed(2))};
        if (suffix==='' || suffix==='arabica') {
          await paragraph.scrollIntoViewIfNeeded();
          await p.waitForTimeout(700);
          await shot(p,'evidence-story-contrast-'+(suffix||'robusta')+'-390');
        }
        record.push(item);
      }
      return record;
    })],
  ];
  await Promise.all(scenarios.map(([name,fn])=>run(name, fn)));
  await writeFile(resolve(here,'spot-checks.json'), JSON.stringify(output,null,2)+'\n');
} finally {
  await browser.close();
}
