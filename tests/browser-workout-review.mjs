import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
const engine=process.env.BROWSER==='webkit'?'webkit':'chromium',b=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
const url='http://127.0.0.1:8765/',key='calistenia_bjj_v1';
const profile={name:'FICTÍCIO QA',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false};
const history=[{id:'anterior',type:'fisico',date:'2026-12-01',duration:20,title:'Anterior sem esforço',items:[{id:'prancha',name:'Prancha',done:2,planned:3,dose:'15s'}]}];
const seed=(ids=['flexao','prancha'],extra={})=>({schema:1,profile,history,workout:{index:-1,day:{title:'Sessão FICTÍCIA',ids},startedAt:1,resumeAt:1,elapsedMs:0,paused:true,restUntil:0,completed:{},rest:30},...extra});
const state=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
async function init(c,s){await c.addInitScript(({s,key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s));const d=Date.now.bind(Date),m=performance.now.bind(performance);window.wallOffset=0;window.monoOffset=0;Date.now=()=>d()+wallOffset;Object.defineProperty(performance,'now',{configurable:true,value:()=>m()+monoOffset});},{s,key});}
const stage=(p,label)=>p.waitForFunction(label=>document.querySelector('#interval-stage')?.textContent===label,label);
const advance=async(p,seconds)=>{while(seconds>0){const n=Math.min(seconds,6);seconds-=n;await p.evaluate(n=>{wallOffset+=n*1000;monoOffset+=n*1000},n);await p.waitForTimeout(450)}};
async function checkLayout(p,width,label){
 const rect=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth,v:innerWidth}));assert.ok(Math.max(rect.scroll,rect.body)<=rect.v+2,label+' overflow');
 const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
 await fs.mkdir('workout-review-qa',{recursive:true});await p.screenshot({path:'workout-review-qa/'+engine+'-'+label+'-'+width+'.png'});
}
async function real(width){
 const c=await b.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true});await init(c,seed());
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('dialog',d=>d.accept());
 try{
  await p.goto(url);await p.locator('[data-tab="plano"]').click();await p.locator('#work-duration').waitFor();
  assert.equal(await p.locator('#work-rpe').inputValue(),'');
  await p.locator('#work-duration').fill('18');await p.locator('#work-rpe').selectOption('7');await p.locator('#work-notes').fill('Nota FICTÍCIA conservada <teste>');
  await p.locator('[data-action="restSet"][data-sec="45"]').click();await p.locator('#work-duration').waitFor();assert.equal(await p.locator('#work-duration').inputValue(),'18');assert.equal(await p.locator('#work-rpe').inputValue(),'7');
  await p.locator('.session-step [data-action="exercise"]').first().click();await p.locator('[data-action="backExercise"]').click();assert.equal(await p.locator('#work-notes').inputValue(),'Nota FICTÍCIA conservada <teste>');
  await p.locator('#work-rpe').selectOption('');
  await p.locator('#interval-work').selectOption('custom');await p.locator('#interval-custom').fill('5');await p.locator('#interval-rest').fill('0');await p.locator('#interval-sets').selectOption('2');await p.locator('#interval-target').selectOption('ex:1');
  assert.match(await p.locator('#interval-preview').innerText(),/2 intervalos · 00:10/);await p.locator('#interval-card').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await checkLayout(p,width,'pronto');
  await p.locator('#interval-start').click();await stage(p,'TRABALHO');assert.match(await p.locator('#interval-exercise').innerText(),/Prancha/);await advance(p,5);await advance(p,5);await stage(p,'CONCLUÍDO');
  assert.deepEqual((await state(p)).workout.completed,{});assert.deepEqual((await state(p)).history,history);
  await p.locator('#interval-review > summary').click();assert.equal(await p.locator('[data-interval-review="1"]').inputValue(),'0');assert.equal(await p.locator('[data-interval-review="0"]').count(),0);
  await p.locator('#interval-apply-partial').click();assert.deepEqual((await state(p)).workout.completed,{});
  await p.locator('[data-interval-review="1"]').selectOption('1');await p.locator('#toast').waitFor({state:'hidden',timeout:7000});await p.locator('#interval-apply-partial').scrollIntoViewIfNeeded();await checkLayout(p,width,'parcial');
  await p.locator('#interval-apply-partial').click();assert.deepEqual((await state(p)).workout.completed,{1:1});assert.deepEqual((await state(p)).history,history);
  assert.equal(await p.locator('#interval-review').isVisible(),false);assert.equal(await p.locator('#interval-apply').isVisible(),false);
  assert.equal(await p.locator('#work-duration').inputValue(),'18');assert.equal(await p.locator('#work-rpe').inputValue(),'');
  await p.locator('#work-finish').click();await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).history.length===2,key);
  let d=await state(p),record=d.history[1];assert.deepEqual(d.history[0],history[0]);assert.equal(record.duration,18);assert.equal(record.note,'Nota FICTÍCIA conservada <teste>');assert.ok(!Object.hasOwn(record,'rpe'));assert.deepEqual(record.items.map(x=>x.done),[0,1]);assert.equal(d.workout,null);
  await p.locator('[data-action="editSession"][data-id="'+record.id+'"]').first().click();assert.equal(await p.locator('#pe-rpe').inputValue(),'');await p.locator('#phys-edit-form button[type="submit"]').click();
  d=await state(p);assert.ok(!Object.hasOwn(d.history.find(x=>x.id===record.id),'rpe'));assert.deepEqual(d.history[0],history[0]);
  await p.locator('#report-month').fill('2026-12');assert.match(await p.locator('#report-preview').innerText(),/Físico: sem medida \(0\/1\)/);
  await p.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:30000});await c.setOffline(true);await p.reload();await p.locator('[data-tab="evolucao"]').click();await p.locator('#report-month').waitFor();assert.deepEqual((await state(p)).history,d.history);assert.deepEqual(errors,[]);
 }finally{await c.close()}
}
async function blocked(){
 const s=seed(['barra','flexao'],{injuries:[{id:'inj',area:'ombro',side:'direito',start:'2026-12-01',pain:4}]});
 const c=await b.newContext({viewport:{width:320,height:844}});await init(c,s);const p=await c.newPage();
 try{await p.goto(url);await p.locator('[data-tab="plano"]').click();await p.locator('#interval-exclusion').waitFor();assert.match(await p.locator('#interval-exclusion').innerText(),/equipamento não confirmado/);assert.match(await p.locator('#interval-exclusion').innerText(),/lesão ativa/);assert.ok(await p.locator('#interval-start').isDisabled());assert.equal(await p.locator('#interval-target option').count(),1);assert.deepEqual((await state(p)).history,history);assert.deepEqual((await state(p)).workout.day,s.workout.day);}finally{await c.close()}
}
async function demo(){
 const c=await b.newContext({viewport:{width:390,height:844}});await init(c,seed());const p=await c.newPage();p.on('dialog',d=>d.accept());
 try{await p.goto(url);const before=await state(p);await p.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:30000});await c.setOffline(true);await p.locator('a[href="./demonstracao.html"]').first().click();await p.locator('#interval-target').waitFor();await p.locator('#interval-target').selectOption('ex:0');await p.locator('#interval-work').selectOption('custom');await p.locator('#interval-custom').fill('5');await p.locator('#interval-rest').fill('0');await p.locator('#interval-sets').selectOption('2');await p.locator('#interval-start').click();await advance(p,5);await advance(p,5);await stage(p,'CONCLUÍDO');await p.locator('#interval-review > summary').click();await p.locator('[data-interval-review="0"]').selectOption('1');await p.locator('#interval-apply-partial').click();assert.match(await p.locator('#demo-series-count').innerText(),/^1\/6/);await p.locator('#demo-save').click();assert.ok(await p.locator('#demo-saved').isVisible());assert.deepEqual(await state(p),before);}finally{await c.close()}
}
try{for(const w of [320,390])await real(w);await blocked();await demo();console.log(engine+': seleção e revisão parcial, RPE opcional, conclusão preservada na aba, perfil/lesão excluídos, impressão de esforço com cobertura, demo offline e dados fictícios preservados.');}finally{await b.close()}
