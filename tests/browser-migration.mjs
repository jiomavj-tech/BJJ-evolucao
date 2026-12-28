import assert from 'node:assert/strict';
import {mkdtemp,rm,copyFile,mkdir,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {generateWorker} from '../scripts/generate-worker.mjs';
const release=await generateWorker('.'),newPrefix='bjj-evolucao-static-'+release.build+'-gen-',version=/APP_BUILD='(\d+\.\d+)\s/.exec(await readFile('app.mjs','utf8'))[1];
const base=process.env.MIGRATION_BASE||'677ad889cc1c87a8c5796d431b045fb34b9c458c';
const oldCache=process.env.MIGRATION_CACHE||'bjj-evolucao-static-v11';
const dir=await mkdtemp(join(tmpdir(),'bjj-migration-'));
const archive=execFileSync('git',['archive',base],{maxBuffer:10*1024*1024});
execFileSync('tar',['-xf','-','-C',dir],{input:archive});
const server=spawn('python3',['-m','http.server','8766','--directory',dir],{stdio:'ignore'});
const url='http://127.0.0.1:8766/';
const wait=async(fn,label)=>{for(let i=0;i<200;i++){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timeout: '+label);};
const browser=await chromium.launch({headless:true});
try{
 await wait(async()=>{try{return (await fetch(url)).ok;}catch{return false;}},'servidor legado');
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 const seed={schema:1,profile:{name:'Migração sintética',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,note:'registro legado'},{id:'fisico1',type:'fisico',date:'2026-11-18',duration:30,rpe:5,items:[{id:'flexao',name:'Flexão',done:2,planned:3}]}],skills:{flexoes:1},workout:process.env.ACTIVE_WORKOUT==='1'?{index:-1,day:{title:'Treino antigo ativo',ids:['flexao']},startedAt:Date.now()-240000,resumeAt:Date.now()-120000,elapsedMs:60000,paused:false,restUntil:Date.now()+30000,completed:{0:1}}:null,techniques:{'f-kimura':{status:2,focus:true,note:'nota legado',updated:'2026-11-17'}},belt:{promotions:[{id:'belt1',date:'2025-01-01',belt:'azul',degrees:1}],goals:[{id:'g1',text:'Meta sintética',done:false}],monthlyGoal:8},plan:{id:'plan1',name:'Plano anterior',start:'2026-11-17',end:'2026-11-23',length:'semana',slots:[{id:'slot1',kind:'fisico',start:'07:00',end:'08:00',days:[3]}],log:{'2026-11-18|slot1':{s:'feito',id:'fisico1'}}}};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 let p=await c.newPage();p.on('dialog',d=>d.accept());await p.goto(url);
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.waitForFunction(()=>document.querySelector('#content').innerText.includes('Sua faixa'));
 await p.evaluate(async()=>{
  const x=document.createElement('canvas');x.width=x.height=20;x.getContext('2d').fillRect(0,0,20,20);
  const photo=await new Promise(r=>x.toBlob(r,'image/jpeg'));
  await (await import('/media.mjs')).saveFrame('ex:flexao',0,photo,'2026-11-17');
  const cache=await caches.open('giba-financeiro-public-test');await cache.put('/fake-giba',new Response('preservar'));
 });
 const prior=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
 const priorPhoto=await p.evaluate(async()=>await (await import('/media.mjs')).exportMedia());
 assert.ok(JSON.parse(prior).history[0].id,'migração antiga criou identificador');
 await p.locator('#settings-shortcut').click();const exportOld=p.waitForEvent('download');await p.locator('[data-action="export"]').click();
 const oldBackup=JSON.parse(await readFile(await (await exportOld).path(),'utf8'));
 assert.equal(oldBackup.media['ex:flexao'][0],priorPhoto['ex:flexao'][0]);
 // Substitui exclusivamente arquivos do servidor efêmero pelo candidato testado.
 for(const path of execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)){
  await mkdir(dirname(join(dir,path)),{recursive:true});await copyFile(path,join(dir,path));
 }
 await rm(join(dir,'assets/ex'),{recursive:true,force:true});
 await p.evaluate(async()=>await (await navigator.serviceWorker.getRegistration()).update());
 await wait(()=>p.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting),'espera da atualização real');
 assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),prior);
 await p.close();await new Promise(r=>setTimeout(r,1500));
 p=await c.newPage();p.on('dialog',d=>d.accept());await p.goto(url);
 await wait(()=>p.evaluate(async pre=>!!navigator.serviceWorker.controller&&!(await navigator.serviceWorker.getRegistration())?.waiting&&(await caches.keys()).some(k=>k.startsWith(pre)),newPrefix),'ativação '+version);
 assert.ok((await p.evaluate(()=>caches.keys())).some(k=>k===oldCache||k.startsWith(oldCache+'-gen-')),'cache legado não é limpo durante atualização');
 await p.reload();await p.waitForFunction(()=>document.querySelector('#content').innerText.includes('Sua faixa'));
 assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),prior);
 assert.deepEqual(await p.evaluate(async()=>await (await import('/media.mjs')).exportMedia()),priorPhoto);
 assert.equal(await p.evaluate(async()=>await (await (await caches.open('giba-financeiro-public-test')).match('/fake-giba')).text()),'preservar');
 if(process.env.ACTIVE_WORKOUT==='1'){await p.locator('[data-tab="plano"]').click();await p.locator('#work-clock-review').waitFor();assert.equal(await p.locator('#work-clock').innerText(),'01:00');assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),prior);assert.deepEqual(await p.evaluate(async()=>await (await import('/media.mjs')).exportMedia()),priorPhoto);console.log('Sessão física ativa real legada preservada sem inferir: '+oldCache);}
 await p.locator('#settings-shortcut').click();assert.ok((await p.locator('#content').innerText()).includes('Versão '+version));
 // Restauração do próprio arquivo v11 em ambiente isolado.
 await p.locator('#file-import').setInputFiles({name:'backup-v11-sintetico.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(oldBackup))});
 await p.waitForFunction(()=>document.querySelector('#toast').innerText.includes('Backup restaurado, com 1 itens de fotos'));
 const restored=await p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));
 const original=JSON.parse(prior);
 for(const k of ['history','skills','plan','belt','techniques'])assert.deepEqual(restored[k],original[k],k);
 assert.deepEqual(await p.evaluate(async()=>await (await import('/media.mjs')).exportMedia()),priorPhoto);
 await c.setOffline(true);await p.goto(url+'?confirmar=1');await p.waitForFunction(()=>document.querySelector('#content').innerText.includes('Sua faixa'));
 console.log('Migração real '+oldCache+' -> '+version+', backup e offline preservaram histórico/faixa/plano/técnicas/fotos e outro cache: OK');
 await c.close();
}finally{await browser.close();server.kill();await rm(dir,{recursive:true,force:true});}
