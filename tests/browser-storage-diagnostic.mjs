import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {AxeBuilder} from '@axe-core/playwright';
import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
const isWebkit=process.env.BROWSER==='webkit';
let browser=null,dir=null,c;
if(isWebkit){dir=await mkdtemp(join(tmpdir(),'bjj-storage-fixture-'));c=await webkit.launchPersistentContext(dir,{headless:true,viewport:{width:390,height:844}});}
else{browser=await chromium.launch({headless:true});c=await browser.newContext({viewport:{width:390,height:844}});}
try{
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const seed={schema:1,profile:{name:'Diagnóstico sintético',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 await p.goto('http://127.0.0.1:8765/');await p.locator('#settings-shortcut').click();await p.locator('#storage-diagnostic-button').waitFor();
 const raw=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));await p.locator('#p-name').fill('Alteração não salva do usuário');
 await p.evaluate(async()=>{
  window.diagPersistCalls=0;Object.defineProperty(navigator,'storage',{configurable:true,value:{estimate:async()=>({usage:0,quota:1e9}),persisted:async()=>false,persist:async()=>{window.diagPersistCalls++;return true;}}});
  localStorage.setItem('other-app-storage-fixture','keep');
  const cache=await caches.open('other-app-storage-fixture');await cache.put('/unrelated-data',new Response('keep'));
 });
 const out=p.locator('#storage-diagnostic-result');
 const check=async()=>{await p.locator('#storage-diagnostic-button').click();await p.waitForFunction(()=>document.getElementById('storage-diagnostic-result').getAttribute('aria-busy')==='false'&&document.querySelector('#storage-diagnostic-result dl'));};
 await check();assert.match(await out.innerText(),/0 arquivo\(s\) · 0 B/);assert.match(await out.innerText(),/Origem compartilhada/);assert.match(await out.innerText(),/Uso estimado: 0 B · quota estimada: 1 GB/);assert.match(await out.innerText(),/não persistente/);
 assert.equal(await p.locator('#p-name').inputValue(),'Alteração não salva do usuário');assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),raw);
 const put=async invalid=>p.evaluate(invalid=>new Promise((res,rej)=>{const r=indexedDB.open('bjj-evolucao-midia',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onerror=()=>rej(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('fotos','readwrite');t.objectStore('fotos').put({frames:invalid?[{}]:[new Blob(['abc'],{type:'image/jpeg'}),null],updated:'fixture'},invalid?'tec:bad':'tec:fixture');t.oncomplete=()=>{db.close();res();};t.onabort=t.onerror=()=>{db.close();rej(t.error);};};}),invalid);
 await put(false);await check();assert.match(await out.innerText(),/1 arquivo\(s\) · 3 B/);assert.match(await out.innerText(),/27 B/);assert.match(await out.innerText(),/Não é espaço reservado ao BJJ/i);
 const axe=await new AxeBuilder({page:p}).include('#storage-diagnostic-result').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>v.id),[]);
 await p.evaluate(()=>{document.documentElement.style.fontSize='200%';});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.evaluate(()=>{document.documentElement.style.fontSize='';});
 await put(true);await p.evaluate(()=>{
  Object.defineProperty(navigator,'storage',{configurable:true,value:{estimate:async()=>{throw new DOMException('fixture','QuotaExceededError');},persisted:async()=>{throw Error('fixture');},persist:async()=>{window.diagPersistCalls++;return true;}}});
  window.diagGet=Storage.prototype.getItem;Storage.prototype.getItem=function(k){if(k==='calistenia_bjj_v1')throw Error('fixture');return window.diagGet.call(this,k);};
 });
 await check();assert.match(await out.innerText(),/Não foi possível confirmar as fotos/);assert.match(await out.innerText(),/Uso estimado: Não informado · quota estimada: Não informado/);assert.match(await out.innerText(),/Persistência não informada/);assert.match(await out.locator('dl').innerText(),/Chave local do BJJ \(JSON UTF-8\)\s+Não informado/);
 await p.evaluate(()=>{Storage.prototype.getItem=window.diagGet;delete window.diagGet;});
 assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),raw);assert.equal(await p.evaluate(()=>localStorage.getItem('other-app-storage-fixture')),'keep');
 assert.equal(await p.evaluate(async()=>await (await (await caches.open('other-app-storage-fixture')).match('/unrelated-data')).text()),'keep');
 assert.equal(await p.evaluate(()=>window.diagPersistCalls),0);
 const photo=await p.evaluate(()=>new Promise((res,rej)=>{const r=indexedDB.open('bjj-evolucao-midia',1);r.onsuccess=()=>{const db=r.result,t=db.transaction('fotos','readonly'),g=t.objectStore('fotos').get('tec:fixture');g.onsuccess=()=>{res(g.result.frames[0].size);db.close();};g.onerror=()=>rej(g.error);};r.onerror=()=>rej(r.error);}));
 assert.equal(photo,3);assert.equal(await p.locator('#p-name').inputValue(),'Alteração não salva do usuário');assert.deepEqual(errors,[]);
 console.log('Diagnóstico local: zero, blob agregado, origem compartilhada, quota/erro desconhecidos, sem gravação/limpeza/permissão, forma preservada, axe e reflow: OK');
}finally{await c.close();if(browser)await browser.close();if(dir)await rm(dir,{recursive:true,force:true});}
