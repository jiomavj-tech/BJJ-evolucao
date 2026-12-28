import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {generateWorker} from '../scripts/generate-worker.mjs';
const root='offline-repair-proof',pwa=root+'/BJJ-evolucao',sibling=root+'/legacy-other';
const base='HEAD';
const prefix=b=>'bjj-evolucao-static-'+b+'-gen-';
const url='http://127.0.0.1:8765/'+pwa+'/',other='http://127.0.0.1:8765/'+sibling+'/';
const STATE='calistenia_bjj_v1';
const digest=x=>createHash('sha256').update(x).digest('hex');
const wait=async(fn,label)=>{for(let i=0;i<350;i++){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timeout: '+label);};
await mkdir(pwa,{recursive:true});await mkdir(sibling,{recursive:true});
execFileSync('tar',['-xf','-','-C',pwa],{input:execFileSync('git',['archive',base],{maxBuffer:15*1024*1024})});
const generated=await generateWorker(pwa),{source:sw,manifest,build:BUILD}=generated;
assert.deepEqual(await generateWorker(pwa),generated,'build reproducível');
assert.deepEqual(await generateWorker('.'),generated,'mesmos arquivos em raiz diferente');
for(const [path,sha] of Object.entries(manifest))assert.equal(digest(await readFile(pwa+'/'+path)),sha,'manifest mismatch: '+path);
assert.equal(await readFile(pwa+'/sw.js','utf8'),sw,'worker de produção reproduzível');
// Injeção APENAS na cópia de laboratório; não pertence ao template/gerador.
const faultHooks=`
let testFault='',resumeFault;
self.addEventListener('message',e=>{if(e.data==='resume'){resumeFault?.();resumeFault=null;}else if(e.data==='quota'||e.data==='interrupt')testFault=e.data;e.ports[0]?.postMessage(e.data==='status'?(resumeFault?'paused':'not-paused'):'ok');});
async function faultBeforePut(i){if(testFault==='quota'&&i===3){testFault='';throw new DOMException('quota simulada','QuotaExceededError');}}
async function faultBeforeMarker(){if(testFault==='interrupt'){testFault='';await new Promise(r=>resumeFault=r);}}
`;
const labSw=sw.replace('for(const [p,response] of downloaded)await cache.put(key(p),response);','let i=0;for(const [p,response] of downloaded){await faultBeforePut(++i);await cache.put(key(p),response);}')
 .replace('await cache.put(MARKER,new Response','await faultBeforeMarker();await cache.put(MARKER,new Response')+faultHooks;
await writeFile(pwa+'/sw.js',labSw);
await writeFile(sibling+'/index.html','<!doctype html><meta charset="utf-8"><title>Outro PWA fictício</title><script>navigator.serviceWorker.register("./sw.js")</script>');
await writeFile(sibling+'/sw.js','self.addEventListener("install",e=>e.waitUntil(self.skipWaiting())); self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.map(k=>caches.delete(k)))).then(()=>self.clients.claim())));');
const browser=await chromium.launch({headless:true});
const seed={schema:1,profile:{name:'Teste de reparo fictício',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'synthetic-session',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,note:'Registro fictício'}],workout:null};
const generations=(page,b)=>page.evaluate(async pre=> (await caches.keys()).filter(k=>k.startsWith(pre)).sort(),prefix(b));
const complete=(page,name)=>page.evaluate(async({name,url})=>{const cache=await caches.open(name);return {entries:(await cache.keys()).length,marker:!!await cache.match(url+'__bjj_complete_generation__')};},{name,url});
const media=page=>page.evaluate(async()=>await (await import('./media.mjs')).exportMedia());
const openDiary=async(page)=>{await page.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await page.locator('[data-tab="diario"]').click();await page.locator('#diary-history-results').waitFor();};
const fault=(page,mode)=>page.evaluate(mode=>new Promise((resolve,reject)=>{const ch=new MessageChannel();ch.port1.onmessage=e=>resolve(e.data);navigator.serviceWorker.controller.postMessage(mode,[ch.port2]);setTimeout(()=>reject(Error('fault ack timeout')),5000);}),mode);
const showUnavailable=async(page)=>{await page.getByRole('heading',{name:'Arquivos do aplicativo indisponíveis'}).waitFor();assert.match(await page.locator('main').innerText(),/Não limpe dados/);};
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 // Força a janela de corrida do link confirmar. O clique do usuário deve vencer o scroll inicial.
 await c.addInitScript(()=>{const real=window.setTimeout;window.setTimeout=(fn,ms,...args)=>real(fn,ms===50&&String(fn).includes('pending')?650:ms,...args);});
 const p=await c.newPage();await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(({STATE,seed})=>localStorage.setItem(STATE,JSON.stringify(seed)),{STATE,seed});await p.reload();
 await p.evaluate(async()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=40;canvas.getContext('2d').fillRect(0,0,40,40);await (await import('./media.mjs')).saveFrame('ex:flexao',1,await new Promise(r=>canvas.toBlob(r,'image/jpeg')),'2026-11-17');});
 const raw=await p.evaluate(k=>localStorage.getItem(k),STATE),photos=await media(p),photoHash=digest(Buffer.from(photos['ex:flexao'][1].split(',')[1],'base64'));
 const first=await generations(p,BUILD);assert.equal(first.length,1);assert.deepEqual(await complete(p,first[0]),{entries:Object.keys(manifest).length+1,marker:true});
 await c.setOffline(true);await p.goto(url+'?confirmar=1');await openDiary(p);await p.waitForTimeout(800);assert.match(await p.locator('#diary-history-results').innerText(),/Registro fictício/);
 await c.setOffline(false);
 const legacy=await c.newPage();await legacy.goto(other);await legacy.waitForFunction(()=>!!navigator.serviceWorker.controller);
 assert.equal((await generations(p,BUILD)).length,0);
 // From here keep an unrelated sentinel; repairs must not delete it.
 await legacy.evaluate(async()=>{const cache=await caches.open('other-pwa-sentinel');await cache.put('/other-sentinel',new Response('preserved'));});
 await c.setOffline(true);assert.equal(await p.evaluate(k=>localStorage.getItem(k),STATE),raw);assert.deepEqual(await media(p),photos);
 await p.locator('#settings-shortcut').click();const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Baixar backup JSON',exact:true}).click();const file=await dl;assert.deepEqual(JSON.parse(await readFile(await file.path(),'utf8')).media,photos);
 const cold=await c.newPage();await cold.goto(url+'?confirmar=1');await showUnavailable(cold);
 assert.equal(await cold.evaluate(k=>localStorage.getItem(k),STATE),raw);
 // Network returns, but one required response is corrupt. Reject whole stage; do not serve mixed content.
 await c.setOffline(false);const css=await readFile(pwa+'/styles.css');await writeFile(pwa+'/styles.css','/* WRONG BUILD */');
 await cold.goto(url);await showUnavailable(cold);assert.equal((await generations(cold,BUILD)).length,0);
 assert.equal(await cold.evaluate(k=>localStorage.getItem(k),STATE),raw);
 await writeFile(pwa+'/styles.css',css);
 // Two concurrent navigations to the same installed worker repair in one staged generation.
 const q=await c.newPage();await Promise.all([cold.goto(url),q.goto(url+'?confirmar=1')]);
 await openDiary(cold);await openDiary(q);
 let repaired=await generations(q,BUILD);assert.equal(repaired.length,1);assert.notEqual(repaired[0],first[0]);assert.deepEqual(await complete(q,repaired[0]),{entries:Object.keys(manifest).length+1,marker:true});
 assert.equal(await q.evaluate(k=>localStorage.getItem(k),STATE),raw);assert.deepEqual(await media(q),photos);
 await c.setOffline(true);await q.goto(url+'?confirmar=1');await openDiary(q);
 assert.match(await q.locator('#diary-history-results').innerText(),/Registro fictício/);
 // Simulate quota error after two completed puts, before any completion marker.
 await c.setOffline(false);await fault(p,'quota');
 await p.evaluate(k=>caches.delete(k),repaired[0]);await cold.goto(url);await showUnavailable(cold);assert.equal((await generations(cold,BUILD)).length,0);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),STATE),raw);assert.deepEqual(await media(p),photos);
 await cold.goto(url);await openDiary(cold);repaired=await generations(cold,BUILD);assert.equal(repaired.length,1);
 // Interrupt staged generation just before marker; no partial generation eligible.
 await fault(p,'interrupt');await p.evaluate(k=>caches.delete(k),repaired[0]);
 const pending=cold.goto(url);
 await wait(async()=>{const names=await generations(p,BUILD);if(names.length!==1)return false;const info=await complete(p,names[0]);return info.entries===Object.keys(manifest).length&&!info.marker&&await fault(p,'status')==='paused';},'stage has full assets but no marker');
 const stage=(await generations(p,BUILD))[0];assert.deepEqual(await complete(p,stage),{entries:Object.keys(manifest).length,marker:false});
 await p.evaluate(k=>caches.delete(k),stage);await fault(p,'resume');await pending;await showUnavailable(cold);
 assert.equal((await generations(cold,BUILD)).length,0);assert.deepEqual(await media(p),photos);
 await cold.goto(url);await openDiary(cold);repaired=await generations(cold,BUILD);assert.equal(repaired.length,1);
 await c.setOffline(true);
 // Remove one asset and corrupt another in the marked generation; repair must detect both.
 await q.evaluate(async({name,url})=>{const cache=await caches.open(name);await cache.delete(url+'styles.css');await cache.put(url+'index.html',new Response('CORRUPT CACHE'));},{name:repaired[0],url});
 await cold.goto(url);await showUnavailable(cold);assert.equal((await generations(cold,BUILD)).length,1,'failed repair must not erase prior generation');
 await c.setOffline(false);await cold.goto(url);await openDiary(cold);
 const all=await generations(cold,BUILD);assert.equal(all.length,1);assert.ok(!all.includes(repaired[0]),'só geração própria marcada e faltante é retirada após substituta íntegra');const good=all[0];assert.deepEqual(await complete(cold,good),{entries:Object.keys(manifest).length+1,marker:true});
 // Test a pure content-corruption case, with all names present.
 await cold.evaluate(async({name,url})=>{const cache=await caches.open(name);await cache.put(url+'index.html',new Response('CORRUPT CACHE AGAIN'));},{name:good,url});
 const orphan=prefix(BUILD)+'orphan-unmarked';await cold.evaluate(async k=>{const cache=await caches.open(k);await cache.put('/orphan-fixture',new Response('unmarked'));},orphan);
 await cold.goto(url);await openDiary(cold);
 const oldGenerations=await generations(cold,BUILD);assert.equal(oldGenerations.length,3);const provedOld=oldGenerations.find(k=>k!==orphan&&k!==good);assert.ok(provedOld);assert.ok(oldGenerations.includes(orphan),'staging sem marcador não é apagado nem servido');assert.ok(oldGenerations.includes(good),'corrupção com todas chaves permanece para evitar limpeza ambígua');
 // Genuine next build cannot install with missing asset. Existing valid old generation is untouched/offline available.
 const oldIndex=await readFile(pwa+'/index.html','utf8'),nextIndex=oldIndex.replace('</head>','<meta name="repair-proof-release" content="next"></head>');
 await writeFile(pwa+'/index.html',nextIndex);const next=await generateWorker(pwa),NEXT=next.build;assert.notEqual(NEXT,BUILD);assert.equal(next.manifest['index.html'],digest(nextIndex));
 await writeFile(pwa+'/sw.js',next.source);await rm(pwa+'/styles.css');
 await cold.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();}).catch(()=>{});
 await wait(()=>cold.evaluate(async()=>!(await navigator.serviceWorker.getRegistration()).installing),'failed next install settled');
 assert.equal(await cold.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),false);assert.equal((await generations(cold,NEXT)).length,0);
 assert.deepEqual(await generations(cold,BUILD),oldGenerations);
 await c.setOffline(true);await cold.goto(url);assert.equal(await cold.locator('meta[name="repair-proof-release"]').count(),0);await openDiary(cold);
 await c.setOffline(false);await writeFile(pwa+'/styles.css',css);
 await cold.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
 await wait(()=>cold.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),'verified new build waiting');
 assert.equal((await generations(cold,NEXT)).length,1);assert.equal(await p.locator('meta[name="repair-proof-release"]').count(),0);
 await p.close();await q.close();assert.ok(await cold.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting));await cold.close();
 await new Promise(r=>setTimeout(r,1500));
 const final=await c.newPage();await final.goto(url);await wait(()=>final.evaluate(async()=>!!navigator.serviceWorker.controller&&!(await navigator.serviceWorker.getRegistration()).waiting),'new active');
 await final.reload();assert.equal(await final.locator('meta[name="repair-proof-release"]').count(),1);
 await c.setOffline(true);await final.goto(url+'?confirmar=1');assert.equal(await final.locator('meta[name="repair-proof-release"]').count(),1);
 assert.equal(await final.evaluate(k=>localStorage.getItem(k),STATE),raw);assert.deepEqual(await media(final),photos);
 assert.equal(await final.evaluate(async()=>await (await (await caches.open('other-pwa-sentinel')).match('/other-sentinel')).text()),'preserved');
 // Ativar terceiro conjunto: manter uma predecessora verificada; retirar apenas geração anterior integral comprovada.
 const oldUnmarked='bjj-evolucao-static-v16';await final.evaluate(async k=>{const cache=await caches.open(k);await cache.put('/unmarked-legacy',new Response('preservar'));},oldUnmarked);
 await c.setOffline(false);await writeFile(pwa+'/index.html',oldIndex.replace('</head>','<meta name="repair-proof-release" content="third"></head>'));
 const third=await generateWorker(pwa),THIRD=third.build;assert.notEqual(THIRD,NEXT);await writeFile(pwa+'/sw.js',third.source);
 await final.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
 await wait(()=>final.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),'terceira geração em espera');
 await final.close();await new Promise(r=>setTimeout(r,1500));const newest=await c.newPage();await newest.goto(url);await wait(()=>newest.evaluate(async()=>!!navigator.serviceWorker.controller&&!(await navigator.serviceWorker.getRegistration()).waiting),'terceira ativa');await newest.reload();
 assert.equal(await newest.locator('meta[name="repair-proof-release"]').getAttribute('content'),'third');
 await wait(async()=>!(await newest.evaluate(k=>caches.has(k),provedOld)),'poda apenas da antiga comprovada');
 const keys=await newest.evaluate(()=>caches.keys());assert.ok(keys.includes(orphan)&&keys.includes(good)&&keys.includes(oldUnmarked)&&keys.includes('other-pwa-sentinel'));
 assert.equal((await generations(newest,NEXT)).length,1);assert.equal((await generations(newest,THIRD)).length,1);
 await c.setOffline(true);await newest.goto(url+'?confirmar=1');assert.equal(await newest.locator('meta[name="repair-proof-release"]').getAttribute('content'),'third');assert.equal(await newest.evaluate(k=>localStorage.getItem(k),STATE),raw);assert.deepEqual(await media(newest),photos);
 console.log('OFFLINE-REPAIR: '+JSON.stringify({manifestFiles:Object.keys(manifest).length,priorPurge:true,warmBackup:true,coldFallback:true,reproducibleBuild:true,quotaBeforeMarker:true,interruptedBeforeMarker:true,selectivePrune:true,invalidNetworkRejected:true,concurrentRepairGenerations:repaired.length,missingAndCorruptRepaired:true,failedNewInstallRetainsOld:true,newVersionWaiting:true,newVersionOffline:true,otherCachePreserved:true,historicalRetention:true,olderCorruptAndUnmarkedPreserved:true,metadataHash:digest(raw),photoHash}));
 await c.close();
}finally{await browser.close();await rm(root,{recursive:true,force:true});}
