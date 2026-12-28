import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 const day=new Date(),ym=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0')].join('-'),selected=ym(day),previous=ym(new Date(day.getFullYear(),day.getMonth()-1,1)),future=ym(new Date(day.getFullYear(),day.getMonth()+1,1));
 const seed={schema:1,profile:{name:'PRIVATE_PROFILE',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'a',type:'bjj',date:selected+'-01',duration:75,rounds:0,rpe:7,title:'PRIVATE_TITLE',note:'PRIVATE_NOTE',partners:[{name:'PRIVATE_PARTNER',belt:'azul',out:'emp'}]},{id:'b',type:'fisico',date:selected+'-01',duration:0},{id:'c',type:'bjj',date:previous+'-01',duration:60,rounds:2,rpe:5},{id:'d',type:'bjj',date:future+'-01',duration:60,rounds:4,rpe:8}],workout:null};
 await context.addInitScript(seed=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(seed));},seed);
 const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const raw=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
 await p.locator('[data-tab="evolucao"]').click();await p.locator('#monthly-comparison > summary').click();
 const card=p.locator('#monthly-comparison');assert.match(await card.innerText(),/Mês em curso/);assert.match(await card.innerText(),/Dias sem registro não significam dias de descanso/);
 assert.match(await card.locator('tr').filter({hasText:'Rolas registradas'}).innerText(),/0 \(1\/1\)/);
 assert.match(await card.locator('tr').filter({hasText:'RPE médio'}).innerText(),/7,0 \(1\/2\)/);
 assert.match(await card.locator('tr').filter({hasText:'Duração total'}).innerText(),/75 \(1\/2\)/);
 assert.equal(await card.locator('.monthly-compare-wrap').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
 const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();console.log('AXE comparativo mensal',JSON.stringify(axe.violations.map(v=>({id:v.id,impact:v.impact}))));assert.equal(axe.violations.length,0);
 const d=p.waitForEvent('download');await p.locator('[data-action="downloadMonthComparison"]').click();const file=await d;const html=await readFile(await file.path(),'utf8');assert.match(html,/Comparação mensal/);assert.match(html,/7,0 \(1\/2\)/);assert.ok(!html.includes('PRIVATE_'));assert.match(html,/não significam dias de descanso/);
 await p.locator('#report-month').fill(previous);assert.equal(await card.evaluate(el=>el.open),true);assert.match(await card.innerText(),/Meses fechados/);assert.match(await card.innerText(),/período sem registro/);
 await p.locator('#report-month').fill(future);assert.equal(await card.locator('table').count(),0);assert.match(await card.innerText(),/Mês futuro ainda não observado/);assert.equal(await p.locator('[data-action="downloadMonthComparison"]').isDisabled(),true);
 await context.setOffline(true);await p.reload();await p.locator('[data-tab="evolucao"]').click();await p.locator('#monthly-comparison > summary').click();assert.match(await card.locator('tr').filter({hasText:'RPE médio'}).innerText(),/7,0 \(1\/2\)/);
 assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),raw);assert.deepEqual(errors,[]);
 console.log('Comparação mensal móvel/offline: períodos, amostras, ausência, descanso não inferido e arquivo privado: OK');
 await context.close();
}finally{await browser.close();}
