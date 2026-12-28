import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import AxeBuilder from '@axe-core/playwright';
const isWebKit=process.env.BROWSER==='webkit';let b=null,c,dir=null;
if(isWebKit){dir=await mkdtemp(join(tmpdir(),'bjj-restore-picker-'));c=await webkit.launchPersistentContext(dir,{headless:true,viewport:{width:390,height:844},reducedMotion:'reduce'});}
else{b=await chromium.launch({headless:true});c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});}
const seed={schema:1,profile:{name:'Fixture local',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'existing1',type:'bjj',date:'2026-12-01',duration:45,title:'FICTÍCIO ATUAL'}],workout:null};
try{
 const p=await c.newPage(),dialogs=[],external=[];p.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss();});p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));if(!localStorage.getItem('bjj_evolucao_ultimo_backup'))localStorage.setItem('bjj_evolucao_ultimo_backup','2026-11-01');},seed);
 await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
 await p.evaluate(async()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=24;canvas.getContext('2d').fillRect(0,0,24,24);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));await new Promise((res,rej)=>{const q=indexedDB.open('bjj-evolucao-midia',1);q.onupgradeneeded=()=>q.result.createObjectStore('fotos');q.onsuccess=()=>{const db=q.result,t=db.transaction('fotos','readwrite');t.objectStore('fotos').put({frames:[blob,null],updated:'2026-12-28'},'ex:flexao');t.oncomplete=()=>{db.close();res();};t.onabort=t.onerror=()=>{db.close();rej(t.error);};};q.onerror=()=>rej(q.error);});});
 await p.reload();await c.setOffline(true);await p.locator('#settings-shortcut').click();
 const snapshot=()=>p.evaluate(async()=>({records:Object.fromEntries(Object.entries(localStorage)),photos:await (await import('./media.mjs')).exportMedia()}));
 const before=await snapshot();const picker=p.locator('#restore-picker');const chosen={...seed,profile:{...seed.profile,name:'Fixture selecionada'},history:[]};
 const choose=async(files)=>{await picker.focus();const promise=p.waitForEvent('filechooser');await p.keyboard.press('Enter');const chooser=await promise;await chooser.setFiles(files);};
 await choose([]);assert.equal(dialogs.length,0);assert.equal(await picker.evaluate(e=>document.activeElement===e),true);
 const file={name:'same-file.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(chosen))};
 for(let i=1;i<=2;i++){
  await choose(file);for(let j=0;j<50&&dialogs.length<i;j++)await p.waitForTimeout(100);
  assert.equal(dialogs.length,i);assert.match(dialogs.at(-1),/Restaurar 0 treino\(s\)/);assert.match(dialogs.at(-1),/não informa fotos/);
  await p.waitForTimeout(100);assert.equal(await picker.evaluate(e=>document.activeElement===e),true);assert.deepEqual(await snapshot(),before);
 }
 await choose({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{')});await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('JSON inválido'));assert.equal(dialogs.length,2);assert.deepEqual(await snapshot(),before);assert.equal(await picker.evaluate(e=>document.activeElement===e),true);
 await p.setViewportSize({width:320,height:844});await p.evaluate(()=>{const nodes=[...document.querySelectorAll('body,body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length).map(e=>[e,parseFloat(getComputedStyle(e).fontSize),parseFloat(getComputedStyle(e).lineHeight)]);for(const [e,f,l] of nodes){if(Number.isFinite(f))e.style.fontSize=f*2+'px';if(Number.isFinite(l))e.style.lineHeight=l*2+'px';}});
 assert.ok(await p.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)<=innerWidth+2));assert.ok(await picker.evaluate(e=>e.getBoundingClientRect().height>=44));
 const axe=await new AxeBuilder({page:p}).include('#settings-data').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>v.id),[]);
 assert.deepEqual(external,[]);console.log('SELETOR RESTAURAÇÃO: teclado, cancelar seletor, repetir mesmo arquivo após confirmação cancelada, JSON inválido, foco/200%/axe, histórico/foto/marcador intactos.');
 await c.close();c=null;
}finally{if(c)await c.close();if(b)await b.close();if(dir)await rm(dir,{recursive:true,force:true});}
