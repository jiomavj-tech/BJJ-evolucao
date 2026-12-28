import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {chromium,webkit} from 'playwright';
const base=process.env.TOUCH_BASE;
assert.ok(base,'TOUCH_BASE aponta para a versão publicada anterior');
const oldCSS=execFileSync('git',['show',base+':styles.css'],{encoding:'utf8'});
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true}),report=[];
const seed={schema:1,profile:{name:'Fixture de toque',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null,techniques:{'g-fechada':{status:1,focus:true}}};
const scope='#tech-list button.linklike[data-action="techView"],#catalog-list button.linklike[data-action="exercise"],#tech-glossary .rank button[data-action="techView"],#tech-glossary details.more>summary,.tech-study-review button[data-action="techReviewed"],.tech-study-review button[data-action="techView"]';
async function measure(p){
 return p.evaluate(scope=>{
 const list=[...document.querySelectorAll(scope)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
 const sizes=list.map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent.trim().slice(0,45),w:r.width,h:r.height,clip:e.scrollWidth>e.clientWidth+3&&['clip','hidden'].includes(getComputedStyle(e).overflowX)};});
 return {n:sizes.length,under24:sizes.filter(x=>x.w<24||x.h<24).length,under44:sizes.filter(x=>x.w<44||x.h<44).length,minW:Math.min(...sizes.map(x=>x.w)),minH:Math.min(...sizes.map(x=>x.h)),clipped:sizes.filter(x=>x.clip).length,overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth};
 },scope);
}
async function scale(p,zoom){
 await p.evaluate(zoom=>{
 for(const [e,f,l] of window.touchScale||[]){e.style.fontSize=f;e.style.lineHeight=l;}
 window.touchScale=[];
 if(zoom===1)return;
 const items=[...document.querySelectorAll('body, body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length).map(e=>{const c=getComputedStyle(e);return [e,e.style.fontSize,e.style.lineHeight,parseFloat(c.fontSize),parseFloat(c.lineHeight)];});
 window.touchScale=items;
 for(const [e,,,f,l] of items){if(Number.isFinite(f))e.style.fontSize=f*zoom+'px';if(Number.isFinite(l))e.style.lineHeight=l*zoom+'px';}
 },zoom);
}
try{
 for(const width of [320,390]){
  const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
  await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
  const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');await p.locator('[data-tab="exercicios"]').click();
  const original=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
  for(const mode of ['tecnicas','exercicios']){
   await p.locator('[data-action="libMode"][data-mode="'+mode+'"]').click();
   if(mode==='tecnicas'){
    await p.locator('#tech-glossary>summary').click();
    await p.locator('#tech-glossary details.more>summary').first().click();
    await p.locator('#tech-study>summary').click();
    assert.ok(await p.locator('.tech-study-review button[data-action="techReviewed"]').count()>0,'fila de revisão da fixture');
   }
   for(const zoom of [1,2]){
    const baselineStyle=await p.addStyleTag({content:oldCSS});
    await p.evaluate(()=>{document.querySelector('link[rel="stylesheet"][href*="styles.css"]').disabled=true;});
    await scale(p,zoom);const before=await measure(p);
    await scale(p,1);await baselineStyle.evaluate(e=>e.remove());await p.evaluate(()=>{document.querySelector('link[rel="stylesheet"][href*="styles.css"]').disabled=false;});
    // Chromium may reload a disabled stylesheet asynchronously. Wait for the
    // real production CSS, not for a fixed delay or an injected approximation.
    await p.waitForFunction(()=>{const e=document.querySelector('#tech-list button[data-action="techView"],#catalog-list button[data-action="exercise"]');return e&&getComputedStyle(e).minHeight==='44px';});
    await scale(p,zoom);const after=await measure(p);
    report.push({width,mode,zoom,before,after});assert.ok(before.n>0&&before.n===after.n);
    assert.equal(after.under24,0,JSON.stringify({width,mode,zoom,after}));assert.equal(after.under44,0,JSON.stringify({width,mode,zoom,after}));assert.equal(after.clipped,0,JSON.stringify({width,mode,zoom,after}));assert.ok(after.overflow<=2,'reflow '+JSON.stringify({width,mode,zoom,after}));
    await scale(p,1);
   }
  }
  // Navegação real pelo teclado, sem alterações nos registros.
  await p.locator('[data-action="libMode"][data-mode="tecnicas"]').click();
  const b=p.locator('#tech-list button[data-action="techView"]').first();
  await b.focus();await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');
  const focus=await b.evaluate(e=>({same:document.activeElement===e,outline:getComputedStyle(e).outlineStyle}));
  assert.ok(focus.same&&focus.outline!=='none');await p.keyboard.press('Enter');
  await p.locator('[data-action="techBack"]').waitFor();
  await p.locator('[data-action="techBack"]').focus();await p.keyboard.press('Enter');
  await p.locator('#tech-list button[data-action="techView"]').first().waitFor();
  assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),original);
  await c.close();
 }
 console.log('TOUCH-AUDIT: '+JSON.stringify(report));
}finally{await browser.close();}
