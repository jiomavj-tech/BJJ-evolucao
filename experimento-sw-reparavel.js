/** EXPERIMENTO isolado: nunca carregado pela PWA de produção.
 * Build e SHA-256 fixos; CacheStorage não oferece rename/commit.
 * Uma geração só é elegível após marcador de conjunto integral verificado.
 */
const BUILD='v12-repair-proof';
const MANIFEST={
  "index.html": "f2d7c637b1895fb0e5c75c7808b31aa57337df24ef45fef50fa33b6abef8d473",
  "styles.css": "9a8489303f4cd8716737b237a7fb999483bb0043dfc1dfd123536d68a3fdcabb",
  "app.mjs": "f049d8622c63724b32311c09855418c0c333346b3a05ccf9ed617a9b72711fad",
  "reports.mjs": "5fbd2e1f42380d2b07f4747484c9cf14d76c21788d80908af9c6b2c447de6bfa",
  "core.mjs": "57342e9190db42737dce6e33a7ed4978d93b01ba6b54e88aa56404d6a6edd695",
  "evolution.mjs": "b476e62b6c9307c9ef11abe2e2746567f4e15ff205bbccaa9ab92070f53a0a82",
  "gamification.mjs": "be142f763d5b99f38207a4811e6d4716699afa88ebf9520ce4bb07ff0d196d6c",
  "visuals.mjs": "18a02fef673328d535f54979d005971423d9985266dd4201ac6b0406ca38d84f",
  "techniques.mjs": "e403f0e910c576e068414f4f2b44cce2486af0b9d4ae432fff2d4c7c7ce8b24c",
  "bjj.mjs": "4f6319cfd673d30d12b3be4d5d3e74af675ecd7f21e6719f1fd87f9204373015",
  "positions.mjs": "4cdff66e4ecbe939394c190901c2d25f20038c73e8493680505fb0ce526115de",
  "quick.mjs": "71349bc0b4c5e6ecd9bae4bc2d67601ba51ac3f9e19f71719550dc91b13f4638",
  "drawings.mjs": "e7a3ce3070bae4729ae7f01199f44c415bea3cc2b4782c7013713b4d7b8a6e73",
  "media.mjs": "a0d5f0fc8e650af43d546cde5d5398c6f08465de6be366ed72caeb2ca2821fa6",
  "gameplan.mjs": "50e65dc57211dd2969d1174262743ebcc7d5fdd5b39c42f3ee071444fd31777f",
  "injuries.mjs": "0d3614bbf51e56dd0800a71d5334dfa81adb7839ce81db0b56e707ac509f19a9",
  "schedule.mjs": "8d96d0494db7fb770d8defe12c6443127b8a217dd76d1cd5a3164dea65482652",
  "ics-utils.mjs": "8c57ce18a1de729ef4b8d9697738347a8412691ad67f201d586fbc671b6a06d0",
  "charts.mjs": "16214fad4f0d99da81b01d93f4dcf13af3191633da388ec34cd3182e0a0ed6ca",
  "manifest.webmanifest": "dc03dd1426cad019f67ad3478fbb1abc44cadde22cd391a4470addce8fdeb1b7",
  "assets/icon-192.png": "94ab62e032a396113058e3402fc08291935339d6b68500dd45e61168c5b9298a",
  "assets/icon-512.png": "3969447cbd5eaf87e6b52d90cfeda73244f8116934abee1b203f87b02b92bd0e"
};
const FILES=Object.keys(MANIFEST);
const PREFIX='bjj-evolucao-static-'+BUILD+'-gen-';
const key=p=>new URL(p,self.registration.scope).href;
const MARKER=key('__bjj_complete_generation__');
const MARKER_TEXT=JSON.stringify({build:BUILD,manifest:MANIFEST});
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function authentic(response,path){
 if(!response?.ok)return false;
 try{return hex(await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer()))===MANIFEST[path];}catch{return false;}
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
let pendingRepair=null;
function repair(){
 if(pendingRepair)return pendingRepair;
 pendingRepair=(async()=>{
  const existing=await findReady(true);if(existing)return existing;
  const name=PREFIX+String(Date.now()).padStart(15,'0')+'-'+crypto.randomUUID();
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
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// Deliberadamente não elimina versões/gerações anteriores; política de retenção futura separada.
const unavailable=()=>new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BJJ Evolução: arquivos indisponíveis</title><main style="font:1rem system-ui;max-width:35rem;margin:3rem auto;padding:1rem"><h1>Arquivos do aplicativo indisponíveis</h1><p>Os arquivos de funcionamento offline precisam ser recuperados. Esta tela não apagou seu histórico nem suas fotos. Conecte-se à internet e tente novamente. Não limpe dados do navegador.</p><a href="./">Tentar novamente</a></main></html>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}});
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
  if(url.pathname===root||url.pathname===root+'index.html')event.respondWith(serve('index.html',true));
  return;
 }
 const path=FILES.find(p=>new URL(key(p)).pathname===url.pathname);
 if(path)event.respondWith(serve(path,false));
});
