import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
const url='http://127.0.0.1:8765/';
try{
 const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 const hits=[];
 await c.route('https://exercise-dataset.com/**',async route=>{hits.push({url:route.request().url(),headers:route.request().headers()});await route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+c7uoAAAAASUVORK5CYII=','base64')});});
 const p=await c.newPage();await p.goto(url);await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));
 await p.locator('[data-tab="exercicios"]').click();await p.locator('[data-action="libMode"][data-mode="exercicios"]').click();
 await p.locator('[data-action="exercise"][data-id="bird-dog"]').click();
 await p.locator('figure.illu svg.illu-svg').waitFor();await p.locator('.rep-more summary').click();await p.waitForFunction(()=>Array.from(document.querySelectorAll('.rep-more img')).filter(i=>i.complete&&i.naturalWidth>0).length===2);
 await p.waitForTimeout(250);assert.equal(hits.length,0,'nenhuma requisição ao servidor de imagens');
 await c.close();
 const offline=await browser.newContext({viewport:{width:390,height:844}}),q=await offline.newPage();await q.goto(url);await q.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await q.locator('#settings-shortcut').click();await offline.setOffline(true);await q.getByRole('link',{name:'Privacidade e ajuda'}).click();await q.getByRole('heading',{name:'Privacidade e ajuda'}).waitFor();
 assert.match(await q.locator('main').innerText(),/não é criptografado/);assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await q.getByRole('link',{name:'Voltar ao aplicativo'}).click();await q.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));await offline.close();
 console.log('Privacidade: animação e 2 ilustrações RepDB locais, 0 requisições externas; página de ajuda e retorno offline aprovados.');
}finally{await browser.close();}
