import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.AUDIT_PLAYWRIGHT || 'playwright');
const sharp = require(process.env.AUDIT_SHARP || 'sharp');
const origin = new URL(process.env.AUDIT_ORIGIN || 'http://127.0.0.1:3100');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)) throw new Error('A loopback audit server is required.');
if (!process.env.AUDIT_OUTPUT) throw new Error('Set AUDIT_OUTPUT to a review evidence directory.');
const folder = resolve(process.env.AUDIT_OUTPUT);
const browser = await chromium.launch({ executablePath:process.env.AUDIT_CHROME, headless:true });
const frames = [[1920,1080],[1440,900],[1280,900],[1024,900],[768,1024],[390,844],[360,800]];
const routes = ['/ve-chung-toi/','/cung-cap/'];
const results = [];
const textSelector = '[data-hero-content] :is(h1,p,a[href])';

function luminosity(rgb) {
    const [r,g,b] = rgb.map(value => {
        const linear = value/255;
        return linear<=0.04045 ? linear/12.92 : ((linear+0.055)/1.055)**2.4;
    });
    return 0.2126*r+0.7152*g+0.0722*b;
}
function contrast(front,back) {
    const a=luminosity(front);
    const b=luminosity(back);
    return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
}
async function rgb(buffer) {
    return sharp(buffer).removeAlpha().raw().toBuffer({resolveWithObject:true});
}
const tasks = routes.flatMap(route=>frames.map(([width,height])=>({route,width,height})));
try {
    await mkdir(folder,{recursive:true});
    await Promise.all(Array.from({length:3},async()=>{
        const context = await browser.newContext({ reducedMotion:'reduce',locale:'vi-VN',serviceWorkers:'block' });
        await context.route('**/*',request=>{
            const item=request.request();
            const url=new URL(item.url());
            return url.origin===origin.origin && item.method()==='GET' && !url.pathname.startsWith('/api/') ? request.continue() : request.abort();
        });
        const page = await context.newPage();
        try {
            for (let job=tasks.shift();job;job=tasks.shift()) {
                const {route,width,height}=job;
                try {
                    await page.setViewportSize({width,height});
                    await page.goto(new URL(route,origin).href,{waitUntil:'load',timeout:45000});
                    await page.evaluate(async()=>{
                        await document.fonts.ready;
                        const image=document.querySelector('[data-hero-media] img');
                        if (image) await image.decode();
                    });
                    const texts = await page.evaluate(selector=>{
                        const canvas=document.createElement('canvas');
                        canvas.width=canvas.height=1;
                        const ctx=canvas.getContext('2d',{willReadFrequently:true});
                        function toRgb(color) {
                            ctx.clearRect(0,0,1,1);
                            ctx.fillStyle=color;
                            ctx.fillRect(0,0,1,1);
                            return [...ctx.getImageData(0,0,1,1).data].slice(0,3);
                        }
                        return [...document.querySelectorAll(selector)].map(el=>{
                            const css=getComputedStyle(el);
                            const {x,y,width,height}=el.getBoundingClientRect();
                            return {text:el.textContent.trim(),paint:toRgb(css.color),size:parseFloat(css.fontSize),weight:parseInt(css.fontWeight,10),box:[x,y,width,height]};
                        });
                    },textSelector);
                    const front=await rgb(await page.screenshot({type:'png',animations:'disabled',caret:'initial'}));
                    await page.addStyleTag({content:`${textSelector}, ${textSelector} * { color: transparent !important; text-shadow: none !important; }`});
                    const back=await rgb(await page.screenshot({type:'png',animations:'disabled',caret:'initial'}));
                    const measurements = texts.map(({box,paint,size,weight,text})=>{
                        const [x,y,w,h]=box;
                        const data=front.data,background=back.data;
                        let minimum=Infinity,samples=0;
                        for (let row=Math.max(0,Math.ceil(y));row<Math.min(front.info.height,Math.floor(y+h));row++) {
                            for (let col=Math.max(0,Math.ceil(x));col<Math.min(front.info.width,Math.floor(x+w));col++) {
                                const i=(row*front.info.width+col)*3;
                                if (paint.some((c,p)=>Math.abs(c-data[i+p])>5)) continue;
                                if (paint.every((c,p)=>Math.abs(c-background[i+p])<15)) continue;
                                minimum=Math.min(minimum,contrast(paint,[background[i],background[i+1],background[i+2]]));
                                samples++;
                            }
                        }
                        const threshold=size>=24 || (size>=18.667 && weight>=700) ? 3:4.5;
                        return {text,size,weight,samples,minimum:samples?Math.round(minimum*100)/100:null,threshold,pass:samples>0&&minimum>=threshold};
                    });
                    results.push({route,width,height,measurements});
                } catch (error) {
                    results.push({route,width,height,error:error.message});
                }
            }
        } finally {
            await context.close();
        }
    }));
    results.sort((a,b)=>a.route.localeCompare(b.route)||b.width-a.width);
    await writeFile(resolve(folder,'contrast.json'),JSON.stringify(results,null,2)+'\n');
    console.log(JSON.stringify(results.map(({route,width,error,measurements})=>({route,width,error,values:measurements?.map(({minimum,threshold,samples})=>[minimum,threshold,samples])})),null,2));
    if (results.some(item=>item.error||item.measurements.some(m=>!m.pass))) process.exitCode=1;
} finally {
    await browser.close();
}
