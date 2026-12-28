import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
const isWebKit=process.env.BROWSER==='webkit';let b=null,c,dir=null;
if(isWebKit){dir=await mkdtemp(join(tmpdir(),'bjj-check-backup-'));c=await webkit.launchPersistentContext(dir,{headless:true,viewport:{width:390,height:844}});}
else{b=await chromium.launch({headless:true});c=await b.newContext({viewport:{width:390,height:844}});}
const seed={schema:1,profile:{name:'Dados locais fictícios',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'fixture1',type:'bjj',date:'2026-11-01',duration:30,title:'LOCAL PRIVADO FICTÍCIO'}],workout:null};
try{
 const p=await c.newPage(),external=[],dialogs=[];p.on('dialog',d=>{dialogs.push(d.message());d.dismiss();});p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));if(!localStorage.getItem('bjj_evolucao_ultimo_backup'))localStorage.setItem('bjj_evolucao_ultimo_backup','2026-11-01');},seed);
 await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
 const photo=await p.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=24;const x=canvas.getContext('2d');x.fillStyle='#b2ec74';x.fillRect(0,0,24,24);return canvas.toDataURL('image/png');});
 await p.evaluate(async photo=>{const blob=await (await fetch(photo)).blob();await new Promise((res,rej)=>{const r=indexedDB.open('bjj-evolucao-midia',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onsuccess=()=>{const db=r.result,t=db.transaction('fotos','readwrite');t.objectStore('fotos').put({frames:[blob,null],updated:'2026-12-28'},'ex:flexao');t.oncomplete=()=>{db.close();res();};t.onabort=t.onerror=()=>{db.close();rej(t.error);};};r.onerror=()=>rej(r.error);});},photo);
 await p.reload();await p.locator('#settings-shortcut').click();await c.setOffline(true);
 const before=await p.evaluate(async()=>({data:Object.fromEntries(Object.entries(localStorage)),media:await (await import('./media.mjs')).exportMedia()}));
 await p.evaluate(()=>{window.checkWrites=0;window.checkOpens=0;const st=Storage.prototype.setItem,rm=Storage.prototype.removeItem,op=IDBFactory.prototype.open;Storage.prototype.setItem=function(...a){window.checkWrites++;return st.apply(this,a);};Storage.prototype.removeItem=function(...a){window.checkWrites++;return rm.apply(this,a);};IDBFactory.prototype.open=function(...a){window.checkOpens++;return op.apply(this,a);};});
 const result=p.locator('#backup-check-result'),input=p.locator('#file-verify');
 const choose=async(value,name='backup.json')=>{await input.setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(typeof value==='string'?value:JSON.stringify(value))});await p.waitForFunction(()=>document.querySelector('#backup-check-result')?.getAttribute('aria-busy')==='false');return result.innerText();};
 const incoming={...seed,profile:{...seed.profile,name:'ARQUIVO PRIVADO FICTÍCIO'},history:[]};
 const chooserPromise=p.waitForEvent('filechooser');await p.locator('[data-action="verifyBackup"]').click();const chooser=await chooserPromise;await chooser.setFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(incoming))});await p.waitForFunction(()=>document.querySelector('#backup-check-result')?.getAttribute('aria-busy')==='false');
 let txt=await result.innerText();assert.match(txt,/0 treino\(s\)/);assert.match(txt,/não informa fotos/);assert.doesNotMatch(txt,/ARQUIVO PRIVADO/);
 txt=await choose({...incoming,media:{}});assert.match(txt,/informa zero fotos/);
 txt=await choose({...incoming,media:{'ex:flexao':[photo,null]}});assert.match(txt,/1 foto\(s\)/);assert.match(txt,/Imagens decodificadas/);
 txt=await choose({...incoming,media:{'ex:flexao':['data:image/png;base64,AAAA',null]}});assert.match(txt,/não validado|não passaram/);
 txt=await choose('{');assert.match(txt,/JSON inválido/);
 txt=await choose({...incoming,history:[{type:'unknown'}]});assert.match(txt,/incompatível/);
 // Force the first selection to finish late, then select a second file.
 await p.evaluate(()=>{const original=File.prototype.text||Blob.prototype.text;window.checkHold=false;File.prototype.text=async function(){const raw=await original.call(this);if(this.name==='lento.json'){window.checkHold=true;await new Promise(r=>window.checkRelease=r);}return raw;};});
 await input.setInputFiles({name:'lento.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...incoming,media:{'ex:flexao':[photo,null]}}))});
 await p.waitForFunction(()=>window.checkHold);
 txt=await choose({...incoming,media:{}},'recente.json');assert.match(txt,/informa zero fotos/);
 await p.evaluate(()=>window.checkRelease());await p.waitForTimeout(300);assert.match(await result.innerText(),/informa zero fotos/);
 // O resultado continua legível em 320px e texto ampliado, sem mudar dados.
 await p.setViewportSize({width:320,height:844});await p.evaluate(()=>{const nodes=[...document.querySelectorAll('body,body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length).map(e=>[e,parseFloat(getComputedStyle(e).fontSize),parseFloat(getComputedStyle(e).lineHeight)]);for(const [e,f,l] of nodes){if(Number.isFinite(f))e.style.fontSize=f*2+'px';if(Number.isFinite(l))e.style.lineHeight=l*2+'px';}});
 assert.ok(await p.evaluate(()=>Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)<=innerWidth+2));
 assert.deepEqual(await p.evaluate(()=>({writes:window.checkWrites,opens:window.checkOpens})),{writes:0,opens:0});
 const after=await p.evaluate(async()=>({data:Object.fromEntries(Object.entries(localStorage)),media:await (await import('./media.mjs')).exportMedia()}));
 assert.deepEqual(after,before);assert.deepEqual(dialogs,[]);assert.deepEqual(external,[]);
 console.log('Verificação de backup: legado/zero/PNG/corrompido/JSON/schema/concorrência, nenhuma escrita ou abertura IDB, sem restauração ou rede, dados e marcador intactos.');
 await c.close();c=null;
}finally{if(c)await c.close();if(b)await b.close();if(dir)await rm(dir,{recursive:true,force:true});}
