import assert from 'node:assert/strict';import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true}),url='http://127.0.0.1:8765/',STATE='calistenia_bjj_v1',N=6000;
const history=Array.from({length:N},(_,i)=>({id:'synthetic-'+i,type:i%3?'bjj':'fisico',date:new Date(Date.UTC(2025,0,1+i%365)).toISOString().slice(0,10),duration:30+i%60,rpe:1+i%10,title:'Treino sintético '+i,note:i%100===0?'marcador-zeta':'Nota fictícia '+i,...(i%3?{rounds:i%8,kind:i%2?'kimono':'nogi',worked:i%4?['g-fechada']:['f-triangulo'],partners:[{name:'Parceiro fictício '+i%17,belt:'azul',out:'emp'}]}:{})}));
const seed={schema:1,profile:{name:'Fixture escala',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history,workout:null};
const bytes=Buffer.byteLength(JSON.stringify(seed));assert.ok(bytes<3000000);
const bjj=history.filter(x=>x.type==='bjj').length,needle=history.filter(x=>x.type==='bjj'&&x.note==='marcador-zeta').length,kimono=history.filter(x=>x.kind==='kimono').length;
const report=[];
try{
 for(const width of [320,390]){
 const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
 await c.addInitScript(({STATE,seed})=>{if(!localStorage.getItem(STATE))localStorage.setItem(STATE,JSON.stringify(seed));window.auditLong=[];if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>window.auditLong.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({entryTypes:['longtask']});},{STATE,seed});
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));const start=Date.now();await p.goto(url);await p.waitForFunction(()=>document.querySelector('#content')?.innerText.includes('Sua faixa'));const initialMs=Date.now()-start;
 const original=await p.evaluate(k=>localStorage.getItem(k),STATE);
 const measure=async(label,selector,value=null,kind='click')=>p.evaluate(async({label,selector,value,kind})=>{
  const el=document.querySelector(selector);if(!el)throw Error(selector+' ausente');const begin=performance.now();
  if(kind==='click')el.click();else{el.value=value;el.dispatchEvent(new Event(kind,{bubbles:true}));}
  const sync=performance.now()-begin;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const paint=performance.now()-begin;await new Promise(r=>setTimeout(r,20));
  const long=window.auditLong.filter(e=>e.start>=begin&&e.start<=begin+paint+20);
  return {label,syncMs:Math.round(sync*10)/10,paintApproxMs:Math.round(paint*10)/10,longTasks:long.map(x=>Math.round(x.duration*10)/10),domNodes:document.querySelectorAll('*').length,diaryRows:document.querySelectorAll('#diary-history-results .history-item').length,historyRows:document.querySelectorAll('#full-history-results .history-item').length,overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth};
 },{label,selector,value,kind});
 const timings=[];
 timings.push(await measure('abrir diário','[data-tab="diario"]'));
 assert.match(await p.locator('#diary-history-results [role="status"]').innerText(),new RegExp(String(bjj)));assert.equal(await p.locator('#diary-history-results .history-item').count(),12);
 await p.locator('#bjj-note').fill('Rascunho fictício não salvo');await p.locator('#bjj-duration').fill('73');
 for(const q of ['marcador-zeta','parceiro fictício 1','treino sintético','marcador-zeta',''])timings.push(await measure('diário busca '+(q||'limpar'),'#diary-search',q,'input'));
 assert.equal(await p.locator('#bjj-note').inputValue(),'Rascunho fictício não salvo');assert.equal(await p.locator('#bjj-duration').inputValue(),'73');
 timings.push(await measure('diário filtro kimono','#diary-kind','kimono','change'));assert.match(await p.locator('#diary-history-results [role="status"]').innerText(),new RegExp(String(kimono)));
 timings.push(await measure('diário filtro todos','#diary-kind','todos','change'));
 for(let i=1;i<=8;i++)timings.push(await measure('diário mostrar mais '+i,'[data-action="diaryMore"]'));
 assert.equal(await p.locator('#diary-history-results .history-item').count(),108);assert.equal(await p.locator('#bjj-note').inputValue(),'Rascunho fictício não salvo');
 timings.push(await measure('diário filtro marcador final','#diary-search','marcador-zeta','input'));assert.match(await p.locator('#diary-history-results [role="status"]').innerText(),new RegExp(String(needle)));
 assert.equal(await p.locator('#bjj-note').inputValue(),'Rascunho fictício não salvo');
 // Navegação para outra tela: gap conhecido de rascunho não registrado, nenhum histórico criado.
 timings.push(await measure('abrir biblioteca','[data-tab="exercicios"]'));
 timings.push(await measure('biblioteca closed guard','#tech-search','closed guard','input'));assert.ok(await p.locator('#tech-list [data-id="g-fechada"]').count());
 timings.push(await measure('biblioteca detalhe','[data-action="techView"][data-id="g-fechada"]'));
 timings.push(await measure('retorno diário','[data-tab="diario"]'));const draftLost=(await p.locator('#bjj-note').inputValue())==='';
 assert.equal(draftLost,true,'baseline known: draft not persisted across screen navigation');
 timings.push(await measure('abrir evolução','[data-tab="evolucao"]'));assert.match(await p.locator('#content').innerText(),/histórico/i);timings.push(await measure('abrir detalhes evolução','#progress-more > summary'));
 const historyStatus=await p.locator('#full-history-results [role="status"]').innerText();assert.match(historyStatus,new RegExp(String(N)));
 for(const q of ['marcador-zeta','parceiro fictício 1','treino sintético',''])timings.push(await measure('histórico busca '+(q||'limpar'),'#history-search',q,'input'));
 for(let i=1;i<=6;i++)timings.push(await measure('histórico mostrar mais '+i,'[data-action="historyMore"]'));
 assert.equal(await p.locator('#full-history-results .history-item').count(),168);
 const month=await p.evaluate(async k=>{const h=JSON.parse(localStorage.getItem(k)).history;return (await import('/reports.mjs')).monthReport(h,'2025-12');},STATE);
 const expected=history.filter(x=>x.date.startsWith('2025-12-'));assert.equal(month.total,expected.length);assert.equal(month.minutes,expected.reduce((n,s)=>n+s.duration,0));
 timings.push(await measure('resumo dezembro','#report-month','2025-12','change'));assert.match(await p.locator('#content').innerText(),new RegExp(String(expected.length)+' registros'));
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),STATE),original);assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).history.length,STATE),N);assert.deepEqual(errors,[]);
 report.push({width,N,bytes,bjj,needle,kimono,initialMs,monthTotal:month.total,monthMinutes:month.minutes,draftPreservedFilters:true,draftLostNavigation:draftLost,longTaskSupported:await p.evaluate(()=>PerformanceObserver.supportedEntryTypes.includes('longtask')),timings});
 await c.close();
 }
 console.log('PERF-UI: '+JSON.stringify(report));
}finally{await browser.close();}
