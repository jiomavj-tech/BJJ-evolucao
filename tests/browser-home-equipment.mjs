import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {BY_ID,legacyWorkoutPlan} from '../core.mjs';
import {equipmentCompatible,requiredEquipment} from '../home-training.mjs';

const engine=process.env.BROWSER==='webkit'?'webkit':'chromium',browser=await(engine==='webkit'?webkit:chromium).launch({headless:true});
const url='http://127.0.0.1:8765/',key='calistenia_bjj_v1';
const seed={schema:1,profile:{name:'Pessoa FICTÍCIA QA',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'barra',days:2,readiness:3,caution:false},history:[{id:'original',type:'bjj',date:'2026-12-10',duration:45,title:'Aula FICTÍCIA'}],workout:null};
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const ids=async(p,scope)=>await p.locator(scope+' button[data-action="exercise"]').evaluateAll(es=>es.map(e=>e.dataset.id));
async function layout(p,label,width){
 const grid=await p.evaluate(()=>({width:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
 assert.ok(Math.max(grid.doc,grid.body)<=grid.width+2,label+' overflow '+JSON.stringify(grid));
 await fs.mkdir('home-equipment-qa',{recursive:true});await p.screenshot({path:'home-equipment-qa/'+engine+'-'+label+'-'+width+'.png'});
}
async function compactToast(p,phrase){
 await p.waitForFunction(t=>document.querySelector('#toast')?.textContent===t&&getComputedStyle(document.querySelector('#toast')).display!=='none',phrase);
 const b=await p.locator('#toast').evaluate(e=>({h:e.getBoundingClientRect().height,w:e.getBoundingClientRect().width,v:innerWidth,pe:getComputedStyle(e).pointerEvents}));
 assert.ok(b.h<100&&b.w<=b.v&&b.pe==='none','toast compacto sem interceptar toques '+JSON.stringify(b));
 await p.locator('#toast').waitFor({state:'hidden',timeout:7000});
}
async function accessibility(p){
 const a=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 assert.deepEqual(a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
}
async function run(width){
 const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const page=await ctx.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(String(e)));await ctx.route('**/*',route=>{if(route.request().url().startsWith(url))return route.continue();external.push(route.request().url());return route.abort()});
 try{
  await page.goto(url);await page.locator('[data-tab="plano"]').click();
  await page.locator('.session-card').first().waitFor();
  // Old bundled gear was not specific consent and must never infer actual equipment.
  let suggested=await ids(page,'.session-card');assert.ok(suggested.length&&suggested.every(id=>requiredEquipment(BY_ID[id]).length===0));assert.equal((await saved(page)).profile.gearInventory,undefined);
  await page.locator('#settings-shortcut').click();await page.locator('#home-equipment').waitFor();
  assert.match(await page.locator('#home-equipment').innerText(),/perfil antigo agrupava/);
  assert.equal(await page.locator('#home-equipment input:checked').count(),0);
  await page.locator('input[name="gearInventory"][value="halter"]').check();await page.locator('input[name="gearInventory"][value="mini"]').check();
  assert.equal(await page.locator('#home-equipment input:checked').count(),2);assert.match(await page.locator('.gear-group summary').first().innerText(),/1 marcado/);
  await page.locator('#home-equipment legend').scrollIntoViewIfNeeded();await layout(page,'perfil',width);await accessibility(page);
  await page.locator('#profile-form button[type="submit"]').click();await page.locator('.session-card').first().waitFor();await compactToast(page,'Perfil salvo.');
  const state=await saved(page);assert.deepEqual(state.profile.gearInventory,['halter','mini']);assert.deepEqual(state.history,seed.history);assert.equal(state.workout,null);
  suggested=await ids(page,'.session-card');assert.ok(suggested.some(id=>requiredEquipment(BY_ID[id]).includes('halter')));assert.ok(suggested.some(id=>requiredEquipment(BY_ID[id]).includes('mini')));assert.ok(suggested.every(id=>equipmentCompatible(BY_ID[id],state.profile)));
  assert.ok(!suggested.some(id=>requiredEquipment(BY_ID[id]).includes('faixa')||requiredEquipment(BY_ID[id]).includes('ancora')));
  await page.locator('.session-card').first().scrollIntoViewIfNeeded();await layout(page,'plano',width);await accessibility(page);
  // Replace a pattern in the plan, no history or workout created.
  const raw=await saved(page);const swap=page.locator('.session-card').first().locator('[data-action="planSwap"]').first();
  const slot=Number(await swap.getAttribute('data-slot'));
  const original=(await ids(page,'.session-card')).slice()[slot];await swap.click();await compactToast(page,'Variação ajustada.');
  assert.deepEqual((await saved(page)).history,raw.history);assert.equal((await saved(page)).workout,null);
  const altered=(await ids(page,'.session-card'))[slot];assert.notEqual(altered,original);assert.equal(BY_ID[altered].pattern,BY_ID[original].pattern);assert.ok(equipmentCompatible(BY_ID[altered],state.profile));
  // Quick-plan recommendations/add/replace respect the same explicit inventory.
  await page.locator('#quick-form button[type="submit"]').click();await page.locator('[data-action="quickStart"]').waitFor();
  let list=await page.locator('.quick-item button[data-action="exercise"]').evaluateAll(es=>es.map(e=>e.dataset.id));
  assert.ok(list.length&&list.every(id=>equipmentCompatible(BY_ID[id],state.profile)));
  const add=await page.locator('#quick-add option').evaluateAll(es=>es.map(e=>e.value).filter(Boolean));assert.ok(add.every(id=>equipmentCompatible(BY_ID[id],state.profile)));
  // Catalog search in Portuguese, equipment filter, descriptive details and contextual sources.
  await page.locator('[data-tab="exercicios"]').click();await page.locator('[data-action="libMode"][data-mode="exercicios"]').click();
  await page.locator('#gear-filter').selectOption('meus');await page.locator('#search-ex').fill('biceps');
  list=await ids(page,'#catalog-list');assert.ok(list.length>0&&list.every(id=>equipmentCompatible(BY_ID[id],state.profile)));
  await page.locator('#gear-filter').selectOption('halter');await page.locator('#search-ex').fill('');
  assert.ok((await ids(page,'#catalog-list')).every(id=>requiredEquipment(BY_ID[id]).includes('halter')));
  await page.locator('#gear-filter').selectOption('meus');await page.locator('#search-ex').fill('rosca de bíceps');await page.locator('#catalog-list [data-id="rosca-halter-uni"]').click();
  assert.match(await page.locator('.exercise-context').innerText(),/O que trabalha/);assert.match(await page.locator('.exercise-context').innerText(),/Mais simples/);assert.match(await page.locator('.exercise-context').innerText(),/bíceps braquial/);
  await page.locator('.exercise-context h3').first().scrollIntoViewIfNeeded();await layout(page,'ficha',width);await accessibility(page);
  // New exercise cards explicitly distinguish neutral study from demonstration.
  assert.match(await page.locator('#content').innerText(),/não é uma demonstração/i);
  await page.locator('[data-action="backExercise"]').click();await page.locator('#gear-filter').selectOption('faixa');await page.locator('#search-ex').fill('remada');
  assert.ok(await page.locator('#catalog-list [data-id="remada-faixa-solo"]').count());
  // Start the plan and keep its snapshot while removing selected weights.
  await page.locator('[data-tab="plano"]').click();await page.locator('[data-action="startWorkout"][data-index="0"]').click();await page.locator('#interval-card').waitFor();
  const active=await saved(page);const snap=active.workout.day.ids.slice();assert.ok(snap.some(id=>requiredEquipment(BY_ID[id]).length));assert.ok(snap.every(id=>equipmentCompatible(BY_ID[id],active.profile)));
  await page.locator('#settings-shortcut').click();await page.locator('input[name="gearInventory"][value="halter"]').uncheck();await page.locator('input[name="gearInventory"][value="mini"]').uncheck();
  await page.locator('#profile-form button[type="submit"]').click();await page.locator('#interval-card').waitFor();const changed=await saved(page);
  assert.deepEqual(changed.profile.gearInventory,[]);assert.deepEqual(changed.workout.day.ids,snap);assert.deepEqual(changed.history,seed.history);
  assert.match(await page.locator('#content').innerText(),/lista da sessão não foi alterada/i);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-tab="plano"]').click();await page.locator('#interval-card').waitFor();
  const reloaded=await saved(page);assert.deepEqual(reloaded.workout.day.ids,snap);assert.deepEqual(reloaded.history,seed.history);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(`${engine} ${width}: legacy safe fallback, exact equipment, plan/quick/swaps, filter/muscles/source, active snapshot/persistence, privacy/axe.`);
 }finally{await ctx.close()}
}
async function oldActiveReadiness(){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const legacy={...seed,profile:{...seed.profile,level:'intermediario'},workout:{index:0,completed:{0:1},startedAt:Date.now()-60000,resumeAt:0,elapsedMs:60000,paused:true,restUntil:0,rest:30}};
 const expected=legacyWorkoutPlan(legacy.profile).days[0].items.map(e=>e.id);
 await ctx.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},legacy);
 const page=await ctx.newPage();try{
  await page.goto(url);await page.locator('#readiness').waitFor();
  await page.locator('#readiness').evaluate(e=>{e.value='2';e.dispatchEvent(new Event('change',{bubbles:true}));});
  const data=await saved(page);assert.equal(data.profile.readiness,2);assert.deepEqual(data.workout.day.ids,expected);assert.deepEqual(data.workout.completed,{0:1});assert.deepEqual(data.history,legacy.history);
  await page.locator('[data-tab="plano"]').click();await page.locator('#interval-card').waitFor();
  assert.match(await page.locator('#work-series-count').innerText(),/^1\//);
  console.log(engine+' legacy active: altering readiness retains original eligible-at-start exercise IDs and completed sets.');
 }finally{await ctx.close()}
}
try{for(const w of [320,390])await run(w);await oldActiveReadiness()}finally{await browser.close()}
