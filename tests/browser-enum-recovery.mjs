import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';import {mkdtemp,rm,readFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
const isWebKit=process.env.BROWSER==='webkit';let b=null,c,dir=null;
if(isWebKit){dir=await mkdtemp(join(tmpdir(),'bjj-enum-probe-'));c=await webkit.launchPersistentContext(dir,{headless:true,viewport:{width:390,height:844},acceptDownloads:true});}
else{b=await chromium.launch({headless:true});c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});}
const slot={id:'s1',kind:'bjj',start:'07:00',end:'08:00',days:[1]},plan={id:'p1',name:'Fixture',start:'2026-12-01',end:'2026-12-31',length:'mes',slots:[slot],log:{}};
const seed={schema:1,profile:{name:'Fixture válida',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'keep1',type:'bjj',date:'2026-12-01',duration:30,note:'Registros fictícios a preservar'}],workout:null,plan,injuries:[]};
const injury={id:'i1',area:'__proto__',side:'constructor',start:'2026-12-01',pain:5,note:'Fixture, não diagnóstico'};
const badArea={...seed,injuries:[injury]},badReason={...seed,plan:{...plan,log:{'2026-12-07|s1':{s:'nao',r:'constructor'}}}};
try{
 const p=await c.newPage(),errors=[],dialogs=[],external=[];let allow=false,downloads=0;p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{dialogs.push(d.message());if(allow)await d.accept();else await d.dismiss();});p.on('download',()=>downloads++);p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));if(!localStorage.getItem('bjj_evolucao_ultimo_backup'))localStorage.setItem('bjj_evolucao_ultimo_backup','2026-11-01');},seed);
 await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
 await p.evaluate(async()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=24;canvas.getContext('2d').fillRect(0,0,24,24);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));await new Promise((res,rej)=>{const q=indexedDB.open('bjj-evolucao-midia',1);q.onupgradeneeded=()=>q.result.createObjectStore('fotos');q.onsuccess=()=>{const db=q.result,t=db.transaction('fotos','readwrite');t.objectStore('fotos').put({frames:[blob,null],updated:'2026-12-28'},'ex:flexao');t.oncomplete=()=>{db.close();res();};t.onabort=t.onerror=()=>{db.close();rej(t.error);};};q.onerror=()=>rej(q.error);});});
 await p.reload();await c.setOffline(true);await p.locator('#settings-shortcut').click();
 const snapshot=()=>p.evaluate(async()=>({raw:localStorage.getItem('calistenia_bjj_v1'),marker:localStorage.getItem('bjj_evolucao_ultimo_backup'),photos:await (await import('./media.mjs')).exportMedia()}));
 const prior=await snapshot();
 for(const [index,data] of [badArea,badReason].entries()){
  await p.evaluate(()=>{document.getElementById('toast').textContent='';});await p.locator('#file-import').setInputFiles({name:'invalid-'+index+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...data,media:{}}))});
  await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Backup incompatível ou inválido'));assert.equal(dialogs.length,0);assert.deepEqual(await snapshot(),prior);
 }
 // Simulate an old browser profile whose validator had accepted inherited names.
 const raw='\n  '+JSON.stringify({...badReason,injuries:[injury]})+' \n';
 await p.evaluate(raw=>localStorage.setItem('calistenia_bjj_v1',raw),raw);await p.reload();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Informação local não reconhecida'));
 assert.match(await p.locator('#content').innerText(),/área\/lado de lesão.*motivo do plano/s);
 await p.locator('[data-tab="plano"]').click();assert.match(await p.locator('#content').innerText(),/Plano anterior protegido/);assert.equal(await p.locator('[data-action="startWorkout"]').count(),0);
 await p.locator('[data-tab="evolucao"]').click();await p.locator('[data-action="navigate"][data-to="lesoes"]').first().click();assert.match(await p.locator('#content').innerText(),/Lesões anteriores protegidas/);
 await p.locator('#settings-shortcut').click();
 const save=p.locator('#profile-form button[type="submit"]');await p.locator('#profile-form input[name="name"]').fill('Tentativa de gravar');await save.click();await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('gravação bloqueada'));assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),raw);
 const expected=await snapshot();assert.equal(expected.raw,raw);assert.deepEqual(expected.photos,prior.photos);assert.equal(expected.marker,prior.marker);
 await p.evaluate(()=>{window.rawIDB=0;window.rawWrites=0;const tx=IDBDatabase.prototype.transaction,set=Storage.prototype.setItem;window.rawTxOriginal=tx;window.rawSetOriginal=set;IDBDatabase.prototype.transaction=function(...a){window.rawIDB++;return tx.apply(this,a);};Storage.prototype.setItem=function(...a){window.rawWrites++;return set.apply(this,a);};});
 const button=p.locator('[data-action="downloadRawRecovery"]').first();await button.click();for(let i=0;i<30&&dialogs.length<1;i++)await p.waitForTimeout(100);assert.match(dialogs[0],/não.*backup validado/);assert.equal(downloads,0);
 allow=true;const promise=p.waitForEvent('download');await button.click();const dl=await promise;assert.match(dl.suggestedFilename(),/recuperacao-bruta-nao-restaurar.*\.txt/);assert.deepEqual(await readFile(await dl.path()),Buffer.from(raw,'utf8'));assert.equal(downloads,1);
 await p.evaluate(()=>{window.originalCreate=URL.createObjectURL;URL.createObjectURL=()=>{throw Error('falha sintética');};});await button.click();await p.waitForFunction(()=>document.querySelector('#toast')?.innerText.includes('Não foi possível baixar o texto bruto'));assert.equal(downloads,1);
 assert.deepEqual(await p.evaluate(()=>({idb:window.rawIDB,writes:window.rawWrites})),{idb:0,writes:0});
 await p.evaluate(()=>{URL.createObjectURL=window.originalCreate;IDBDatabase.prototype.transaction=window.rawTxOriginal;Storage.prototype.setItem=window.rawSetOriginal;});
 assert.deepEqual(await snapshot(),expected);await p.reload();await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Informação local não reconhecida'));assert.deepEqual(await snapshot(),expected);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('ENUMS PROTEGIDOS: import área/lado/motivo herdado rejeitado antes de confirmação; legado bruto preservado ao recarregar, plano/lesão desconhecidos sem inferência; cópia .txt exata, cancelar/erro, zero escrita/IDB e foto/marcador intactos.');
 await c.close();c=null;
}finally{if(c)await c.close();if(b)await b.close();if(dir)await rm(dir,{recursive:true,force:true});}
