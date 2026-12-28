import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
const wait=async(fn)=>{for(let i=0;i<100;i++){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('Restauração não recuperou');};
try {
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const seed={schema:1,profile:{name:'Teste de interrupção',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'original',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5}],workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const stage=async(id,commit)=>p.evaluate(async({id,commit})=>{
   const m=await import('/media.mjs');
   if(id==='before'){
     const c=document.createElement('canvas');c.width=c.height=20;c.getContext('2d').fillRect(0,0,20,20);
     const photo=await new Promise(r=>c.toBlob(r,'image/jpeg'));await m.saveFrame('ex:flexao',0,photo,'2026-12-28');
   }
   const photos=await m.exportMedia(),previousRaw=localStorage.getItem('calistenia_bjj_v1'),state=JSON.parse(previousRaw);
   state.history[0].id='restaurado';
   const targetRaw=JSON.stringify(state);
   localStorage.setItem('bjj_evolucao_restauracao_pendente',id);
   await m.stageRestore(id,{'pos:montada':photos['ex:flexao']},'2026-12-28',previousRaw,targetRaw);
   if(commit)localStorage.setItem('calistenia_bjj_v1',targetRaw);
 },{id,commit});
 const snapshot=async()=>p.evaluate(async()=>({state:JSON.parse(localStorage.getItem('calistenia_bjj_v1')).history[0].id,photos:Object.keys(await (await import('/media.mjs')).exportMedia()),pending:localStorage.getItem('bjj_evolucao_restauracao_pendente')}));
 await stage('before',false);
 await p.reload();
 await wait(()=>p.evaluate(()=>!localStorage.getItem('bjj_evolucao_restauracao_pendente')));
 assert.deepEqual(await snapshot(),{state:'original',photos:['ex:flexao'],pending:null});
 await stage('after',true);
 await p.reload();
 await wait(()=>p.evaluate(()=>!localStorage.getItem('bjj_evolucao_restauracao_pendente')));
 assert.deepEqual(await snapshot(),{state:'restaurado',photos:['pos:montada'],pending:null});
 assert.equal(await p.evaluate(async()=>await (await import('/media.mjs')).stagedRestore('after')),null);
 console.log('Interrupções antes/depois de gravar histórico recuperadas com fotos consistentes: OK');
 await c.close();
}finally{await browser.close();}
