import assert from 'node:assert/strict';import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
 await p.goto('http://127.0.0.1:8765/experimentos/backup-cifrado/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await c.setOffline(true);await p.reload();
 const result=await p.evaluate(async()=>{
 const {encryptBackup,decryptBackup,ITERATIONS,HEADER_SIZE,MAX_FILE}=await import('/experimento-backup-cifrado.mjs');
 const enc=new TextEncoder(),pw='frase ficticia benchmark longa';
 const base={schema:1,profile:{name:'Fictício benchmark',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:Array.from({length:200},(_,i)=>({id:'synthetic-'+i,type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,note:'Nota fictícia '+i})),workout:null};
 const canvas=document.createElement('canvas');canvas.width=canvas.height=900;const ctx=canvas.getContext('2d'),imgs=[];
 let rng=12345;const noise=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng>>>24;};
 for(let k=0;k<4;k++){const image=ctx.createImageData(900,900);for(let i=0;i<image.data.length;i+=4){image.data[i]=noise();image.data[i+1]=noise();image.data[i+2]=noise();image.data[i+3]=255;}ctx.putImageData(image,0,0);imgs.push(canvas.toDataURL('image/jpeg',0.8));}
 const timings=[];
 for(const n of [2,4]){
  const media={'ex:flexao':[imgs[0],imgs[1]]};if(n===4)media['pos:montada']=[imgs[2],imgs[3]];
  const obj={...base,media},plain=enc.encode(JSON.stringify(obj)).byteLength;
  if(plain<1_000_000||plain>4_000_000)throw Error('fixture payload fuera de 1–4 MB: '+plain);
  const salt=crypto.getRandomValues(new Uint8Array(16));let t=performance.now();
  const keyMaterial=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
  await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},keyMaterial,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const kdfMs=Math.round(performance.now()-t);
  t=performance.now();const sealed=await encryptBackup(obj,pw,pw);const exportMs=Math.round(performance.now()-t);
  t=performance.now();const opened=await decryptBackup(sealed.file,pw);const importMs=Math.round(performance.now()-t);
  if(JSON.stringify(opened.summary)!==JSON.stringify(sealed.summary))throw Error('SHA mismatch');
  timings.push({frames:n,history:200,plainBytes:plain,cipherBytes:sealed.file.size,kdfMs,exportMs,importMs,sha:sealed.summary.sha256,nominalBuffersAndOneRGBA:3*plain+900*900*4,overheadBytes:sealed.file.size-plain});
 }
 // Construct authenticated but semantically invalid files in fixture only.
 // Independent WebCrypto envelope, new random salt and IV each time.
 async function forge(obj){
  const bytes=enc.encode(JSON.stringify(obj)),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),h=new Uint8Array(HEADER_SIZE);
  h.set(enc.encode('BJJCIFR1'));h[8]=h[9]=h[10]=1;new DataView(h.buffer).setUint32(12,ITERATIONS);h.set(salt,16);h.set(iv,32);new DataView(h.buffer).setUint32(44,bytes.length+16);
  const k0=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},k0,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:h,tagLength:128},k,bytes);return new Blob([h,cipher]);
 }
 const failures=[];
 for(const obj of [{...base,schema:999,media:{}},{...base,media:{'ex:flexao':['data:image/png;base64,AAAA']}}]){
  try{await decryptBackup(await forge(obj),pw);failures.push('ACCEPTED');}catch(e){failures.push(e.message);}
 }
 return {timings,failures,maxFile:MAX_FILE,iterations:ITERATIONS,offline:!navigator.onLine};
 });
 assert.equal(result.timings.length,2);assert.ok(result.timings.every(x=>x.plainBytes>=1_000_000&&x.plainBytes<=4_000_000&&x.overheadBytes===64));
 assert.match(result.failures[0],/incompatível/);assert.match(result.failures[1],/Foto inválida/);assert.equal(result.maxFile,8000064);assert.equal(result.offline,true);
 console.log('ENCRYPTED-BENCH: '+JSON.stringify(result));await c.close();
}finally{await browser.close();}
