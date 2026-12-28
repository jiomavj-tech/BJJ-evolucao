import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {TECHNIQUES} from '../techniques.mjs';
const focus=TECHNIQUES[0].id;
const browser=await chromium.launch({headless:true});
try {
 for(const width of [360,390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},acceptDownloads:true});
  const seed={schema:1,profile:{name:'Testador',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:Array.from({length:15},(_,i)=>({id:'synthetic'+i,type:'bjj',date:'2026-11-'+String(10+i).padStart(2,'0'),duration:45,rounds:2,rpe:5,title:'Aula '+i,note:i===0?'Técnica específica':''})),workout:null,techniques:{[focus]:{status:1,focus:true}}};
  await context.addInitScript(seed=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(seed));},seed);
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/');
  await page.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.locator('[data-tab="diario"]').click();
  await page.locator('#diary-history-results .history-item').first().waitFor();
  assert.equal(await page.locator('#diary-history-results .history-item').count(),12);
  await page.locator('[data-action="diaryMore"]').click();
  assert.equal(await page.locator('#diary-history-results .history-item').count(),15);
  await page.locator('#bjj-note').fill('Rascunho sintético');
  await page.locator('#diary-search').fill('tecnica especifica');
  assert.equal(await page.locator('#diary-history-results .history-item').count(),1);
  assert.equal(await page.locator('#bjj-note').inputValue(),'Rascunho sintético');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'overflow '+width);
  const before=await page.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
  await context.setOffline(true);
  await page.goto('http://127.0.0.1:8765/?confirmar=1');
  await page.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
  await page.locator('[data-tab="diario"]').click();
  assert.equal(await page.locator('#diary-history-results .history-item').count(),12);
  assert.equal(await page.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),before);
  await page.locator('[data-tab="exercicios"]').click();
  await page.locator('[data-action="techReviewed"][data-id="'+focus+'"]').click();
  const reviewed=await page.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));
  assert.ok(reviewed.techniques[focus].reviewed);assert.equal(reviewed.techniques[focus].status,1);assert.equal(reviewed.history.length,15);
  assert.equal(await page.locator('[data-action="techReviewed"][data-id="'+focus+'"]').count(),0);
  await page.locator('#tech-search').fill('side-control');
  assert.ok(await page.locator('#tech-list [data-action="techView"][data-id="c-lateral"]').count());
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Mobile/desktop, diário, dados e cold-start offline: '+width+' px OK');
 }
} finally {await browser.close();}
