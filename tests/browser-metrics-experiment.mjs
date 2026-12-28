import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 const localDate=(offset)=>{const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const record=(id,offset,rounds,extra={})=>({id,type:'bjj',date:localDate(offset),duration:60,rounds,rpe:5,title:'Aula sintética',kind:'kimono',given:[],taken:[],...extra});
 const history=[record('legacy',-1,5),record('legacy-positive',-2,3,{given:['f-kimura']}),record('explicit-zero',-3,2,{submissionsRecorded:true}),record('future',1,9,{given:['f-kimura'],submissionsRecorded:true})];
 const seed={schema:1,profile:{name:'Experimento sintético',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history,workout:null};
 await context.addInitScript(seed=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(seed));},seed);
 const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto('http://127.0.0.1:8765/');
 await p.locator('[data-tab="diario"]').click();assert.match(await p.locator('#diary-history-results').innerText(),/Data futura/);
 await p.locator('#diary-history-results [data-action="editSession"][data-id="legacy"]').click();
 assert.equal(await p.locator('#bjj-submissions').inputValue(),'');
 await p.locator('#bjj-note').fill('Legado revisado sem classificar cobertura');await p.locator('#bjj-form button[type="submit"]').click();
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));
 let s=await read();assert.equal(Object.hasOwn(s.history.find(x=>x.id==='legacy'),'submissionsRecorded'),false);
 // Novo treino: zero explícito exige ação do usuário.
 await p.locator('[data-tab="diario"]').click();assert.equal(await p.locator('#bjj-submissions').inputValue(),'0');
 await p.locator('#bjj-submissions').selectOption('1');await p.locator('#bjj-rounds').fill('3');await p.locator('#bjj-form button[type="submit"]').click();
 s=await read();assert.equal(s.history.length,5);assert.equal(s.history.at(-1).submissionsRecorded,true);assert.deepEqual(s.history.at(-1).given,[]);assert.deepEqual(s.history.at(-1).taken,[]);
 assert.equal(Object.hasOwn(s.history.find(x=>x.id==='legacy-positive'),'submissionsRecorded'),false);
 await p.locator('[data-tab="evolucao"]').click();assert.match(await p.locator('#content').innerText(),/1 registro\(s\) com data futura ficaram fora/);await p.locator('#progress-more > summary').click();
 const stats=await p.locator('#progress-more').innerText();assert.match(stats,/amostra: 5 rolas em 2 aula\(s\)/);assert.match(stats,/0,0 finalizações aplicadas e 0,0 sofridas/);
 await p.locator('[data-action="navigate"][data-to="faixa"]').filter({hasText:'Faixa e graus'}).first().click();
 assert.match(await p.locator('#content').innerText(),/graus não informados/);
 assert.match(await p.locator('#content').innerText(),/Treinos desde a última graduação\s+—/);
 assert.match(await p.locator('#content').innerText(),/Total BJJ registrado até hoje\s+4/);
 await p.locator('#settings-shortcut').click();const d=p.waitForEvent('download');await p.getByRole('button',{name:'Baixar backup JSON',exact:true}).click();const file=await d;
 const data=JSON.parse(await readFile(await file.path(),'utf8'));
 assert.equal(data.history.at(-1).submissionsRecorded,true);assert.ok(!Object.hasOwn(data.history.find(x=>x.id==='legacy-positive'),'submissionsRecorded'));
 await p.locator('#file-import').setInputFiles({name:'experiment.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 await p.waitForFunction(()=>document.getElementById('toast').innerText.includes('Backup restaurado'));
 s=await read();assert.equal(s.history.length,5);assert.ok(s.history.some(x=>x.id==='future'));assert.equal(s.history.at(-1).submissionsRecorded,true);
 assert.deepEqual(errors,[]);
 console.log('Protótipo: zero explícito, legado desconhecido, futuro preservado, graduação sem data e roundtrip de backup: OK');
 await context.close();
}finally{await browser.close();}
