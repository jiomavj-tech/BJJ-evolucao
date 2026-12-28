import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const p=await c.newPage(),external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});
 const seed={schema:1,profile:{name:'Fixture offline',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});await p.locator('#settings-shortcut').click();
 // Only the synthetic test intentionally inserts/deletes cache data.
 const initial=await p.evaluate(async()=>{
  const version=document.querySelector('#settings-data')?.innerText.match(/Versão (\d+\.\d+)/)?.[1];if(!version)throw Error('versão não exibida');const names=await caches.keys(),name=names.find(k=>k.startsWith('bjj-evolucao-static-v'+version.replace('.','')+'-repair-')&&k.includes('-gen-'));if(!name)throw Error('geração não encontrada');
  const cache=await caches.open(name),keys=(await cache.keys()).map(r=>r.url).sort();const marker=keys.find(x=>x.endsWith('__bjj_complete_generation__'));const victim=keys.find(x=>x.endsWith('/charts.mjs'));
  if(!marker||!victim)throw Error('fixture incompleta');window.packetFixture={name,marker,victim,saved:await cache.match(victim),savedMarker:await cache.match(marker)};
  const other=await caches.open('other-app-packet-fixture');await other.put('/other-packet-fixture',new Response('preservar'));await other.put(victim,window.packetFixture.saved.clone());await other.put(marker,window.packetFixture.savedMarker.clone());
  return {name,keys,total:keys.length-1,raw:localStorage.getItem('calistenia_bjj_v1')};
 });
 const snapshot=()=>p.evaluate(async()=>{
  const f=window.packetFixture,names=(await caches.keys()).sort(),exists=await caches.has(f.name);
  const victim=exists?await caches.match(f.victim,{cacheName:f.name}):null,marker=exists?await caches.match(f.marker,{cacheName:f.name}):null;
  const other=await caches.match('/other-packet-fixture',{cacheName:'other-app-packet-fixture'});const decoy=await caches.match(f.victim,{cacheName:'other-app-packet-fixture'});const decoyMarker=await caches.match(f.marker,{cacheName:'other-app-packet-fixture'});
  return {names,exists,hasVictim:!!victim,victim:victim?await victim.text():null,marker:marker?await marker.text():null,other:other?await other.text():null,decoy:decoy?await decoy.text():null,decoyMarker:decoyMarker?await decoyMarker.text():null,raw:localStorage.getItem('calistenia_bjj_v1')};
 });
 const check=async(pattern)=>{const before=await snapshot();await p.locator('#offline-packet-button').click();await p.waitForFunction(()=>document.querySelector('#offline-packet-result')?.getAttribute('aria-busy')==='false');const text=await p.locator('#offline-packet-result').innerText();assert.match(text,pattern);assert.deepEqual(await snapshot(),before,'a consulta não deve alterar caches ou dados');return text;};
 let txt=await check(/Pacote conferido/);assert.ok(txt.includes(initial.total+'/'+initial.total));
 const mismatch=await p.evaluate(async()=>await (await import('./offline-packet.mjs')).offlinePacketStatus('99.9'));assert.equal(mismatch.status,'unknown');
 await c.setOffline(true);
 await p.evaluate(async()=>{const f=window.packetFixture;await (await caches.open(f.name)).delete(f.victim);});
 txt=await check(/Pacote não comprovado/);assert.ok(txt.includes((initial.total-1)+'/'+initial.total));
 await p.evaluate(async()=>{const f=window.packetFixture;await (await caches.open(f.name)).put(f.victim,new Response('conteúdo falso',{headers:{'Content-Type':'text/javascript'}}));});
 txt=await check(/Pacote não comprovado/);assert.ok(txt.includes((initial.total-1)+'/'+initial.total));
 await p.evaluate(async()=>{const f=window.packetFixture;await (await caches.open(f.name)).put(f.victim,f.saved.clone());});
 txt=await check(/Pacote conferido/);assert.ok(txt.includes(initial.total+'/'+initial.total));
 await p.evaluate(async()=>{const f=window.packetFixture;await (await caches.open(f.name)).delete(f.marker);});
 txt=await check(/Pacote não comprovado/);assert.ok(txt.includes('0/'+initial.total));
 await p.evaluate(async()=>{const f=window.packetFixture;await caches.delete(f.name);});
 txt=await check(/Pacote não comprovado/);assert.ok(txt.includes('0/'+initial.total));
 const final=await snapshot();assert.equal(final.exists,false);assert.equal(final.other,'preservar');assert.equal(final.raw,initial.raw);assert.deepEqual(external,[]);
 console.log('Diagnóstico offline somente leitura: '+initial.total+'/'+initial.total+', faltante/corrompido/marcador ausente/geração removida, versão divergente desconhecida, sem reparo ou alteração de dados/cache.');
 await c.close();
}finally{await browser.close();}
