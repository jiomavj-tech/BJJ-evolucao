import assert from 'node:assert/strict';import {createServer} from 'node:http';import {readFile,mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {chromium,webkit} from 'playwright';import {FILES} from '../scripts/generate-worker.mjs';
const allowed=new Set([...FILES,'sw.js']),prefix='/BJJ-evolucao/',misses=[];
const mime=f=>f.endsWith('.mjs')||f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.css')?'text/css':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.webmanifest')?'application/manifest+json':'application/octet-stream';
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://fixture').pathname;
 if(path==='/other-app/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<!doctype html><p>Outro projeto fictício</p>');}
 if(path==='/other-app/asset.txt'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('Outro projeto preservado');}
 const name=path===prefix?'index.html':path.startsWith(prefix)?path.slice(prefix.length):'';
 if(!allowed.has(name)){if(!path.endsWith('favicon.ico'))misses.push(path);res.writeHead(404);return res.end();}
 try{const bytes=await readFile(new URL('../'+name,import.meta.url));res.writeHead(200,{'Content-Type':mime(name),'Cache-Control':'no-store'});res.end(bytes);}catch{misses.push(path);res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,base=origin+prefix;
const profile=await mkdtemp(join(tmpdir(),'bjj-pages-subpath-'));let c;try{c=await (process.env.BROWSER==='webkit'?webkit:chromium).launchPersistentContext(profile,{headless:true,viewport:{width:390,height:844}});
 const p=c.pages()[0]||await c.newPage(),external=[],errors=[];
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))external.push(r.url());});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'/other-app/');await p.evaluate(async()=>{localStorage.setItem('other-project-fixture','preservar');const cache=await caches.open('other-project-subpath-fixture');const key=new URL('/other-app/asset.txt',location.href).href;await cache.put(key,new Response('Outro projeto preservado'));if((await (await cache.match(key)).text())!=='Outro projeto preservado')throw Error('fixture vizinha não gravada');});
 await p.goto(base);await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
 const scope=await p.evaluate(async()=>({scope:(await navigator.serviceWorker.getRegistration()).scope,script:navigator.serviceWorker.controller.scriptURL,keys:await caches.keys()}));
 assert.equal(scope.scope,base);assert.equal(scope.script,base+'sw.js');
 await p.locator('#settings-shortcut').click();await p.locator('#offline-packet-button').click();await p.waitForFunction(()=>document.querySelector('#offline-packet-result')?.getAttribute('aria-busy')==='false');
 assert.match(await p.locator('#offline-packet-result').innerText(),new RegExp(FILES.length+'/'+FILES.length));
 const cacheProof=await p.evaluate(async prefix=>{const names=(await caches.keys()).filter(x=>x.startsWith('bjj-evolucao-static-')&&x.includes('-gen-'));const urls=[];for(const n of names){const cache=await caches.open(n);urls.push(...(await cache.keys()).map(r=>r.url));}return {allScoped:urls.every(u=>u.startsWith(prefix)),count:urls.length,other:await (await caches.match(new URL('/other-app/asset.txt',location.href).href,{cacheName:'other-project-subpath-fixture'}))?.text(),allNames:await caches.keys(),otherLocal:localStorage.getItem('other-project-fixture')};},base);
 assert.ok(cacheProof.allScoped&&cacheProof.count>=FILES.length);assert.equal(cacheProof.other,'Outro projeto preservado');assert.equal(cacheProof.otherLocal,'preservar');
 await c.setOffline(true);await p.reload();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));assert.equal(p.url(),base);
 await p.locator('[data-tab="exercicios"]').click();await p.getByRole('link',{name:/Cartões de vocabulário/}).click();await p.waitForFunction(()=>document.querySelector('#position')?.textContent.includes('de 115'));assert.equal(p.url(),base+'flashcards.html');
 await p.getByRole('link',{name:'Voltar ao aplicativo'}).click();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await p.locator('[data-tab="exercicios"]').click();await p.getByRole('link',{name:/Regras e placar/}).click();await p.locator('h1').waitFor();await p.waitForFunction(()=>document.querySelector('#quiz-question')?.textContent.trim().length>10);assert.equal(p.url(),base+'regras.html');
 await p.goto(base);await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await p.getByRole('link',{name:/Conhecer por exemplo/}).first().click();await p.locator('h1').waitFor();await p.waitForFunction(()=>document.querySelector('#demo-metrics')?.textContent.includes('215'));assert.equal(p.url(),base+'demonstracao.html');
 await p.goto(base);await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await p.locator('#settings-shortcut').click();await p.getByRole('link',{name:'Privacidade e ajuda'}).click();await p.locator('h1').waitFor();assert.equal(p.url(),base+'privacidade.html');
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);assert.deepEqual(misses,[]);
 console.log('SUBPATH PAGES: escopo '+prefix+', '+FILES.length+'/'+FILES.length+' recursos, cold-start/flashcards/regras/demo/privacidade offline, cache/storage vizinhos preservados, sem 404 ou rede externa.');
 await c.close();
}finally{await c?.close();await rm(profile,{recursive:true,force:true});server.closeAllConnections?.();await new Promise(r=>server.close(r));}
