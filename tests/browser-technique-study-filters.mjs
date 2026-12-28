import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';import AxeBuilder from '@axe-core/playwright';import {TECHNIQUES} from '../techniques.mjs';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
const seed={schema:1,profile:{name:'Fixture filtros',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null,techniques:{'g-fechada':{status:1,focus:true}}};
try{
 for(const width of [320,390]){
  const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
  const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});await c.setOffline(true);
  const before=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));await p.locator('[data-tab="exercicios"]').click();
  const panel=p.locator('#tech-extra-filters'),rows=p.locator('#tech-list button[data-action="techView"]');
  assert.equal(await rows.count(),TECHNIQUES.length);await panel.locator(':scope>summary').click();assert.ok(await panel.evaluate(e=>e.open));
  await p.locator('#tech-level').selectOption('1');assert.equal(await rows.count(),TECHNIQUES.filter(t=>t.level===1).length);
  await p.locator('#tech-gi').selectOption('kimono');assert.equal(await rows.count(),TECHNIQUES.filter(t=>t.level===1&&t.gi==='kimono').length);
  await p.locator('#tech-cat').selectOption('guarda');await p.locator('#tech-status').selectOption('foco');await p.locator('#tech-search').fill('guarda fechada');assert.equal(await rows.count(),0);
  await p.locator('#tech-gi').selectOption('ambos');assert.equal(await rows.count(),1);assert.match(await p.locator('#tech-extra-summary').innerText(),/Fundamento.*Kimono e sem kimono/);
  const opener=rows.first();await opener.focus();await p.keyboard.press('Enter');await p.locator('[data-action="techBack"]').focus();await p.keyboard.press('Enter');
  assert.equal(await rows.count(),1);assert.equal(await opener.evaluate(e=>document.activeElement===e),true);assert.ok(await panel.evaluate(e=>e.open));
  for(const [id,val] of [['tech-level','1'],['tech-gi','ambos'],['tech-cat','guarda'],['tech-status','foco'],['tech-search','guarda fechada']])assert.equal(await p.locator('#'+id).inputValue(),val);
  await p.locator('[data-action="techClearFilters"]').focus();await p.keyboard.press('Enter');assert.equal(await rows.count(),TECHNIQUES.length);assert.equal(await p.evaluate(()=>document.activeElement.id),'tech-search');
  for(const [id,val] of [['tech-level','todos'],['tech-gi','todos'],['tech-cat','todas'],['tech-status','todos'],['tech-search','']])assert.equal(await p.locator('#'+id).inputValue(),val);
  await p.evaluate(()=>{const nodes=[...document.querySelectorAll('body,body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length).map(e=>[e,parseFloat(getComputedStyle(e).fontSize),parseFloat(getComputedStyle(e).lineHeight)]);for(const [e,f,l] of nodes){if(Number.isFinite(f))e.style.fontSize=f*2+'px';if(Number.isFinite(l))e.style.lineHeight=l*2+'px';}});
  assert.ok(await p.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)<=innerWidth+2));const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>v.id),[]);
  assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),before);
  console.log('FILTROS: '+TECHNIQUES.length+' fichas, nível/modalidade + categoria/status/busca, nenhuma correspondência, retorno/reset/foco, 200%/axe, dados intactos em '+width+'px.');
  await c.close();
 }
}finally{await browser.close();}
