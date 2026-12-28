import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
const root='http://127.0.0.1:8765/';
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,serviceWorkers:'block'});
 const hits=[],external=[];
 await c.route('https://exercise-dataset.com/**',async route=>{hits.push(route.request().url());await route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+c7uoAAAAASUVORK5CYII=','base64')});});
 await c.route('https://csp-probe.invalid/**',route=>{external.push(route.request().url());return route.abort();});
 await c.addInitScript(()=>{window.cspViolations=[];document.addEventListener('securitypolicyviolation',e=>window.cspViolations.push({directive:e.effectiveDirective,blocked:e.blockedURI}));});
 const p=await c.newPage();
 await p.goto(root);await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
 for(const screen of ['plano','diario','evolucao','inicio','exercicios']){
  await p.locator('[data-tab="'+screen+'"]').click();await p.waitForTimeout(100);
 }
 await p.locator('[data-action="libMode"][data-mode="tecnicas"]').click();await p.locator('#tech-list button[data-action="techView"]').first().click();await p.locator('[data-action="techBack"]').click();
 await p.locator('[data-action="libMode"][data-mode="exercicios"]').click();await p.locator('[data-action="exercise"][data-id="bird-dog"]').click();
 assert.equal(hits.length,0);await p.locator('[data-action="loadExternalImages"]').click();await p.locator('[data-external-gallery]').scrollIntoViewIfNeeded();await p.waitForFunction(()=>Array.from(document.querySelectorAll('[data-external-gallery] img[src]')).length===2);
 for(let i=0;i<30&&hits.length<2;i++)await p.waitForTimeout(100);assert.equal(hits.length,2);
 await p.locator('#settings-shortcut').click();
 const dlPromise=p.waitForEvent('download');await p.locator('[data-action="export"]').click();const dl=await dlPromise;assert.match(dl.suggestedFilename(),/\.json$/);
 await p.waitForTimeout(150);assert.deepEqual(await p.evaluate(()=>window.cspViolations),[],'nenhuma violação no uso normal');
 for(const route of ['privacidade.html','regras.html','flashcards.html','demonstracao.html']){
  await p.goto(root+route);await p.waitForTimeout(200);assert.ok(await p.locator('h1').isVisible());assert.deepEqual(await p.evaluate(()=>window.cspViolations),[],'violação na página '+route);
 }
 // Os probes não transmitem dados e a rota inválida é interceptada localmente.
 // Se houver regressão, nenhum probe poderá sair da rede do teste.
 for(const route of ['', 'demonstracao.html','regras.html','flashcards.html','privacidade.html']){
  await p.goto(root+route);
  await p.evaluate(async()=>{
   window.unexpectedCode=false;
   const inline=document.createElement('script');inline.textContent='window.unexpectedCode=true';document.head.append(inline);
   const remote=document.createElement('script');remote.src='https://csp-probe.invalid/script.js';document.head.append(remote);
   const img=new Image();img.src='https://csp-probe.invalid/image.png';document.body.append(img);
   try{await fetch('https://csp-probe.invalid/data');}catch{}
  });
  await p.waitForFunction(()=>window.cspViolations.length>=4);
  const result=await p.evaluate(()=>({ran:window.unexpectedCode,violations:window.cspViolations}));
  assert.equal(result.ran,false);for(const directive of ['script-src-elem','img-src','connect-src'])assert.ok(result.violations.some(v=>v.directive===directive||(directive==='script-src-elem'&&v.directive==='script-src')),'diretiva '+directive+' em '+route);
  assert.deepEqual(external,[]);
 }
 await c.close();
 const offline=await browser.newContext();await offline.addInitScript(()=>{window.cspViolations=[];document.addEventListener('securitypolicyviolation',e=>window.cspViolations.push(e.effectiveDirective));});
 const q=await offline.newPage();await q.goto(root);await q.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});await offline.setOffline(true);await q.reload();
 await q.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));assert.deepEqual(await q.evaluate(()=>window.cspViolations),[]);
 for(const route of ['demonstracao.html','regras.html','flashcards.html','privacidade.html']){
  await q.goto(root+route);await q.locator('h1').waitFor();assert.deepEqual(await q.evaluate(()=>window.cspViolations),[]);
 }
 await offline.close();console.log('CSP: uso normal 5 páginas sem violações; 20 probes bloqueados antes da rede; RepDB opt-in e offline preservados.');
}finally{await browser.close();}
