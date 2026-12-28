import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import { chromium } from 'playwright';
import {generateWorker} from '../scripts/generate-worker.mjs';

const swPath='sw.js', indexPath='index.html';
const [originalSw,originalHtml]=await Promise.all([readFile(swPath,'utf8'),readFile(indexPath,'utf8')]);
const browser=await chromium.launch({headless:true});
async function until(predicate,label){const end=Date.now()+30000;while(Date.now()<end){if(await predicate())return;await new Promise(r=>setTimeout(r,100));}throw new Error('Timeout: '+label);}
try {
 const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 const seed={schema:1,profile:{name:'Teste isolado',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'demo',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,title:'Aula sintética'}],workout:null};
 await context.addInitScript(seed=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(seed));},seed);
 let page=await context.newPage();
 page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:8765/');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 // Foto gerada localmente no próprio teste; nenhuma imagem privada.
 await page.evaluate(async()=>{
   const c=document.createElement('canvas');c.width=c.height=20;c.getContext('2d').fillRect(0,0,20,20);
   const photo=await new Promise(r=>c.toBlob(r,'image/jpeg'));
   const m=await import('/media.mjs');
   await Promise.all([m.saveFrame('ex:flexao',0,photo,'2026-11-17'),m.saveFrame('ex:flexao',1,photo,'2026-11-17')]);
 });
 await page.locator('#settings-shortcut').click();
 const dl=page.waitForEvent('download');
 await page.locator('[data-action="export"]').click();
 const file=await dl;
 const backup=JSON.parse(await readFile(await file.path(),'utf8'));
 assert.equal(backup.history[0].id,'demo');
 assert.match(backup.media['ex:flexao'][0],/^data:image\/jpeg;base64,/);
 assert.match(backup.media['ex:flexao'][1],/^data:image\/jpeg;base64,/);
 assert.ok(await page.evaluate(()=>localStorage.getItem('bjj_evolucao_ultimo_backup')));
 const summary=await page.evaluate(()=>JSON.parse(localStorage.getItem('bjj_evolucao_ultimo_backup_resumo')));
 assert.deepEqual([summary.treinos,summary.fotos],[1,2]);
 // Um backup antigo sem campo media não remove as fotos atuais.
 const {media,...oldBackup}=backup;
 await page.locator('#file-import').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(oldBackup))});
 await page.waitForFunction(()=>document.querySelector('#toast').innerText.includes('Fotos locais preservadas'));
 const photoCount=async()=>page.evaluate(async()=>Object.keys(await (await import('/media.mjs')).exportMedia()).length);
 assert.equal(await photoCount(),1);
 // Backup íntegro substitui de forma transacional: dados e foto de outro ID.
 const replace={...backup,media:{'pos:montada':media['ex:flexao']}};
 await page.locator('#settings-shortcut').click();
 await page.locator('#file-import').setInputFiles({name:'restaurar.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(replace))});
 await page.waitForFunction(()=>document.querySelector('#toast').innerText.includes('com 1 itens de fotos'));
 assert.equal(await photoCount(),1);
 assert.equal(await page.evaluate(async()=>Object.keys(await (await import('/media.mjs')).exportMedia())[0]),'pos:montada');
 // Simule a próxima atualização, com arquivos diferentes servidos pela mesma origem.
 await page.locator('[data-tab="diario"]').click();
 await page.locator('#bjj-note').fill('Rascunho que não pode sumir');
 await writeFile(indexPath,originalHtml.replace('</head>','<meta name="test-release" content="next"></head>'));
 const next=await generateWorker('.');await writeFile(swPath,next.source);
 const networkNext=await page.request.get('http://127.0.0.1:8765/sw.js');assert.ok((await networkNext.text()).includes(next.build));
 const htmlNext=await page.request.get('http://127.0.0.1:8765/index.html');assert.ok((await htmlNext.text()).includes('test-release'));
 await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
 await until(()=>page.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting),'worker instalado em espera');
 assert.equal(await page.locator('#bjj-note').inputValue(),'Rascunho que não pode sumir');
 assert.equal(await page.locator('meta[name="test-release"]').count(),0);
 const before=await page.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
 const diagnostic=await page.evaluate(async()=>{const keys=await caches.keys();const detail=[];for(const k of keys){if(k.startsWith('bjj-evolucao-static-')){const c=await caches.open(k);const urls=(await c.keys()).map(x=>x.url).slice(0,4);const r=await c.match(new URL('/index.html',location.origin).href);detail.push({key:k,urls,marker:(await r?.text())?.includes('test-release')});}}const reg=await navigator.serviceWorker.getRegistration();return {keys,detail,waiting:reg?.waiting?.state,active:reg?.active?.state};});
 console.log('Update caches:',JSON.stringify(diagnostic));
 assert.ok(diagnostic.detail.some(d=>d.key.startsWith('bjj-evolucao-static-'+next.build+'-gen-')&&d.marker), 'worker em espera deve ter HTML novo');
 await page.close();
 // Dê tempo ao worker para ativar sem nenhum cliente antigo.
 await new Promise(r=>setTimeout(r,1500));
 page=await context.newPage();
 await page.goto('http://127.0.0.1:8765/');
 // A primeira navegação pode chegar antes da ativação; recarregue após claim.
 await until(()=>page.evaluate(async pre=>!!navigator.serviceWorker.controller&&!(await navigator.serviceWorker.getRegistration())?.waiting&&(await caches.keys()).some(k=>k.startsWith(pre)), 'bjj-evolucao-static-'+next.build+'-gen-'),'worker novo ativo');
 await page.reload();
 console.log('Caches após ativação:', await page.evaluate(()=>caches.keys()));
 await page.waitForFunction(()=>!!document.querySelector('meta[name="test-release"]'));
 await context.setOffline(true);
 await page.reload();
 assert.equal(await page.locator('meta[name="test-release"]').count(),1);
 assert.equal(await page.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),before);
 assert.equal(await photoCount(),1);
 console.log('Backup, restauração legada/atual, atualização em espera e cold-start offline: OK');
 await context.close();
} finally {
 await Promise.all([writeFile(swPath,originalSw),writeFile(indexPath,originalHtml)]);
 await browser.close();
}
