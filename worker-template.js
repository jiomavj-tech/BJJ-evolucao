/** Worker gerado da PWA BJJ Evolução; não editar sw.js manualmente.
 * Build e SHA-256 fixos; CacheStorage não oferece rename/commit.
 * Uma geração só é elegível após marcador de conjunto integral verificado.
 */
const BUILD='__BUILD__';
const MANIFEST=__MANIFEST__;
const FILES=Object.keys(MANIFEST);
const PREFIX='bjj-evolucao-static-'+BUILD+'-gen-';
const key=p=>new URL(p,self.registration.scope).href;
const MARKER=key('__bjj_complete_generation__');
const MARKER_TEXT=JSON.stringify({build:BUILD,manifest:MANIFEST});
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function authentic(response,path,manifest=MANIFEST){
 if(!response?.ok)return false;
 const mime=(response.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase();
 const expected=path.endsWith('.mjs')?['text/javascript','application/javascript']:path.endsWith('.html')?['text/html']:path.endsWith('.css')?['text/css']:path.endsWith('.png')?['image/png']:path.endsWith('.webp')?['image/webp']:path.endsWith('.webmanifest')?['application/manifest+json','application/json']:[];
 if(!expected.includes(mime))return false;
 try{return hex(await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer()))===manifest[path];}catch{return false;}
}
async function inspect(name,verifyContent=false){
 try{
  if(!await caches.has(name))return null;
  const cache=await caches.open(name),marker=await cache.match(MARKER);
  if(!marker||await marker.text()!==MARKER_TEXT)return null;
  const actual=new Set((await cache.keys()).map(r=>r.url));
  if(FILES.some(p=>!actual.has(key(p))))return null;
  if(verifyContent&&!(await Promise.all(FILES.map(async p=>authentic(await cache.match(key(p)),p)))).every(Boolean))return null;
  return await caches.has(name)?{name,cache}:null;
 }catch{return null;}
}
async function findReady(verifyContent=false){
 for(const name of (await caches.keys()).filter(k=>k.startsWith(PREFIX)).sort().reverse()){
  const found=await inspect(name,verifyContent);if(found)return found;
 }
 return null;
}
// Retenção estritamente conservadora: apenas geração própria, marcada, com falta
// comprovada de um asset, depois de confirmar uma substituta íntegra.
// Não apagar outra versão, geração íntegra, geração sem marcador (pode estar
// em preparação noutra instância), ou resultado de inspeção ambíguo/erro.
async function pruneIncompleteOwned(keep){
 try{
  for(const name of (await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==keep.name)){
   if(!await caches.has(name))continue;
   const cache=await caches.open(name),marker=await cache.match(MARKER);
   if(!marker||await marker.text()!==MARKER_TEXT)continue;
   const actual=new Set((await cache.keys()).map(r=>r.url));
   if(!FILES.some(p=>!actual.has(key(p))))continue;
   if(!await inspect(keep.name,true))return;
   await caches.delete(name);
  }
 }catch{/* Sem limpeza se houver dúvida ou erro de armazenamento. */}
}
// Retenção: somente gerações antigas próprias, integralmente verificadas e
// marcadas neste escopo. Uma predecessora válida permanece. Sem remover caches
// legados sem marcador, gerações ambíguas, fotos/IDB/LocalStorage ou outros apps.
const HISTORICAL=/^bjj-evolucao-static-(v\d+-repair-[a-f0-9]{24})-gen-(\d{15})-[a-f0-9]{32}$/;
async function inspectHistorical(name){
 try{
  const m=HISTORICAL.exec(name);if(!m||name.startsWith(PREFIX)||!await caches.has(name))return null;
  const cache=await caches.open(name),marker=await cache.match(MARKER);if(!marker)return null;
  const metadata=await marker.json();if(metadata?.build!==m[1]||!metadata.manifest||typeof metadata.manifest!=='object'||Array.isArray(metadata.manifest))return null;
  const entries=Object.entries(metadata.manifest),scope=new URL(self.registration.scope);
  if(entries.length<2||entries.length>100||!Object.hasOwn(metadata.manifest,'index.html')||!Object.hasOwn(metadata.manifest,'app.mjs'))return null;
  if(entries.some(([path,hash])=>!/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(html|mjs|css|png|webp|webmanifest)$/.test(path)||!(/^[a-f0-9]{64}$/.test(hash))||!key(path).startsWith(scope.href)))return null;
  const actual=new Set((await cache.keys()).map(r=>r.url));
  if(entries.some(([p])=>!actual.has(key(p))))return null;
  if(!(await Promise.all(entries.map(async([p])=>authentic(await cache.match(key(p)),p,metadata.manifest)))).every(Boolean))return null;
  return await caches.has(name)?{name,stamp:m[2]}:null;
 }catch{return null;}
}
async function pruneHistorical(current){
 try{
  if(!current||!await inspect(current.name,true))return;
  const names=(await caches.keys()).filter(k=>HISTORICAL.test(k)&&!k.startsWith(PREFIX));
  const valid=[];for(const name of names){const old=await inspectHistorical(name);if(old)valid.push(old);}
  valid.sort((a,b)=>b.stamp.localeCompare(a.stamp)||b.name.localeCompare(a.name));
  const keep=valid.shift();if(!keep)return;
  for(const old of valid){
   if(!await inspect(current.name,true)||!await inspectHistorical(keep.name))return;
   if(await inspectHistorical(old.name))await caches.delete(old.name);
  }
 }catch{/* Sem remoção quando falta prova de integridade. */}
}
let pendingRepair=null;
function repair(){
 if(pendingRepair)return pendingRepair;
 pendingRepair=(async()=>{
  const existing=await findReady(true);if(existing)return existing;
  const name=PREFIX+String(Date.now()).padStart(15,'0')+'-'+hex(crypto.getRandomValues(new Uint8Array(16)));
  try{
   const cache=await caches.open(name);
   // Não disponibilizar nada antes de baixar e verificar o conjunto completo.
   const downloaded=await Promise.all(FILES.map(async p=>{
    const response=await fetch(new Request(key(p),{cache:'reload',redirect:'error',credentials:'same-origin'}));
    if(!await authentic(response,p))throw Error('Arquivo incompatível com este build: '+p);
    return [p,response];
   }));
   for(const [p,response] of downloaded)await cache.put(key(p),response);
   // O marcador é escrito SOMENTE após todas as entradas; o consumidor valida presença/hash.
   await cache.put(MARKER,new Response(MARKER_TEXT,{headers:{'Content-Type':'application/json'}}));
   const complete=await inspect(name,true);
   if(!complete)throw Error('Cache removido ou incompleto durante preparação');
   await pruneIncompleteOwned(complete);
   return complete;
  }catch(error){
   // Apenas esta geração descartável, nunca outro cache, versão ou armazenamento.
   await caches.delete(name).catch(()=>{});throw error;
  }
 })().finally(()=>{pendingRepair=null;});
 return pendingRepair;
}
async function getReady(verifyAll=false){return (await findReady(verifyAll))||repair();}
self.addEventListener('install',event=>event.waitUntil(getReady(true)));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim().then(async()=>{try{await pruneHistorical(await findReady(true));}catch{}})));
// Ativação conserva uma predecessora verificada; a poda não toca caches sem prova.
const unavailable=()=>new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BJJ Evolução: arquivos indisponíveis</title><main style="font:1rem system-ui;max-width:35rem;margin:3rem auto;padding:1rem"><h1>Arquivos do aplicativo indisponíveis</h1><p>Os arquivos de funcionamento offline precisam ser recuperados. Esta tela não apagou seu histórico nem suas fotos. Conecte-se à internet, feche todas as abas do BJJ e reabra. Não limpe dados do navegador.</p><a href="./">Tentar novamente</a></main></html>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}});
async function serve(path,navigate){
 try{
  let ready=await getReady(navigate),response=await ready.cache.match(key(path));
  if(!await authentic(response,path)){
   // Uma exclusão/corrupção pode ocorrer entre inspeção e uso.
   ready=await repair();response=await ready.cache.match(key(path));
  }
  if(!await authentic(response,path))throw Error('Conteúdo não verificado');
  return response;
 }catch{return navigate?unavailable():new Response('',{status:503,headers:{'Cache-Control':'no-store'}});}
}
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 if(url.origin==='https://exercise-dataset.com'&&url.pathname.startsWith('/images/flat/')){
  event.respondWith(caches.open('calistenia-bjj-licensed-images-v03').then(cache=>cache.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
   if(response.ok||response.type==='opaque')cache.put(event.request,response.clone()).catch(()=>{});
   return response;
  }))));return;
 }
 if(url.origin!==self.location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 if(event.request.mode==='navigate'){
  const root=new URL(self.registration.scope).pathname;
  // Somente páginas HTML listadas no manifesto verificado, além do alias da raiz.
  const path=url.pathname===root?'index.html':FILES.find(p=>p.endsWith('.html')&&new URL(key(p)).pathname===url.pathname);
  if(path)event.respondWith(serve(path,true));
  return;
 }
 const path=FILES.find(p=>new URL(key(p)).pathname===url.pathname);
 if(path)event.respondWith(serve(path,false));
});

// Consulta explícita de integridade, somente leitura. caches.match(cacheName)
// não cria caches ausentes; não chama repair, prune, open, put ou delete.
async function describeOfflinePacket(){
 try{
  if(!crypto?.subtle)return {status:'unknown',build:BUILD,total:FILES.length,verified:null};
  let best=0;
  for(const name of (await caches.keys()).filter(k=>k.startsWith(PREFIX)).sort().reverse()){
   const marker=await caches.match(MARKER,{cacheName:name});
   if(!marker||await marker.text()!==MARKER_TEXT)continue;
   const proof=await Promise.all(FILES.map(async path=>authentic(await caches.match(key(path),{cacheName:name}),path)));
   if(!await caches.has(name))continue;
   const markerAfter=await caches.match(MARKER,{cacheName:name});if(!markerAfter||await markerAfter.text()!==MARKER_TEXT)continue;
   const count=proof.filter(Boolean).length;best=Math.max(best,count);
   if(count===FILES.length)return {status:'verified',build:BUILD,total:FILES.length,verified:count};
  }
  return {status:'not-verified',build:BUILD,total:FILES.length,verified:best};
 }catch{return {status:'unknown',build:BUILD,total:FILES.length,verified:null};}
}
self.addEventListener('message',event=>{
 if(event.data?.type!=='BJJ_OFFLINE_PACKET_STATUS'||!event.ports?.[0])return;
 let sourceURL;try{sourceURL=new URL(event.source.url);}catch{return;}
 if(sourceURL.origin!==self.location.origin||!sourceURL.href.startsWith(self.registration.scope))return;
 event.waitUntil(describeOfflinePacket().then(result=>event.ports[0].postMessage(result)).catch(()=>{}));
});
