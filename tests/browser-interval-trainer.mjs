import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const url='http://127.0.0.1:8765/',key='calistenia_bjj_v1',browser=await chromium.launch({headless:true});
const seed={schema:1,profile:{name:'Pessoa FICTÍCIA QA',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'original',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5}],workout:{index:-1,day:{title:'Sessão FICTÍCIA',ids:['flexao','prancha']},startedAt:1,resumeAt:1,elapsedMs:0,paused:true,restUntil:0,completed:{},rest:30}};
async function init(ctx,fixture=null){
 await ctx.addInitScript(({key,fixture})=>{
  if(fixture&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(fixture));
  const d=Date.now.bind(Date),m=performance.now.bind(performance);window.wallOffset=0;window.monoOffset=0;Date.now=()=>d()+wallOffset;Object.defineProperty(performance,'now',{configurable:true,value:()=>m()+monoOffset});
  // Count simple cue attempts and wake-lock release deterministically; no audible claims.
  window.qaBeeps=0;window.qaTones=[];window.qaWakeHeld=0;
  class MockAudio{state='suspended';currentTime=0;destination={};resume(){this.state='running';return Promise.resolve()}createOscillator(){return {frequency:{value:0},connect(){},start(at){window.qaBeeps++;window.qaTones.push({hz:this.frequency.value,at})},stop(){}}}createGain(){return {gain:{value:0},connect(){}}}}
  Object.defineProperty(window,'AudioContext',{configurable:true,value:MockAudio});
  Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{window.qaWakeHeld++;let released=false;return {addEventListener(){},release:async()=>{if(!released){released=true;window.qaWakeHeld--}}}}}});
  Object.defineProperty(navigator,'vibrate',{configurable:true,value:()=>true});
 },{key,fixture});
}
const stage=async(p,label)=>p.waitForFunction(label=>document.querySelector('#interval-stage')?.textContent===label,label,{timeout:10000});
const progress=async(p,n,total)=>assert.match(await p.locator('#interval-progress').innerText(),new RegExp('^'+n+' de '+total+' intervalos'));
const raw=p=>p.evaluate(k=>localStorage.getItem(k),key),data=async p=>JSON.parse(await raw(p));
async function advance(p,seconds){
 while(seconds>0){const n=Math.min(seconds,10);seconds-=n;await p.evaluate(n=>{wallOffset+=n*1000;monoOffset+=n*1000},n);await p.waitForTimeout(420);}
}
async function layout(p,width,label){
 const g=await p.evaluate(()=>{const box=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return {h:r.height,w:r.width,t:r.top,b:r.bottom,l:r.left,r:r.right}};const btns=[...document.querySelectorAll('#interval-card button')].filter(e=>e.getClientRects().length).map(e=>({text:e.textContent,rect:e.getBoundingClientRect().toJSON()}));return {vw:innerWidth,scroll:document.documentElement.scrollWidth,header:box('.topbar'),nav:box('.bottom-nav'),card:box('#interval-card'),btns}});
 assert.ok(g.scroll<=g.vw+2,label+' horizontal overflow '+JSON.stringify(g));
 for(const b of g.btns){assert.ok(b.rect.height>=43&&b.rect.width>=43,label+' touch target '+b.text);assert.ok(b.rect.left>=-1&&b.rect.right<=g.vw+1,label+' horizontal controls '+b.text);}
 if(label.includes('running')){for(const b of g.btns)assert.ok(b.rect.top>=g.header.b-2&&b.rect.bottom<=g.nav.t+1,label+' controls covered by fixed bars '+JSON.stringify(g));}
 await fs.mkdir('interval-qa',{recursive:true});await p.screenshot({path:'interval-qa/'+label+'-'+width+'.png'});
}
async function free(width){
 const ctx=await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true});await init(ctx);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 try{
  await p.goto(url);await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="timerMode"][data-mode="interval"]').click();
  const before=await p.evaluate(()=>JSON.stringify({...localStorage}));
  assert.equal(await p.locator('#interval-work').inputValue(),'30');assert.equal(await p.locator('#interval-rest').inputValue(),'30');assert.equal(await p.locator('#interval-sets').inputValue(),'3');
  await layout(p,width,'free-ready');await p.locator('#interval-start').click();await stage(p,'TRABALHO');await layout(p,width,'free-running');
  const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(x=>x.id),[]);
  await advance(p,30);await stage(p,'DESCANSO');await progress(p,1,3);
  await p.locator('#interval-pause').click();await stage(p,'PAUSADO');const face=await p.locator('#interval-face').innerText();await advance(p,20);assert.equal(await p.locator('#interval-face').innerText(),face);assert.equal(await p.evaluate(()=>qaWakeHeld),0);
  await p.locator('#interval-resume').click();await stage(p,'DESCANSO');await advance(p,30);await stage(p,'TRABALHO');
  await advance(p,30);await stage(p,'DESCANSO');await progress(p,2,3);
  await advance(p,30);await stage(p,'TRABALHO');await advance(p,30);await stage(p,'CONCLUÍDO');await progress(p,3,3);
  assert.equal(await p.locator('#interval-face').innerText(),'00:00');assert.equal(await p.evaluate(()=>qaBeeps),7,'Five transition cues: single work/rest tones and triple end, no extra final rest');assert.deepEqual(await p.evaluate(()=>qaTones.map(x=>x.hz)),[440,900,440,900,900,660,900]);assert.deepEqual(await p.evaluate(()=>qaTones.slice(-3).map(x=>x.at)),[0,.19,.38]);assert.equal(await p.evaluate(()=>qaWakeHeld),0);
  assert.equal(await p.evaluate(()=>JSON.stringify({...localStorage})),before);
  await layout(p,width,'free-done');
  await p.locator('#interval-configure').click();await p.locator('#interval-work').selectOption('custom');await p.locator('#interval-custom').fill('7');await p.locator('#interval-rest').fill('0');await p.locator('#interval-sets').selectOption('2');
  await p.locator('#interval-start').click();await stage(p,'TRABALHO');await advance(p,7);await progress(p,1,2);await stage(p,'TRABALHO');await advance(p,7);await stage(p,'CONCLUÍDO');assert.equal(await p.evaluate(()=>qaBeeps),11);
  await p.locator('#interval-configure').click();await p.locator('#interval-work').selectOption('30');await p.locator('#interval-rest').fill('30');await p.locator('#interval-start').click();
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});await stage(p,'PAUSADO');assert.match(await p.locator('#interval-warning').innerText(),/oculta/);await advance(p,90);assert.equal(await p.evaluate(()=>qaBeeps),11);
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});
  await p.locator('#interval-stop').click();await stage(p,'ENCERRADO');
  // Existing manual rest still works, no automatic or historical record.
  await p.locator('[data-action="timerMode"][data-mode="cal"]').click();await p.locator('#cal-set').click();assert.match(await p.locator('#cal-caption').innerText(),/Séries feitas: 1/);await p.locator('[data-action="calSkip"]').click();assert.equal(await p.evaluate(()=>JSON.stringify({...localStorage})),before);
  await p.waitForFunction(()=>!!navigator.serviceWorker?.controller,undefined,{timeout:30000});await ctx.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="timerMode"][data-mode="interval"]').click();await p.locator('#interval-start').click();await stage(p,'TRABALHO');await p.locator('#interval-stop').click();assert.deepEqual(errors,[]);
  console.log('Free '+width+'px: 3×30/30 with 5 distinct transition cues, pause, 7s custom/zero rest, hidden interrupt, manual rest and offline; no storage writes.');
 }finally{await ctx.close()}
}
async function physical(width,reload=false){
 const ctx=await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true});await init(ctx,seed);
 const p=await ctx.newPage(),errors=[],dialogs=[];p.on('pageerror',e=>errors.push(String(e)));p.on('dialog',d=>{dialogs.push(d.message());return d.accept()});
 try{
  await p.goto(url);await p.locator('[data-tab="plano"]').click();await p.locator('#interval-card').waitFor();assert.equal(await p.locator('#interval-sets').inputValue(),'plan');
  await p.locator('#interval-work').selectOption('15');await p.locator('#interval-rest').fill('20');await p.locator('#interval-sets').selectOption('1');
  await layout(p,width,'plan-ready');await p.locator('#interval-start').click();await stage(p,'TRABALHO');assert.match(await p.locator('#interval-exercise').innerText(),/Flexão.*Série 1 de 1/);await layout(p,width,'plan-running');
  assert.equal(await p.locator('#work-finish').isDisabled(),true);assert.equal(await p.locator('[data-action="setPlus"]').first().isDisabled(),true);
  await advance(p,5);
  if(reload){
   await p.reload({waitUntil:'domcontentloaded'});await p.locator('[data-tab="plano"]').click();await p.locator('#work-clock-review').waitFor();await stage(p,'PAUSADO');assert.deepEqual((await data(p)).workout.completed,{});assert.deepEqual((await data(p)).history,seed.history);return;
  }
  await p.locator('#interval-pause').click();await stage(p,'PAUSADO');const remaining=await p.locator('#interval-face').innerText();const observed=(await data(p)).workout.elapsedMs;await advance(p,10);assert.equal(await p.locator('#interval-face').innerText(),remaining);assert.equal((await data(p)).workout.elapsedMs,observed);
  await p.locator('#interval-resume').click();await stage(p,'TRABALHO');await advance(p,10);await stage(p,'DESCANSO');await progress(p,1,2);assert.match(await p.locator('#interval-exercise').innerText(),/Prancha/);
  await advance(p,20);await stage(p,'TRABALHO');assert.match(await p.locator('#interval-exercise').innerText(),/Prancha/);await advance(p,15);await stage(p,'CONCLUÍDO');await progress(p,2,2);assert.equal(await p.evaluate(()=>qaBeeps),5);assert.deepEqual(await p.evaluate(()=>qaTones.map(x=>x.hz)),[440,900,900,660,900]);
  const pre=await data(p);assert.deepEqual(pre.workout.completed,{});assert.deepEqual(pre.history,seed.history,'Timer may not create history');
  assert.ok(await p.locator('#interval-apply').isVisible());await layout(p,width,'plan-done');await p.locator('#interval-apply').click();
  assert.match(dialogs.at(-1),/Confirma que realizou fisicamente os 2 intervalos/);const post=await data(p);assert.deepEqual(post.workout.completed,{0:1,1:1});assert.deepEqual(post.history,seed.history);assert.equal(await p.locator('#interval-apply').isVisible(),false);
  await p.locator('#work-finish').click();await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).history.length===2,key);const final=await data(p);
  assert.deepEqual(final.history[0],seed.history[0]);assert.deepEqual(final.history[1].items.map(i=>i.done),[1,1]);assert.equal(final.history[1].reps,undefined);assert.equal(final.workout,null);assert.deepEqual(errors,[]);
  console.log('Plan '+width+'px: two exercises, 15/20 work/rest, pause keeps observed duration, automatic next exercise/end, no completion until one explicit confirmation, manual save preserved.');
 }finally{await ctx.close()}
}
try{for(const w of [320,390]){await free(w);await physical(w);}await physical(390,true);}finally{await browser.close()}
