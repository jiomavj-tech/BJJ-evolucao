import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {chromium,webkit} from 'playwright';
const isWebkit=process.env.BROWSER==='webkit';let b=null,c,dir=null;
if(isWebkit){dir=await mkdtemp(join(tmpdir(),'bjj-photo-copy-'));c=await webkit.launchPersistentContext(dir,{headless:true,viewport:{width:390,height:844},acceptDownloads:true});}else{b=await chromium.launch({headless:true});c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});}
try{
 const p=await c.newPage(),errors=[],external=[];let downloads=0;p.on('pageerror',e=>errors.push(e.message));p.on('download',()=>downloads++);p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});
 const seed={schema:1,profile:{name:'Cópia fixture',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));if(!localStorage.getItem('bjj_evolucao_ultimo_backup'))localStorage.setItem('bjj_evolucao_ultimo_backup','2026-11-01');},seed);
 await p.goto('http://127.0.0.1:8765/');
 const original=await p.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=24;const x=canvas.getContext('2d');x.fillStyle='#b2ec74';x.fillRect(0,0,24,24);const photo=await new Promise(r=>canvas.toBlob(r,'image/png'));
  await new Promise((res,rej)=>{const r=indexedDB.open('bjj-evolucao-midia',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onsuccess=()=>{const db=r.result,t=db.transaction('fotos','readwrite');t.objectStore('fotos').put({frames:[photo,null],updated:'2026-12-28'},'ex:flexao');t.oncomplete=()=>{db.close();res();};t.onabort=t.onerror=()=>{db.close();rej(t.error);};};r.onerror=()=>rej(r.error);});
  return Array.from(new Uint8Array(await photo.arrayBuffer()));
 });
 await p.reload();await p.locator('[data-tab="evolucao"]').click();await p.locator('[data-action="navigate"][data-to="fotos"]').first().click();
 const detail=p.locator('.photo-item').filter({has:p.locator('input[data-media-key="ex:flexao"][data-frame="0"]')});const show=async()=>{if(!await detail.evaluate(e=>e.open))await detail.locator('summary').click();await detail.locator('[data-action="mediaDownload"][data-frame="0"]').waitFor();};
 await show();assert.equal(await detail.locator('[data-action="mediaDownload"][data-frame="1"]').count(),0);
 const before=await p.evaluate(()=>({raw:localStorage.getItem('calistenia_bjj_v1'),backup:localStorage.getItem('bjj_evolucao_ultimo_backup')}));
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:25000});await c.setOffline(true);
 const button=detail.locator('[data-action="mediaDownload"][data-frame="0"]');
 let promise=p.waitForEvent('download');await button.click();let dl=await promise;assert.equal(dl.suggestedFilename(),'bjj-foto-ex-flexao-1.png');assert.deepEqual(await readFile(await dl.path()),Buffer.from(original));
 await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Cópia individual solicitada'));assert.match(await p.locator('#toast').innerText(),/Não é backup completo/);assert.equal(downloads,1);
 // Hold a valid copy of the displayed URL while the user replaces that frame.
 const old=await detail.locator('.slot img[src^="blob:"]').first().getAttribute('src');
 await p.evaluate(old=>{window.photoFetch=window.fetch.bind(window);window.photoHold=false;
  window.fetch=async (u,o)=>{const result=await window.photoFetch(u,o);if(String(u)!==old)return result;const blob=await result.blob();window.photoHold=true;await new Promise(r=>{window.photoRelease=r;});return new Response(blob,{status:200,headers:{'Content-Type':blob.type}});};
 },old);
 await button.click();await p.waitForFunction(()=>window.photoHold===true);
 await detail.locator('input[data-media-key="ex:flexao"][data-frame="0"]').setInputFiles({name:'replacement.png',mimeType:'image/png',buffer:Buffer.from(original)});
 await p.waitForFunction(old=>{const b=document.querySelector('[data-action="mediaDownload"][data-key="ex:flexao"][data-frame="0"]');const img=b?.closest('.slot')?.querySelector('img');return !!img&&img.getAttribute('src')!==old;},old);
 await p.evaluate(()=>{window.photoRelease();window.fetch=window.photoFetch;delete window.photoFetch;});
 await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('A foto mudou durante a leitura'));assert.equal(downloads,1);
 await show();
 const snapshot=()=>p.evaluate(()=>new Promise((res,rej)=>{const r=indexedDB.open('bjj-evolucao-midia',1);r.onsuccess=()=>{const db=r.result,t=db.transaction('fotos','readonly'),g=t.objectStore('fotos').get('ex:flexao');g.onsuccess=async()=>{const b=g.result.frames[0];res({type:b.type,bytes:Array.from(new Uint8Array(await b.arrayBuffer()))});db.close();};g.onerror=()=>rej(g.error);};r.onerror=()=>rej(r.error);}));
 const replacement=await snapshot();assert.equal(replacement.type,'image/jpeg');
 promise=p.waitForEvent('download');await button.click();dl=await promise;assert.equal(dl.suggestedFilename(),'bjj-foto-ex-flexao-1.jpg');assert.deepEqual(await readFile(await dl.path()),Buffer.from(replacement.bytes));assert.equal(downloads,2);
 const current=await detail.locator('.slot img[src^="blob:"]').first().getAttribute('src');await p.evaluate(u=>URL.revokeObjectURL(u),current);await button.click();
 await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Não foi possível ler esta foto exibida'));assert.equal(downloads,2);assert.deepEqual(await snapshot(),replacement);
 assert.deepEqual(await p.evaluate(()=>({raw:localStorage.getItem('calistenia_bjj_v1'),backup:localStorage.getItem('bjj_evolucao_ultimo_backup')})),before);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log('Cópia individual: PNG/JPEG bytes idênticos, faltante sem ação, concorrência/revogação sem fallback, offline, DB/backup intactos: OK');
 await c.close();c=null;
}finally{if(c)await c.close();if(b)await b.close();if(dir)await rm(dir,{recursive:true,force:true});}
