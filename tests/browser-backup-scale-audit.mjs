import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
const STATE='calistenia_bjj_v1',SUMMARY='bjj_evolucao_ultimo_backup_resumo';
const seed={schema:1,profile:{name:'Escala sintética',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:Array.from({length:420},(_,i)=>({id:'synthetic-'+i,type:'bjj',date:new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10),duration:30+i%65,rounds:i%8,rpe:1+i%10,note:'Registro sintético '+i,title:'Estudo'})),skills:{flexoes:1},workout:null,techniques:{'f-kimura':{status:2,focus:true,note:'nota sintética',updated:'2026-11-17'}},belt:{promotions:[{id:'belt1',date:'2025-01-01',belt:'azul',degrees:1}],goals:[{id:'g1',text:'Meta sintética',done:false}],monthlyGoal:8}};
const url='http://127.0.0.1:8765/';
const digest=v=>createHash('sha256').update(v).digest('hex');
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const metadata=d=>{const {media,...rest}=d;return digest(JSON.stringify(stable(rest)));};
const images=d=>Object.fromEntries(Object.entries(d.media).map(([k,arr])=>[k,arr.map(u=>u===null?null:digest(Buffer.from(u.split(',')[1],'base64')))]));
const exportJson=async p=>{await p.locator('#settings-shortcut').click();const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Baixar backup JSON',exact:true}).click();const file=await dl;const buffer=await readFile(await file.path());return {buffer,data:JSON.parse(buffer.toString('utf8'))};};
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 await c.addInitScript(({seed,STATE})=>{if(!localStorage.getItem(STATE))localStorage.setItem(STATE,JSON.stringify(seed));},{seed,STATE});
 const p=await c.newPage();p.on('dialog',d=>d.accept());const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 // 128 chaves, 232 quadros (inclui quadros 0/1 e lacunas); fotos sintéticas distintas, tamanho modesto.
 const count=await p.evaluate(async()=>{
  const items=[];const canvas=document.createElement('canvas');canvas.width=100;canvas.height=80;const ctx=canvas.getContext('2d');
  const frame=async (i,j)=>{ctx.fillStyle='rgb('+((i*17+j*31)%255)+','+((i*29+j*13)%255)+','+((i*7+j*47)%255)+')';ctx.fillRect(0,0,100,80);ctx.fillStyle='white';ctx.fillText(i+':'+j,10,30);return new Promise(r=>canvas.toBlob(r,'image/jpeg',0.8));};
  for(let i=0;i<128;i++){const a=await frame(i,0),b=await frame(i,1),frames=i%8===0?[null,b]:i%8===1?[a]:[a,b];items.push(['ex:synthetic_'+i,{frames,updated:'2026-11-17'}]);}
  return new Promise((resolve,reject)=>{const op=indexedDB.open('bjj-evolucao-midia',1);op.onsuccess=()=>{const db=op.result,t=db.transaction('fotos','readwrite'),s=t.objectStore('fotos');for(const [k,v] of items)s.put(v,k);t.oncomplete=()=>{db.close();resolve(items.reduce((n,[,v])=>n+v.frames.filter(Boolean).length,0));};t.onerror=()=>reject(t.error);};op.onerror=()=>reject(op.error);});
 });
 assert.equal(count,224);await c.setOffline(true);
 const before=await exportJson(p);assert.equal(before.data.history.length,420);assert.equal(Object.keys(before.data.media).length,128);assert.equal(Object.values(before.data.media).flat().filter(Boolean).length,count);
 assert.equal(before.data.media['ex:synthetic_0'][0],null);assert.equal(before.data.media['ex:synthetic_1'].length,1);
 const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),SUMMARY);assert.equal(s.treinos,420);assert.equal(s.fotos,count);
 // Novo perfil independente: só shell inicial online, todo o conteúdo importado/reexportado offline.
 const clean=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 const q=await clean.newPage();q.on('dialog',d=>d.accept());q.on('pageerror',e=>errors.push(e.message));
 await q.goto(url);await q.waitForFunction(()=>!!navigator.serviceWorker.controller);await clean.setOffline(true);
 await q.locator('#settings-shortcut').click();
 await q.locator('#file-import').setInputFiles({name:'backup-sintetico.json',mimeType:'application/json',buffer:before.buffer});
 await q.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'{}').history?.length===420&&!localStorage.getItem('bjj_evolucao_restauracao_pendente'),STATE,{timeout:30000});
 await q.reload();await q.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const after=await exportJson(q);assert.equal(metadata(after.data),metadata(before.data));assert.deepEqual(images(after.data),images(before.data));
 // Tamanho máximo: File simulado testa guard antes da leitura, sem alocar 80 MB.
 await q.evaluate(()=>{const input=document.getElementById('file-import');window.scaleRead=0;Object.defineProperty(input,'files',{configurable:true,value:[{size:80000001,text:async()=>{window.scaleRead++;return '{}';}}]});input.dispatchEvent(new Event('change',{bubbles:true}));});
 assert.equal(await q.evaluate(()=>window.scaleRead),0);assert.match(await q.locator('#toast').innerText(),/máximo 80 MB/);
 await q.evaluate(()=>{const input=document.getElementById('file-import');Object.defineProperty(input,'files',{configurable:true,value:[{size:80000000,text:async()=>{window.scaleRead++;return '{}';}}]});input.dispatchEvent(new Event('change',{bubbles:true}));});
 await q.waitForFunction(()=>window.scaleRead===1&&document.getElementById('toast').innerText.includes('Backup incompatível'));
 assert.deepEqual(await q.evaluate(async()=>{const {validMedia}=await import('/media.mjs');const small='data:image/png;base64,AAAA';const set=n=>Object.fromEntries(Array.from({length:n},(_,i)=>['ex:test'+i,[small]]));return [validMedia(set(300)),validMedia(set(301)),validMedia({'ex:test':[small,small,small]}),validMedia({'ex:test':[null,null]})];}),[true,false,false,false]);
 // Metadado interno updated na mídia não serializado em schema 1: restauração usa sua data.
 const update=await q.evaluate(async()=>{const m=await (await import('/media.mjs')).loadAllMedia();const date=m['ex:synthetic_0'].updated;for(const x of Object.values(m))for(const u of x.urls)if(u)URL.revokeObjectURL(u);return date;});
 assert.equal(typeof update,'string');assert.deepEqual(errors,[]);
 console.log('ESCALA: '+JSON.stringify({history:420,keys:128,frames:count,bytes:before.buffer.length,metadataHash:metadata(before.data),mediaManifestHash:digest(JSON.stringify(images(before.data))),identical:true,restoredMediaUpdated:update,guard80MB:true,keyGuard300:true,offline:true}));
 await clean.close();await c.close();
}finally{await browser.close();}
