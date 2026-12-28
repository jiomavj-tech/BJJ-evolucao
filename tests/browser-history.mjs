import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 const s={schema:1,profile:{name:'Histórico sintético',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:Array.from({length:130},(_,i)=>({id:'r'+i,type:i<5?'bjj':'fisico',date:'2026-11-'+String(i%25+1).padStart(2,'0'),duration:45,rpe:5,rounds:2,title:'Treino '+i,note:i===129?'=antigo especial':''})),workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},s);
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 await p.locator('[data-tab="evolucao"]').click();
 await p.locator('#report-month').fill('2026-11');
 const reportDownload=p.waitForEvent('download');await p.locator('[data-action="downloadMonthReport"]').click();const report=await readFile(await (await reportDownload).path(),'utf8');assert.match(report,/11\/2026/);assert.ok(!report.includes('antigo especial'));assert.ok(!report.includes('Histórico sintético'));
 await p.locator('#progress-more > summary').click();
 assert.equal(await p.locator('#full-history-results .history-item').count(),24);
 while(await p.locator('[data-action="historyMore"]').count())await p.locator('[data-action="historyMore"]').click();
 assert.equal(await p.locator('#full-history-results .history-item').count(),130);
 await p.locator('#history-type').selectOption('fisico');
 await p.locator('#history-search').fill('antigo especial');
 assert.equal(await p.locator('#full-history-results .history-item').count(),1);
 const d=p.waitForEvent('download');await p.locator('[data-action="historyCsv"]').click();const dl=await d;
 const csv=await readFile(await dl.path(),'utf8');
 assert.equal(csv.split('\r\n').length,2);
 assert.match(csv,/"'=antigo especial"/);
 assert.ok(csv.includes('Treino 129'));
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')).history.length),130);
 console.log('Histórico completo >100, filtro e CSV selecionado sem fórmula ativa: OK');
 await c.close();
}finally{await browser.close();}
