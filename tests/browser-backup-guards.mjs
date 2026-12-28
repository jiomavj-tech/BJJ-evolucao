import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
const key='calistenia_bjj_v1',backupKey='bjj_evolucao_ultimo_backup',restoreKey='bjj_evolucao_restauracao_pendente';
const seed={schema:1,profile:{name:'Auditoria sintética',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'original',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5}],workout:null};
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 await c.addInitScript(({seed,key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{seed,key});
 const p=await c.newPage(),stale=await c.newPage();p.on('dialog',d=>d.accept());stale.on('dialog',d=>d.accept());
 await p.goto('http://127.0.0.1:8765/');await stale.goto('http://127.0.0.1:8765/');
 await p.evaluate(async()=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=20;canvas.getContext('2d').fillRect(0,0,20,20);
   const photo=await new Promise(r=>canvas.toBlob(r,'image/jpeg'));
   await (await import('/media.mjs')).saveFrame('ex:flexao',1,photo,'2026-12-28');
 });
 const exportJson=async page=>{await page.locator('#settings-shortcut').click();const event=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar backup JSON',exact:true}).click();const file=await event;return {name:file.suggestedFilename(),data:JSON.parse(await readFile(await file.path(),'utf8'))};};
 const first=await exportJson(p);
 assert.equal(first.data.media['ex:flexao'][0],null);assert.match(first.data.media['ex:flexao'][1],/^data:image\/jpeg;base64,/);
 await p.evaluate(k=>localStorage.setItem(k,'2026-11-01'),backupKey);
 await p.locator('[data-tab="diario"]').click();await p.locator('#bjj-note').fill('Somente aba principal');await p.locator('#bjj-form button[type="submit"]').click();
 await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).history.length===2,key);
 const old=await exportJson(stale);assert.match(old.name,/emergencia/);assert.equal(old.data.history.length,1);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),backupKey),'2026-11-01');
 const actual=await p.evaluate(k=>localStorage.getItem(k),key);
 const putBroken=async()=>p.evaluate(()=>new Promise((resolve,reject)=>{
  const op=indexedDB.open('bjj-evolucao-midia',1);op.onsuccess=()=>{const db=op.result,t=db.transaction('fotos','readwrite');t.objectStore('fotos').put({frames:[new Blob(['corrompido'],{type:'image/jpeg'})],updated:'2026-12-28'},'ex:barra');t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error);};op.onerror=()=>reject(op.error);
 }));
 await putBroken();await p.locator('#settings-shortcut').click();await p.locator('[data-action="export"]').click();
 await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Backup completo não gerado'));
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),backupKey),'2026-11-01');
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),actual);
 await p.evaluate(async()=>{await (await import('/media.mjs')).removeFrame('ex:barra',0)});
 const preserved=await p.evaluate(async()=>await(await import('/media.mjs')).exportMedia());
 assert.deepEqual(preserved,first.data.media);
 // Diário IDB impede foto concorrente mesmo se o marcador local estiver vazio.
 await p.evaluate(async({key})=>{const m=await import('/media.mjs'),raw=localStorage.getItem(key);await m.stageRestore('photo-lock',{},'2026-12-28',raw,raw);},{key});
 const rejected=await stale.evaluate(async()=>{
  const m=await import('/media.mjs'),c=document.createElement('canvas');c.width=c.height=20;const blob=await new Promise(r=>c.toBlob(r,'image/jpeg'));
  const save=await m.saveFrame('ex:flexao',0,blob,'2026-12-28').then(()=>false,()=>true);
  const remove=await m.removeFrame('ex:flexao',1).then(()=>false,()=>true);
  return [save,remove];
 });assert.deepEqual(rejected,[true,true]);
 await p.evaluate(async()=>await(await import('/media.mjs')).settleRestore('photo-lock',false));
 assert.deepEqual(await p.evaluate(async()=>await(await import('/media.mjs')).exportMedia()),preserved);
 // Falha no commit do localStorage: arquivo e fotos anteriores permanecem.
 await p.evaluate(k=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return original.call(this,n,v)}},key);
 await p.locator('#settings-shortcut').click();
 const replacement={...first.data,history:[{...seed.history[0],id:'substituto'}],media:{}};
 await p.locator('#file-import').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(replacement))});
 await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Restauração não gravada'));
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),actual);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),restoreKey),null);
 assert.deepEqual(await p.evaluate(async()=>await(await import('/media.mjs')).exportMedia()),preserved);
 await p.locator('[data-tab="diario"]').click();await p.locator('#bjj-note').fill('Apenas memória após quota');await p.locator('#bjj-form button[type="submit"]').click();
 const q=await exportJson(p);assert.match(q.name,/emergencia/);assert.ok(q.data.history.some(s=>s.note==='Apenas memória após quota'));
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),actual);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),backupKey),'2026-11-01');
 await c.close();
 const invalid=await browser.newContext();
 const bad={...seed,workout:{index:0,completed:{0:'<img src=x onerror="window.bad=1">'},rest:60}};
 await invalid.addInitScript(({bad,key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(bad))},{bad,key});
 const page=await invalid.newPage();await page.goto('http://127.0.0.1:8765/');assert.match(await page.locator('#content').innerText(),/Proteção ativada/);
 await page.locator('[data-tab="plano"]').click();assert.equal(await page.evaluate(()=>Boolean(window.bad)),false);
 assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),bad);
 await invalid.close();
 console.log('Foto final única, backup stale/corrompido, journal, quota e sessão malformada preservados: OK');
}finally{await browser.close();}
