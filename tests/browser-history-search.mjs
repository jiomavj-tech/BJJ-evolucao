import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
import {AxeBuilder} from '@axe-core/playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
 const history=[
 {id:'a',type:'bjj',date:'2026-11-27',title:'Aula livre',duration:60,rounds:3,rpe:5,note:'Atenção à saída',kind:'kimono',given:['f-kimura'],taken:[],worked:[],submissionsRecorded:true,partners:[{name:'João Silva',belt:'azul',out:'fin'}]},
 {id:'b',type:'bjj',date:'2026-11-28',title:'Aula',duration:45,rounds:2,rpe:6,kind:'nogi',taken:['f-mata-leao'],trouble:['lateral']},
 {id:'c',type:'fisico',date:'2026-11-27',title:'Força',duration:25,rpe:4,items:[{id:'prancha',done:2,planned:3,dose:'30 s'}],elapsedSeconds:0},
 {id:'d',type:'fisico',date:'2026-11-29',title:'Legado',duration:30,rpe:5,items:[{id:'old',name:'<img src=x onerror="window.bad=1">',done:1,planned:1}],note:'=fórmula não executar'}
 ];
 const state={schema:1,profile:{name:'Busca sintética',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history,workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},state);
 const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8765/');
 await p.locator('[data-tab="diario"]').click();const diary=p.locator('#diary-history-results');
 await p.locator('#diary-search').fill('joao kimura');assert.equal(await diary.locator('.history-item').count(),1);
 await diary.locator('.history-detail summary').click();assert.match(await diary.innerText(),/Aplicadas informadas: Kimura/);assert.match(await diary.innerText(),/João Silva/);
 await p.locator('#diary-search').fill('mata leao');assert.equal(await diary.locator('.history-item').count(),1);await diary.locator('.history-detail summary').click();assert.match(await diary.innerText(),/Sofridas informadas: Mata-leão/);assert.match(await diary.innerText(),/legado/);
 await p.locator('[data-action="diaryClearFilters"]').click();assert.equal(await diary.locator('.history-item').count(),2);
 await p.locator('[data-tab="evolucao"]').click();await p.locator('#progress-more > summary').click();const full=p.locator('#full-history-results');
 await p.locator('#history-search').fill('prancha 27/11/2026');assert.equal(await full.locator('.history-item').count(),1);await full.locator('.history-detail summary').click();assert.match(await full.innerText(),/Prancha frontal · 2\/3 séries/);assert.match(await full.innerText(),/Tempo observado: 0 s/);
 const axe=await new AxeBuilder({page:p}).include('#full-history-results').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>v.id),[]);
 const dl=p.waitForEvent('download');await p.locator('[data-action="historyCsv"]').click();const csv=await readFile(await (await dl).path(),'utf8');assert.equal(csv.split('\r\n').length,2);assert.match(csv,/Exercícios registrados/);assert.match(csv,/Prancha frontal \(2\/3 séries/);
 await p.locator('[data-action="historyClearFilters"]').click();assert.equal(await full.locator('.history-item').count(),4);
 await p.locator('#history-from').fill('2026-11-29');await p.locator('#history-to').fill('2026-11-27');assert.match(await full.innerText(),/Confira as datas/);assert.ok(await p.locator('[data-action="historyCsv"]').isDisabled());
 await p.locator('[data-action="historyClearFilters"]').click();await p.locator('#history-search').fill('img src');assert.equal(await full.locator('.history-item').count(),1);await full.locator('.history-detail summary').click();assert.equal(await full.locator('img').count(),0);assert.match(await full.innerText(),/<img src=x/);assert.equal(await p.evaluate(()=>Boolean(window.bad)),false);
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')).history),history);assert.deepEqual(errors,[]);
 console.log('Busca aplicada/sofrida, parceiro, exercício, data exata, reset, CSV, detalhes seguros e sem gravação: OK');await c.close();
}finally{await browser.close();}
