import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const browser=await chromium.launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844}});
 const seed={schema:1,profile:{name:'Teste acessibilidade',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'demo',type:'bjj',date:'2026-11-17',duration:45,rounds:2,rpe:5,title:'Aula sintética'}],workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 for(const screen of ['inicio','plano','exercicios','diario','evolucao','ajustes']){
   await p.locator(screen==='ajustes'?'#settings-shortcut':'[data-tab="'+screen+'"]').click();
   const r=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
   console.log('AXE',screen,JSON.stringify(r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))));
   assert.equal(r.violations.length,0,'WCAG automatizado: '+screen);
 }
 await c.close();
}finally{await browser.close();}
