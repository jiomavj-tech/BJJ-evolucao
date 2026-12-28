import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {AxeBuilder} from '@axe-core/playwright';
import {mkdir} from 'node:fs/promises';
const isWebkit=process.env.BROWSER==='webkit',b=await(isWebkit?webkit:chromium).launch({headless:true});
try{
 const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();
 const seed={schema:1,profile:{name:'PRIVADO_FIXTURE_NAO_EXIBIR',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'private',type:'bjj',date:'2026-11-15',duration:55,title:'REGISTRO_PRIVADO_NAO_EXIBIR'}],workout:null};
 await c.addInitScript(s=>{
  if(!location.pathname.endsWith('/demonstracao.html')){if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));return;}
  window.demoCalls={get:0,set:0,remove:0,clear:0,idb:0};
  const g=Storage.prototype.getItem;window.demoOriginalRaw=()=>g.call(localStorage,'calistenia_bjj_v1');
  for(const [method,field] of [['getItem','get'],['setItem','set'],['removeItem','remove'],['clear','clear']]){
   const orig=Storage.prototype[method];Storage.prototype[method]=function(...a){window.demoCalls[field]++;return orig.apply(this,a);};
  }
  const orig=IDBFactory.prototype.open;IDBFactory.prototype.open=function(...a){window.demoCalls.idb++;return orig.apply(this,a);};
 },seed);
 const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8765/')&&!r.url().startsWith('data:'))external.push(r.url());});
 await p.goto('http://127.0.0.1:8765/');await p.locator('a[href="./demonstracao.html"]').first().waitFor();
 const before=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:25000});await c.setOffline(true);
 await p.locator('a[href="./demonstracao.html"]').first().click();await p.waitForURL('**/demonstracao.html');
 await p.locator('#demo-metrics .metric').first().waitFor();
 assert.equal(await p.locator('#demo-metrics .metric').count(),4);assert.match(await p.locator('#demo-metrics').innerText(),/215/);assert.equal(await p.locator('#demo-metrics .metric').last().locator('strong').innerText(),'3');assert.match(await p.locator('#demo-metrics').innerText(),/2\/3 aulas preenchidas/);
 assert.match(await p.locator('#demo-adherence').innerText(),/2 de 4/);assert.equal(await p.locator('#demo-plan li').count(),5);assert.match(await p.locator('#demo-plan').innerText(),/existe registro do mesmo dia/);
 assert.equal(await p.locator('#demo-diary li').count(),5);assert.doesNotMatch(await p.locator('body').innerText(),/PRIVADO_FIXTURE|REGISTRO_PRIVADO/);assert.match(await p.locator('body').innerText(),/DADOS FICTÍCIOS/);
 assert.deepEqual(await p.evaluate(()=>window.demoCalls),{get:0,set:0,remove:0,clear:0,idb:0});assert.equal(await p.evaluate(()=>window.demoOriginalRaw()),before);
 const links=await p.locator('a').evaluateAll(a=>a.map(x=>x.getAttribute('href')));assert.ok(links.every(x=>x.startsWith('./')||x.startsWith('#')));
 const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>v.id),[]);
 for(const width of [320,390]){await p.setViewportSize({width,height:844});await p.evaluate(()=>{document.documentElement.style.fontSize='200%';});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'reflow '+width);}
 await p.evaluate(()=>{document.documentElement.style.fontSize='';});await p.setViewportSize({width:390,height:844});await p.reload();await p.locator('#demo-metrics .metric').first().waitFor();
 assert.deepEqual(await p.evaluate(()=>window.demoCalls),{get:0,set:0,remove:0,clear:0,idb:0});assert.equal(await p.evaluate(()=>window.demoOriginalRaw()),before);
 if(!isWebkit){await mkdir('demo-preview',{recursive:true});await p.screenshot({path:'demo-preview/bjj-demo-390.png',fullPage:true});await p.setViewportSize({width:1280,height:900});await p.screenshot({path:'demo-preview/bjj-demo-desktop.png',fullPage:true});}
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('Demonstração fictícia: entrada real offline, exemplo coerente, 320/390 a 200%, axe, zero leituras/escritas storage/IDB e rede externa, screenshots sintéticos: OK');
 await c.close();
}finally{await b.close();}
