/* Cache estático local: sem rastreamento, sem APIs remotas. */
const CACHE='bjj-evolucao-static-v16';
const ASSETS=['./','./index.html','./privacidade.html','./flashcards.html','./flashcards.mjs','./flashcards-page.mjs','./styles.css','./app.mjs','./reports.mjs','./core.mjs','./evolution.mjs','./gamification.mjs','./visuals.mjs','./techniques.mjs','./bjj.mjs','./positions.mjs','./quick.mjs','./drawings.mjs','./media.mjs','./gameplan.mjs','./injuries.mjs','./schedule.mjs','./ics-utils.mjs','./charts.mjs','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png'];
self.addEventListener('install', event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(asset=>new Request(new URL(asset,self.registration.scope),{cache:'reload'})))));
});
self.addEventListener('activate', event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k.startsWith('bjj-evolucao-static-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event=>{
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
    if(url.pathname!==root&&url.pathname!==root+'index.html'&&url.pathname!==root+'privacidade.html'&&url.pathname!==root+'flashcards.html')return;
    // A versão do HTML e dos módulos deve ser a mesma durante toda a sessão.
    event.respondWith(caches.open(CACHE).then(cache=>cache.match(url.pathname.endsWith('/privacidade.html')?'./privacidade.html':url.pathname.endsWith('/flashcards.html')?'./flashcards.html':'./index.html')).then(cached=>cached||fetch(event.request)));
    return;
  }
  if(!ASSETS.some(asset=>new URL(asset,self.registration.scope).pathname===url.pathname))return;
  event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request,{ignoreSearch:true})).then(cached=>cached||fetch(event.request)));
});
