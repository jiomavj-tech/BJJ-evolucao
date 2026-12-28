import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';import AxeBuilder from '@axe-core/playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
const now=new Date(),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),monthDate=(n)=>iso(new Date(now.getFullYear(),now.getMonth()+n,1));
const future=new Date(now);future.setDate(now.getDate()+1);
const seed={schema:1,profile:{name:'Fixture anual',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[
 {id:'annual1',type:'bjj',date:monthDate(-11),duration:30,title:'ANUAL-PRIMEIRO',sweeps:0},
 {id:'annual2',type:'bjj',date:monthDate(-11),duration:40,title:'ANUAL-SEM-MEDIDA'},
 {id:'annual3',type:'fisico',date:monthDate(-9),duration:20,title:'ANUAL-FISICO'},
 {id:'annual4',type:'bjj',date:monthDate(0),duration:50,title:'ANUAL-ATUAL',sweeps:2},
 {id:'annual5',type:'bjj',date:iso(future),duration:99,title:'ANUAL-FUTURO',sweeps:49}
],workout:null};
try{
 for(const width of [320,390]){
  const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
  await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
  const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});await c.setOffline(true);
  const original=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));await p.locator('[data-tab="evolucao"]').click();
  const annual=p.locator('[data-action="chartPeriod"][data-period="12m"]');await annual.focus();await p.keyboard.press('Enter');assert.equal(await annual.getAttribute('aria-pressed'),'true');assert.equal(await annual.evaluate(e=>document.activeElement===e),true);
  const select=p.locator('#chart-select-treinos');assert.equal(await select.locator('option').count(),13);
  await select.focus();await select.selectOption('0');assert.equal(await select.evaluate(e=>document.activeElement===e),true);
  const firstSection=p.locator('section').filter({has:select});assert.match(await firstSection.locator('.bucket').innerText(),/ANUAL-PRIMEIRO/);
  await select.selectOption('1');assert.match(await firstSection.locator('.bucket').innerText(),/Nenhum treino registrado/);
  await select.selectOption('11');assert.match(await firstSection.locator('.bucket').innerText(),/ANUAL-ATUAL/);assert.doesNotMatch(await firstSection.locator('.bucket').innerText(),/ANUAL-FUTURO/);
  const bar=firstSection.locator('rect[data-action="chartPick"][data-index="0"]');await bar.focus();await p.keyboard.press('Enter');assert.equal(await bar.getAttribute('aria-pressed'),'true');assert.equal(await bar.evaluate(e=>document.activeElement===e),true);assert.match(await firstSection.locator('.bucket').innerText(),/ANUAL-PRIMEIRO/);
  await p.keyboard.press('Space');assert.equal(await bar.getAttribute('aria-pressed'),'false');assert.equal(await firstSection.locator('.bucket').count(),0);
  for(const id of ['treinos','tecnica','minutos']){const section=p.locator('section').filter({has:p.locator('#chart-select-'+id)});await section.locator('details.table-view>summary').click();assert.equal(await section.locator('.chart-data-table tbody tr').count(),12);}
  const technical=p.locator('section').filter({has:p.locator('#chart-select-tecnica')});const row0=technical.locator('.chart-data-table tbody tr').first();assert.match(await row0.innerText(),/0 \(1\/2 preenchidos\)/);assert.match(await technical.locator('.chart-data-table tbody tr').nth(1).innerText(),/— \(sem aulas\)/);
  const year=monthDate(-11).slice(0,4);assert.match(await row0.locator('th[scope="row"]').innerText(),new RegExp(year+'$'));
  for(const zoom of [1,2]){
   await p.evaluate(zoom=>{for(const [e,f,l] of window.annualScale||[]){e.style.fontSize=f;e.style.lineHeight=l;}window.annualScale=[];if(zoom===1)return;const nodes=[...document.querySelectorAll('body,body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length).map(e=>{const s=getComputedStyle(e);return [e,e.style.fontSize,e.style.lineHeight,parseFloat(s.fontSize),parseFloat(s.lineHeight)];});window.annualScale=nodes;for(const [e,,,f,l] of nodes){if(Number.isFinite(f))e.style.fontSize=f*zoom+'px';if(Number.isFinite(l))e.style.lineHeight=l*zoom+'px';}},zoom);
   const metric=await p.evaluate(()=>({overflow:Math.max(document.body.scrollWidth,document.documentElement.scrollWidth)-innerWidth,minTargets:Math.min(...[...document.querySelectorAll('[data-action="chartPeriod"],[data-chart-select]')].map(e=>e.getBoundingClientRect().height))}));assert.ok(metric.overflow<=2,'reflow '+JSON.stringify({width,zoom,metric}));assert.ok(metric.minTargets>=44);
   const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(x=>x.id),[]);
  }
  assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),original);
  console.log('12 MESES: seleção nativa, barras por Enter/Espaço, 12 linhas, ausência/zero e futuro, 200%, axe, dados intactos em '+width+'px: OK');
  await c.close();
 }
}finally{await browser.close();}
