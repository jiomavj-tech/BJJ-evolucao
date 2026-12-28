import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import AxeBuilder from '@axe-core/playwright';
const isWebKit=process.env.BROWSER==='webkit';let b=null,c,dir=null;
if(isWebKit){dir=await mkdtemp(join(tmpdir(),'bjj-photo-picker-'));c=await webkit.launchPersistentContext(dir,{headless:true,viewport:{width:390,height:844},acceptDownloads:true,reducedMotion:'reduce'});}
else{b=await chromium.launch({headless:true});c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true,reducedMotion:'reduce'});}
try{
 const p=await c.newPage(),external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});
 const seed={schema:1,profile:{name:'Fixture seletor fotos',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));if(!localStorage.getItem('bjj_evolucao_ultimo_backup'))localStorage.setItem('bjj_evolucao_ultimo_backup','2026-11-01');},seed);
 await c.addInitScript(()=>{const open=IDBFactory.prototype.open;let first=true;IDBFactory.prototype.open=function(...args){const r=open.apply(this,args);if(!first)return r;first=false;return {get result(){return r.result;},get error(){return r.error;},set onupgradeneeded(fn){r.onupgradeneeded=fn;},set onsuccess(fn){r.onsuccess=()=>{window.releasePhotoRead=()=>{fn();window.releasePhotoRead=null;};};},set onerror(fn){r.onerror=fn;}};};});
 await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});await p.waitForFunction(()=>typeof window.releasePhotoRead==='function');
 const bytes=await p.evaluate(async()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=24;const x=canvas.getContext('2d');x.fillStyle='#b2ec74';x.fillRect(0,0,24,24);return Array.from(new Uint8Array(await (await new Promise(r=>canvas.toBlob(r,'image/png'))).arrayBuffer()));});
 await c.setOffline(true);
 const before=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));await p.locator('[data-tab="evolucao"]').click();await p.locator('[data-action="navigate"][data-to="fotos"]').first().click();
 const detail=p.locator('.photo-item[data-photo-item-key="ex:flexao"]'),summary=detail.locator(':scope>summary');
 assert.equal(await summary.locator('button,a,input').count(),0);await summary.focus();await p.keyboard.press('Enter');assert.ok(await detail.evaluate(e=>e.open));
 const picker=detail.locator('button[data-action="mediaPick"][data-frame="0"]');let chooserCount=0;p.on('filechooser',()=>chooserCount++);
 assert.equal(await picker.getAttribute('data-media-ready'),'false');await picker.click();await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Aguarde a leitura'));assert.equal(chooserCount,0);
 await p.evaluate(()=>window.releasePhotoRead());await p.waitForFunction(()=>document.querySelector('button[data-action="mediaPick"][data-key="ex:flexao"][data-frame="0"]')?.dataset.mediaReady==='true');assert.ok(await detail.evaluate(e=>e.open));assert.match(await picker.getAttribute('aria-label'),/Escolher foto do início/);
 const photos=()=>p.evaluate(async()=>await (await import('./media.mjs')).exportMedia());
 const initial=await photos();assert.deepEqual(initial,{});
 async function choose(files){await picker.focus();const chooserPromise=p.waitForEvent('filechooser');await p.keyboard.press('Enter');const chooser=await chooserPromise;await chooser.setFiles(files);}
 await choose([]);assert.equal(await picker.evaluate(e=>document.activeElement===e),true);assert.deepEqual(await photos(),initial);
 await choose({name:'invalido.txt',mimeType:'text/plain',buffer:Buffer.from('não é foto')});await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Escolha uma imagem'));assert.deepEqual(await photos(),initial);assert.equal(await picker.evaluate(e=>document.activeElement===e),true);
 await choose({name:'foto-fixture.png',mimeType:'image/png',buffer:Buffer.from(bytes)});await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Foto salva'));assert.ok(await detail.evaluate(e=>e.open));assert.match(await picker.getAttribute('aria-label'),/Trocar foto do início/);
 assert.equal(await picker.evaluate(e=>document.activeElement===e),true);const saved=await photos();assert.match(saved['ex:flexao'][0],/^data:image\/jpeg;base64,/);assert.equal(Object.keys(saved).length,1);
 await choose([]);assert.equal(await picker.evaluate(e=>document.activeElement===e),true);assert.deepEqual(await photos(),saved);
 await choose({name:'quebrada.png',mimeType:'image/png',buffer:Buffer.from('invalid png')});await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Foto não salva'));assert.deepEqual(await photos(),saved);assert.equal(await picker.evaluate(e=>document.activeElement===e),true);
 const view=detail.locator('button[data-action="exercise"]');await view.focus();await p.keyboard.press('Enter');await p.locator('[data-action="backExercise"]').focus();await p.keyboard.press('Enter');assert.ok(await detail.evaluate(e=>e.open));assert.equal(await view.evaluate(e=>document.activeElement===e),true);
 await p.setViewportSize({width:320,height:844});await p.evaluate(()=>{const nodes=[...document.querySelectorAll('body,body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length).map(e=>[e,parseFloat(getComputedStyle(e).fontSize),parseFloat(getComputedStyle(e).lineHeight)]);for(const [e,f,l] of nodes){if(Number.isFinite(f))e.style.fontSize=f*2+'px';if(Number.isFinite(l))e.style.lineHeight=l*2+'px';}});
 assert.ok(await p.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)<=innerWidth+2));assert.ok(await picker.evaluate(e=>e.getBoundingClientRect().height>=44));
 const axe=await new AxeBuilder({page:p}).include('.photo-item[data-photo-item-key="ex:flexao"]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
 assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),before);assert.deepEqual(external,[]);
 console.log('SELETOR FOTOS: teclado e filechooser real, cancelar/erro sem apagar, JPEG sintético, foco/seção abertos, retorno ficha, 320px 200%, axe, histórico/backup intactos.');
 await c.close();c=null;
}finally{if(c)await c.close();if(b)await b.close();if(dir)await rm(dir,{recursive:true,force:true});}
