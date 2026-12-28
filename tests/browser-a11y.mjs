import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const browser=await chromium.launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const seed={schema:1,profile:{name:'Teste acessibilidade',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'demo',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,title:'Aula sintética'}],workout:null,belt:{promotions:[{id:'belt1',date:'2026-01-01',belt:'azul',degrees:0}],goals:[],monthlyGoal:0}};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 for(const screen of ['inicio','plano','exercicios','diario','evolucao','ajustes']){
   await p.locator(screen==='ajustes'?'#settings-shortcut':'[data-tab="'+screen+'"]').click();
   const r=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
   console.log('AXE',screen,JSON.stringify(r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))));
   assert.equal(r.violations.length,0,'WCAG automatizado: '+screen);
 }
 await p.locator('[data-tab="evolucao"]').click();
 await p.locator('[data-action="navigate"][data-to="faixa"]').filter({hasText:'Faixa e graus'}).first().click();
 assert.match(await p.locator('#content').innerText(),/não é cálculo de elegibilidade IBJJF/);
 assert.match(await p.locator('#content').innerText(),/registro da faixa na federação/);
 assert.equal(await p.locator('a[href="https://ibjjf.com/graduation-system"]').count(),1);
 const belt=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 console.log('AXE faixa',JSON.stringify(belt.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))));
 assert.equal(belt.violations.length,0);
 await p.locator('[data-tab="exercicios"]').click();await p.locator('#tech-search').fill('knee-on-belly');await p.locator('#tech-list [data-action="techView"][data-id="c-joelho-barriga"]').click();assert.match(await p.locator('#content').innerText(),/knee on belly/);assert.equal(await p.locator('a[href="https://cbjj.com.br/books-videos"]').count(),1);
 assert.equal(await p.locator('a[href="https://ibjjf.com/books-videos"]').count(),1);
 const tech=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 console.log('AXE tecnica',JSON.stringify(tech.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))));
 assert.equal(tech.violations.length,0);
 await p.locator('[data-action="techBack"]').click();
 await p.locator('#tech-study > summary').click();
 const study=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();console.log('AXE revisao',JSON.stringify(study.violations.map(v=>({id:v.id,impact:v.impact}))));assert.equal(study.violations.length,0);
 await p.locator('#tech-study > summary').click();
 await p.locator('#tech-glossary > summary').click();
 await p.locator('[data-glossary-category="raspagem"] > summary').click();
 const glossary=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 console.log('AXE glossario',JSON.stringify(glossary.violations.map(v=>({id:v.id,impact:v.impact}))));assert.equal(glossary.violations.length,0);
 await p.locator('#tech-search').fill('straight foot lock');await p.locator('#tech-list [data-action="techView"][data-id="f-chave-pe"]').click();await p.locator('#tech-references > summary').click();
 const sources=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();console.log('AXE fontes',JSON.stringify(sources.violations.map(v=>({id:v.id,impact:v.impact}))));assert.equal(sources.violations.length,0);
 await c.close();
}finally{await browser.close();}
