import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {mkdir} from 'node:fs/promises';
const engine=process.env.BROWSER==='webkit'?'webkit':'chromium',browser=await(engine==='webkit'?webkit:chromium).launch({headless:true});
const key='calistenia_bjj_v1',url='http://127.0.0.1:8765/';
const seed={schema:1,profile:{name:'FICTÍCIO QA',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'anterior',type:'fisico',date:'2026-12-01',duration:20,items:[{id:'prancha',done:2,planned:3}]}],workout:null};
const data=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const action=(p,id)=>p.locator('[data-action="'+id+'"]');
const stage=(p,label)=>p.waitForFunction(x=>document.querySelector('#interval-stage')?.textContent===x,label);
async function layout(p,w,tag){
 const r=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,w:innerWidth}));assert.ok(r.scroll<=r.w+2,JSON.stringify(r));
 const a=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(a.violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)})),[]);
 await mkdir('physical-draft-qa',{recursive:true});await p.screenshot({path:'physical-draft-qa/'+engine+'-'+w+'-'+tag+'.png'});
}
async function run(w){
 const c=await browser.newContext({viewport:{width:w,height:844},hasTouch:true,isMobile:true});await c.addInitScript(({seed,key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));const d=Date.now.bind(Date),m=performance.now.bind(performance);window.off=0;Date.now=()=>d()+off;Object.defineProperty(performance,'now',{configurable:true,value:()=>m()+off});},{seed,key});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('dialog',d=>d.accept());
 try{
 await p.goto(url);await p.locator('[data-tab="plano"]').click();await action(p,'editCustom').click();
 await p.locator('#custom-title').fill('Rotina FICTÍCIA');await p.locator('#custom-add').selectOption('prancha');await action(p,'customAdd').click();
 await p.locator('#custom-sets-0').selectOption('2');await p.locator('#custom-add').selectOption('respirar');await action(p,'customAdd').click();await action(p,'customUp').last().click();
 assert.equal(await p.locator('#custom-sets-1').inputValue(),'2');await action(p,'saveCustom').scrollIntoViewIfNeeded();await layout(p,w,'editor');
 await action(p,'saveCustom').click();let d=await data(p);assert.deepEqual(d.customRoutine,{title:'Rotina FICTÍCIA',rows:[{id:'respirar',sets:1},{id:'prancha',sets:2}]});assert.deepEqual(d.history,seed.history);
 await action(p,'startCustom').click();await p.locator('#work-duration').fill('17');await p.locator('#work-rpe').selectOption('6');await p.locator('#work-notes').fill('Nota real FICTÍCIA');
 await p.locator('#interval-work').selectOption('custom');await p.locator('#interval-custom').fill('5');await p.locator('#interval-rest').fill('0');await p.locator('#interval-target').selectOption('ex:1');
 await p.locator('#interval-start').click();await stage(p,'TRABALHO');await p.evaluate(()=>off+=5200);await p.waitForTimeout(550);assert.match(await p.locator('#interval-progress').innerText(),/^1 de 2/);
 await p.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:30000});await c.setOffline(true);await p.reload();await p.locator('[data-tab="plano"]').click();await stage(p,'PAUSADO');
 assert.equal(await p.locator('#work-duration').inputValue(),'17');assert.equal(await p.locator('#work-rpe').inputValue(),'6');assert.equal(await p.locator('#work-notes').inputValue(),'Nota real FICTÍCIA');assert.match(await p.locator('#interval-progress').innerText(),/^1 de 2/);
 assert.deepEqual((await data(p)).history,seed.history);assert.deepEqual((await data(p)).workout.completed,{});
 await p.locator('#work-gap-seconds').fill('0');await action(p,'resolveWorkClock').click();await p.locator('#interval-resume').click();await stage(p,'TRABALHO');await p.evaluate(()=>off+=5200);await p.waitForTimeout(550);await stage(p,'CONCLUÍDO');
 await p.locator('#interval-review > summary').click();await p.locator('[data-interval-review="1"]').selectOption('1');await p.locator('#interval-apply-partial').click();
 assert.deepEqual((await data(p)).workout.completed,{1:1});assert.deepEqual((await data(p)).history,seed.history);
 await p.locator('.series-editor > summary').click();await p.locator('#sr-1-1-reps').fill('8');await p.locator('#sr-1-1-kg').fill('0');await p.locator('#sr-1-1-seconds').fill('14');
 await p.locator('#sr-1-1-seconds').scrollIntoViewIfNeeded();await layout(p,w,'series');
 await p.reload();await p.locator('[data-tab="plano"]').click();await stage(p,'CONCLUÍDO');assert.equal(await p.locator('#interval-apply').isVisible(),false);
 await p.locator('.series-editor > summary').click();assert.equal(await p.locator('#sr-1-1-reps').inputValue(),'8');assert.equal(await p.locator('#sr-1-1-kg').inputValue(),'0');
 await p.evaluate(k=>{window.oldSet=Storage.prototype.setItem;Storage.prototype.setItem=function(a,b){if(a===k)throw Error('QA quota');return oldSet.call(this,a,b)}},key);
 await p.locator('#work-finish').click();assert.ok(await p.locator('#work-finish').isVisible());assert.deepEqual((await data(p)).history,seed.history);assert.equal(await p.locator('#sr-1-1-reps').inputValue(),'8');
 await p.evaluate(()=>{Storage.prototype.setItem=oldSet});await p.locator('#work-finish').click();await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).history.length===2,key);d=await data(p);
 assert.deepEqual(d.history[0],seed.history[0]);assert.deepEqual(d.history[1].items[1].series,[{n:1,reps:8,kg:0,seconds:14}]);assert.equal(d.history[1].items[0].series,undefined);assert.equal(d.workout,null);assert.equal(d.history[1].duration,17);assert.deepEqual(errors,[]);
 }finally{await c.close()}
}
try{for(const w of [320,390])await run(w);console.log(engine+' rotina, recuperação timer pausado, confirmação parcial, dados opcionais, offline e rollback final.')}finally{await browser.close()}
