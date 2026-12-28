import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {AxeBuilder} from '@axe-core/playwright';
import {QUESTIONS} from '../rules-study.mjs';
const b=await(process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();
 const seed={schema:1,profile:{name:'Fixture estudo',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8765/')&&!r.url().startsWith('data:'))external.push(r.url())});
 await p.goto('http://127.0.0.1:8765/');await p.locator('[data-tab="exercicios"]').click();await p.locator('a[href="./regras.html"]').waitFor();
 const before=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:25000});await c.setOffline(true);
 await p.locator('a[href="./regras.html"]').click();await p.waitForURL('**/regras.html');await p.locator('#quiz-question').waitFor();
 assert.match(await p.locator('#quiz-question').innerText(),/raspagem/);assert.match(await p.locator('main').innerText(),/01\/01\/2027/);
 const click=async(s,k,v)=>p.locator('button[data-side="'+s+'"][data-kind="'+k+'"][data-value="'+v+'"]').click();
 await click('A','points',2);await click('A','points',4);await click('B','points',3);await click('B','points',3);
 assert.equal(await p.locator('#score-A-points').innerText(),'6');assert.equal(await p.locator('#score-B-points').innerText(),'6');assert.match(await p.locator('#score-status').innerText(),/empatado/);
 await click('B','advantage',1);assert.match(await p.locator('#score-status').innerText(),/Atleta B à frente/);await click('A','advantage',1);await click('B','penalty',1);assert.match(await p.locator('#score-status').innerText(),/Atleta A à frente/);
 await p.locator('#score-undo').click();assert.match(await p.locator('#score-status').innerText(),/empatado/);
 p.once('dialog',d=>d.dismiss());await p.locator('#score-reset').click();assert.equal(await p.locator('#score-A-points').innerText(),'6');
 p.once('dialog',d=>d.accept());await p.locator('#score-reset').click();assert.equal(await p.locator('#score-A-points').innerText(),'0');
 for(const [i,q] of QUESTIONS.entries()){await p.locator('[data-answer="'+(i===2?(q.correct+1)%3:q.correct)+'"]').click();assert.match(await p.locator('#quiz-feedback').innerText(),i===2?/Resposta de referência/:/Correto/);await p.locator('#quiz-next').click();}
 assert.match(await p.locator('#quiz-question').innerText(),/11 de 12/);assert.match(await p.locator('#quiz-feedback').innerText(),/não é certificação/);
 const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();if(axe.violations.length)console.log('AXE regras:',JSON.stringify(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))));assert.deepEqual(axe.violations.map(v=>v.id),[]);
 await p.evaluate(()=>{document.documentElement.style.fontSize='200%';});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'reflow 200%');
 await p.reload();await p.locator('#quiz-question').waitFor();assert.match(await p.locator('#quiz-question').innerText(),/raspagem/);assert.equal(await p.locator('#score-A-points').innerText(),'0');
 assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),before);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log('Estudo de regras e placar: offline pela Biblioteca, marcações manuais/desfazer/zerar, 12 perguntas, 200% e axe, sem dados ou rede: OK');
 await c.close();
}finally{await b.close();}
