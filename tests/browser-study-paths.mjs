import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';import AxeBuilder from '@axe-core/playwright';
import {STUDY_PATHS,studyPathTechniques} from '../study-paths.mjs';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 for(const width of [320,390]){
  const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
  const p=await c.newPage(),external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});
  const seed={schema:1,profile:{name:'Fixture roteiros',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null};
  await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
  await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
  await c.setOffline(true);await p.reload();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
  const before=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
  await p.locator('[data-tab="exercicios"]').click();const root=p.locator('#tech-paths');await root.locator(':scope>summary').click();assert.ok(await root.evaluate(e=>e.open));
  assert.equal(await root.locator('details.study-path').count(),7);assert.match(await root.innerText(),/Não são treino prescrito/);
  for(const path of STUDY_PATHS){
   const card=root.locator('[data-study-path-id="'+path.id+'"]');await card.locator(':scope>summary').click();
   assert.equal(await card.locator('ol li').count(),5);assert.equal(await card.locator('ul li').count(),2);
   for(const tech of studyPathTechniques(path))assert.equal(await card.locator('button[data-id="'+tech.id+'"]').count(),1);
  }
  const first=root.locator('[data-study-path-id="posicoes"] button[data-id="g-fechada"]');
  await first.focus();await p.keyboard.press('Enter');await p.locator('[data-action="techBack"]').waitFor();
  assert.match(await p.locator('main').innerText(),/Guarda fechada/);
  await p.locator('[data-action="techBack"]').focus();await p.keyboard.press('Enter');
  await first.waitFor();assert.equal(await first.evaluate(e=>document.activeElement===e),true);assert.ok(await root.evaluate(e=>e.open));
  assert.equal(await root.locator('details.study-path[open]').count(),7);
  for(const zoom of [1,2]){
   await p.evaluate(zoom=>{for(const [e,f,l] of window.pathScale||[]){e.style.fontSize=f;e.style.lineHeight=l;}window.pathScale=[];if(zoom===1)return;const nodes=[...document.querySelectorAll('body,body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length).map(e=>{const s=getComputedStyle(e);return [e,e.style.fontSize,e.style.lineHeight,parseFloat(s.fontSize),parseFloat(s.lineHeight)];});window.pathScale=nodes;for(const [e,,,f,l] of nodes){if(Number.isFinite(f))e.style.fontSize=f*zoom+'px';if(Number.isFinite(l))e.style.lineHeight=l*zoom+'px';}},zoom);
   const check=await p.evaluate(()=>({overflow:Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-innerWidth,small:[...document.querySelectorAll('#tech-paths summary,#tech-paths button')].filter(e=>e.getBoundingClientRect().height<44).length}));
   assert.ok(check.overflow<=2,'reflow '+JSON.stringify({width,zoom,check}));assert.equal(check.small,0);
   const axe=await new AxeBuilder({page:p}).include('#tech-paths').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(x=>x.id),[]);
  }
  assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),before);assert.deepEqual(external,[]);
  console.log('Roteiros: 7/35/14, retorno e foco, offline, sem gravação, 200% e axe em '+width+'px: OK');
  await c.close();
 }
}finally{await browser.close();}
