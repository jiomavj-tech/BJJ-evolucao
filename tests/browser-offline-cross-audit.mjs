import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
const root='offline-cross-proof',pwa=root+'/BJJ-evolucao',sibling=root+'/legacy-other';
const base='46b63a4437cafd2d8f1c394d6fd2f4a35ad61908';
const url='http://127.0.0.1:8765/'+pwa+'/',other='http://127.0.0.1:8765/'+sibling+'/';
const STATE='calistenia_bjj_v1',CACHE='bjj-evolucao-static-v12',NEXT='bjj-evolucao-static-proof-next';
const digest=x=>createHash('sha256').update(x).digest('hex');
const wait=async(fn,label)=>{for(let i=0;i<250;i++){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timeout: '+label);};
await mkdir(pwa,{recursive:true});await mkdir(sibling,{recursive:true});
execFileSync('tar',['-xf','-','-C',pwa],{input:execFileSync('git',['archive',base],{maxBuffer:15*1024*1024})});
await writeFile(sibling+'/index.html','<!doctype html><meta charset="utf-8"><title>Outro PWA de teste</title><script>navigator.serviceWorker.register("./sw.js")</script>');
// Worker antigo fictício que apaga TODAS as caches da origem na ativação (não mexe em IDB/localStorage).
await writeFile(sibling+'/sw.js','self.addEventListener("install",e=>e.waitUntil(self.skipWaiting())); self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.map(k=>caches.delete(k)))).then(()=>self.clients.claim())));');
const browser=await chromium.launch({headless:true});
const seed={schema:1,profile:{name:'Teste fictício offline',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'synthetic-session',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,note:'Registro sintético'}],workout:null};
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 // Set only once, before first PWA initialization; do not reseed subsequent visits (detect real loss).
 const p=await c.newPage();
 await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(({STATE,seed})=>localStorage.setItem(STATE,JSON.stringify(seed)),{STATE,seed});await p.reload();
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(async()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=40;const x=canvas.getContext('2d');x.fillStyle='teal';x.fillRect(0,0,40,40);await (await import('./media.mjs')).saveFrame('ex:flexao',1,await new Promise(r=>canvas.toBlob(r,'image/jpeg')),'2026-11-17');});
 const state=await p.evaluate(k=>localStorage.getItem(k),STATE);
 const media=await p.evaluate(async()=>await (await import('./media.mjs')).exportMedia());
 assert.equal(media['ex:flexao'][0],null);
 const imageHash=digest(Buffer.from(media['ex:flexao'][1].split(',')[1],'base64'));
 const scopes=await p.evaluate(async()=>({scope:(await navigator.serviceWorker.getRegistration()).scope,manifest:new URL(document.querySelector('link[rel="manifest"]').href).href,caches:await caches.keys()}));
 assert.equal(scopes.scope,url);assert.equal(scopes.manifest,url+'manifest.webmanifest');assert.ok(scopes.caches.includes(CACHE));
 const manifest=await (await p.request.get(url+'manifest.webmanifest')).json();
 assert.equal(new URL(manifest.start_url,url+'manifest.webmanifest').href,url);assert.equal(new URL(manifest.scope,url+'manifest.webmanifest').href,url);assert.equal(manifest.display,'standalone');assert.deepEqual(manifest.icons.map(x=>x.sizes),['192x192','512x512']);
 await p.locator('#settings-shortcut').click();await p.getByRole('button',{name:'Instalar no Android'}).click();
 // Browser headless may not expose an install prompt; verify the fallback, not a physical Android installation.
 const toast=await p.locator('#toast').innerText();assert.match(toast,/Android|Chrome/);
 await c.setOffline(true);await p.goto(url+'?confirmar=1');await p.locator('[data-tab="diario"]').click();assert.match(await p.locator('#diary-history-results').innerText(),/Registro sintético/);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),STATE),state);
 await c.setOffline(false);
 const siblingPage=await c.newPage();await siblingPage.goto(other);await siblingPage.waitForFunction(()=>!!navigator.serviceWorker.controller);
 assert.equal(await siblingPage.evaluate(async()=> (await navigator.serviceWorker.getRegistration()).scope),other);
 assert.equal(await p.evaluate(async k=>(await caches.keys()).includes(k),CACHE),false);
 // Existing page remains usable: data storage is origin-wide but separate from CacheStorage.
 await c.setOffline(true);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),STATE),state);
 assert.deepEqual(await p.evaluate(async()=>await (await import('./media.mjs')).exportMedia()),media);
 await p.locator('#settings-shortcut').click();const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Baixar backup JSON',exact:true}).click();const f=await dl;const downloaded=JSON.parse(await readFile(await f.path(),'utf8'));
 assert.equal(downloaded.history[0].id,'synthetic-session');assert.deepEqual(downloaded.media,media);
 // New cold offline navigation: shell lost. Use a fresh page and disabled HTTP cache.
 const cold=await c.newPage();const cdp=await c.newCDPSession(cold);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 let coldError='';try{await cold.goto(url+'?confirmar=1',{timeout:7000});}catch(e){coldError=String(e.message);}
 assert.ok(coldError||!(await cold.locator('#content').count()),'cold offline shell should be unavailable after purge');
 await cold.close();
 // Reconnecting loads network assets and data, but same-version worker does not rebuild deleted precache.
 await c.setOffline(false);
 const q=await c.newPage();await q.goto(url);await q.waitForFunction(()=>!!navigator.serviceWorker.controller);
 assert.equal(await q.evaluate(k=>localStorage.getItem(k),STATE),state);
 assert.deepEqual(await q.evaluate(async()=>await (await import('./media.mjs')).exportMedia()),media);
 const emptyKeys=await q.evaluate(async k=>(await (await caches.open(k)).keys()).length,CACHE);assert.equal(emptyKeys,0);
 await q.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
 assert.equal(await q.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),false);
 // Same version update does not repair cache; a genuine new SW install does.
 const index=await readFile(pwa+'/index.html','utf8'),sw=await readFile(pwa+'/sw.js','utf8');
 await writeFile(pwa+'/index.html',index.replace('</head>','<meta name="offline-proof-release" content="next"></head>'));
 await writeFile(pwa+'/sw.js',sw.replace(CACHE,NEXT));
 await q.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
 await wait(()=>q.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),'new worker waiting');
 assert.equal(await q.locator('meta[name="offline-proof-release"]').count(),0);
 assert.equal(await p.locator('meta[name="offline-proof-release"]').count(),0);
 assert.ok((await q.evaluate(async k=>(await (await caches.open(k)).keys()).length,NEXT))>=23);
 await q.close();assert.ok(await p.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),'second client keeps old worker waiting');
 await p.close();
 // Sibling tab remains open; different scope does not prevent BJJ worker activation.
 await wait(()=>siblingPage.evaluate(async k=>(await caches.keys()).includes(k),NEXT),'new cache exists');
 await new Promise(r=>setTimeout(r,1500));
 const recovered=await c.newPage();await recovered.goto(url);await wait(()=>recovered.evaluate(async()=>!!navigator.serviceWorker.controller&&!(await navigator.serviceWorker.getRegistration()).waiting),'next active');
 await recovered.reload();assert.equal(await recovered.locator('meta[name="offline-proof-release"]').count(),1);
 await c.setOffline(true);await recovered.goto(url+'?confirmar=1');assert.equal(await recovered.locator('meta[name="offline-proof-release"]').count(),1);
 assert.equal(await recovered.evaluate(k=>localStorage.getItem(k),STATE),state);
 const restored=await recovered.evaluate(async()=>await (await import('./media.mjs')).exportMedia());assert.deepEqual(restored,media);
 assert.equal(digest(Buffer.from(restored['ex:flexao'][1].split(',')[1],'base64')),imageHash);
 console.log('OFFLINE-CROSS: '+JSON.stringify({scope:scopes.scope,initialOffline:true,purge:true,warmOfflineBackup:true,coldShellUnavailable:true,onlineDataRecovered:true,sameWorkerCacheEntries:emptyKeys,nextWorkerOffline:true,secondClientBlocksActivation:true,siblingScopeIndependent:true,metadataHash:digest(state),imageHash}));
 await c.close();
}finally{await browser.close();await rm(root,{recursive:true,force:true});}
