import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {webkit,devices} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const browser=await webkit.launch({headless:true}),url='http://127.0.0.1:8765/';
const dir=await mkdtemp(join(tmpdir(),'bjj-webkit-persistent-'));let c;
async function rawProbe(context,label){const p=await context.newPage();await p.goto(url+'privacidade.html');const result=await p.evaluate(async()=>{const d=await new Promise((res,rej)=>{const q=indexedDB.open('bjj-webkit-probe',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});const blob=new Blob([new Uint8Array([1,2,3])],{type:'application/octet-stream'});const put=async(value)=>new Promise(resolve=>{let err='';const t=d.transaction('s','readwrite'),s=t.objectStore('s');try{const q=s.put(value,'key');q.onerror=()=>{err=q.error?.name+': '+q.error?.message;};}catch(e){err=e.name+': '+e.message;}t.oncomplete=()=>resolve({ok:!err,err});t.onabort=t.onerror=()=>resolve({ok:false,err:err||t.error?.name+': '+t.error?.message});});const blobResult=await put(blob),arrayResult=await put(new Uint8Array([1,2,3]));d.close();return {blobResult,arrayResult};});console.log('IDB PROBE '+label+': '+JSON.stringify(result));await p.close();return result;}
try{
 const ephemeral=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});await rawProbe(ephemeral,'ephemeral');await ephemeral.close();
 c=await webkit.launchPersistentContext(dir,{headless:true,...devices['iPhone 13'],acceptDownloads:true});const persistent=await rawProbe(c,'persistent');assert.equal(persistent.blobResult.ok,true);assert.equal(persistent.arrayResult.ok,true);
 const seed={schema:1,profile:{name:'Exemplo sintético',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'webkit-demo',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,title:'Treino fictício',note:'Ficha de teste'}],workout:{index:-1,day:{title:'Sessão física WebKit',ids:['flexao']},startedAt:Date.now()-240000,resumeAt:Date.now()-120000,elapsedMs:60000,paused:false,restUntil:0,completed:{0:1},rest:60}};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage();p.on('dialog',d=>d.accept());const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
 await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:45000});
 const media=await p.evaluate(async()=>{
  const c=document.createElement('canvas');c.width=c.height=20;c.getContext('2d').fillRect(0,0,20,20);const photo=await new Promise(r=>c.toBlob(r,'image/jpeg'));
  await (await import('/media.mjs')).saveFrame('ex:flexao',1,photo,'2026-11-17');return (await import('/media.mjs')).exportMedia();
 });
 assert.match(media['ex:flexao'][1],/^data:image\/jpeg;base64,/);assert.equal(media['ex:flexao'][0],null);
 await p.locator('[data-tab="diario"]').click();assert.match(await p.locator('#diary-history-results').innerText(),/Treino fictício/);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 const audit=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(audit.violations.map(v=>v.id),[]);
 await p.locator('#settings-shortcut').click();const dl=p.waitForEvent('download');await p.locator('[data-action="export"]').click();
 const backup=JSON.parse(await readFile(await (await dl).path(),'utf8'));assert.deepEqual(backup.media,media);assert.equal(backup.history[0].id,'webkit-demo');assert.equal(backup.workout,null);
 const raw=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
 await c.setOffline(true);await p.goto(url+'?confirmar=1');await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
 assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),raw);assert.deepEqual(await p.evaluate(async()=>await (await import('/media.mjs')).exportMedia()),media);
 await p.locator('[data-tab="diario"]').click();await p.locator('#bjj-note').fill('Rascunho sintético WebKit');await p.locator('[data-action="saveLocalDraft"]').click();await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Rascunho guardado'));
 await p.locator('[data-tab="inicio"]').click();await p.reload();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await p.locator('[data-tab="diario"]').click();await p.locator('[data-action="resumeLocalDraft"]').click();await p.waitForFunction(()=>document.getElementById('bjj-note')?.value==='Rascunho sintético WebKit');assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),raw);await p.locator('[data-action="discardLocalDraft"]').click();await p.waitForFunction(()=>!localStorage.getItem('bjj_evolucao_rascunho_diario_v1'));
 await p.locator('[data-tab="exercicios"]').click();await p.getByRole('link',{name:/Cartões de vocabulário/}).click();await p.getByRole('heading',{name:'Cartões de vocabulário'}).waitFor();await p.waitForFunction(()=>/de 115/.test(document.querySelector('#position')?.textContent||''));assert.match(await p.locator('#position').innerText(),/115/);
 await p.getByRole('link',{name:'Voltar ao aplicativo'}).click();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
 await p.locator('#settings-shortcut').click();await p.getByRole('link',{name:'Privacidade e ajuda'}).click();await p.getByRole('heading',{name:'Privacidade e ajuda'}).waitFor();
 await p.getByRole('link',{name:'Voltar ao aplicativo'}).click();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await p.locator('[data-tab="plano"]').click();await p.locator('#work-clock-review').waitFor();assert.equal(await p.locator('#work-clock').innerText(),'01:00');assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),raw);await p.locator('#work-gap-seconds').fill('0');await p.locator('[data-action="resolveWorkClock"]').click();await p.locator('#work-clock-review').waitFor({state:'hidden'});const newState=await p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));assert.equal(newState.workout.elapsedMs,60000);assert.equal(newState.workout.paused,true);assert.equal(newState.history.length,1);assert.deepEqual(errors,[]);
 console.log('WEBKIT: viewport iPhone 13 simulada, dados locais, foto IndexedDB, backup download, cold-start, rascunho, cartões e ajuda offline, zero axe automatizado. Não dispositivo iOS físico.');
 await c.close();c=null;
}finally{if(c)await c.close();await browser.close();await rm(dir,{recursive:true,force:true});}
