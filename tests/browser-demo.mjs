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
  const d=Date.now.bind(Date),m=performance.now.bind(performance);window.wallOffset=0;window.monoOffset=0;Date.now=()=>d()+wallOffset;Object.defineProperty(performance,'now',{configurable:true,value:()=>m()+monoOffset});
  window.demoTones=[];class MockAudio{state='suspended';currentTime=0;destination={};resume(){this.state='running';return Promise.resolve()}createOscillator(){return {frequency:{value:0},connect(){},start(at){demoTones.push({hz:this.frequency.value,at})},stop(){}}}createGain(){return {gain:{value:0},connect(){}}}}
  Object.defineProperty(window,'AudioContext',{configurable:true,value:MockAudio});Object.defineProperty(navigator,'vibrate',{configurable:true,value:()=>true});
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
 // Same exact two exercises, 15/20 s, one set each as browser-interval-trainer.
 const stage=label=>p.waitForFunction(label=>document.querySelector('#interval-stage')?.textContent===label,label);
 const advance=async seconds=>{while(seconds>0){const n=Math.min(seconds,10);seconds-=n;await p.evaluate(n=>{wallOffset+=n*1000;monoOffset+=n*1000},n);await p.waitForTimeout(430)}};
 const ready=async width=>{await p.setViewportSize({width,height:844});await p.locator('#interval-card').scrollIntoViewIfNeeded();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));for(const btn of await p.locator('#interval-card button:visible').all()){const r=await btn.boundingBox();assert.ok(r.width>=43&&r.height>=43)}};
 await p.locator('#interval-work').selectOption('15');await p.locator('#interval-rest').fill('20');await p.locator('#interval-sets').selectOption('1');
 assert.match(await p.locator('#interval-preview').innerText(),/2 intervalos · 00:50/);
 if(!isWebkit){await mkdir('demo-preview',{recursive:true});for(const width of [320,390]){await ready(width);await p.locator('#interval-card').screenshot({path:'demo-preview/treino-pronto-'+width+'.png'});}}
 await p.locator('#interval-start').click();await stage('TRABALHO');assert.match(await p.locator('#interval-exercise').innerText(),/Flexão.*Série 1 de 1/);
 if(!isWebkit){for(const width of [320,390]){await ready(width);await p.locator('#interval-card').screenshot({path:'demo-preview/treino-trabalho-'+width+'.png'});}}
 await advance(5);await p.locator('#interval-pause').click();await stage('PAUSADO');const remaining=await p.locator('#interval-face').innerText();await advance(10);assert.equal(await p.locator('#interval-face').innerText(),remaining);
 await p.locator('#interval-resume').click();await stage('TRABALHO');await advance(10);await stage('DESCANSO');assert.match(await p.locator('#interval-exercise').innerText(),/Próxima: Prancha/);assert.match(await p.locator('#interval-progress').innerText(),/^1 de 2/);
 if(!isWebkit)await p.locator('#interval-card').screenshot({path:'demo-preview/treino-descanso-390.png'});
 await advance(20);await stage('TRABALHO');assert.match(await p.locator('#interval-exercise').innerText(),/Prancha.*Série 1 de 1/);await advance(15);await stage('CONCLUÍDO');assert.match(await p.locator('#interval-progress').innerText(),/^2 de 2/);
 assert.equal(await p.locator('#demo-series-count').textContent(),'0/6 séries');assert.equal(await p.locator('#demo-save').isDisabled(),true);assert.deepEqual(await p.evaluate(()=>demoTones.map(t=>t.hz)),[440,900,900,660,900]);
 p.once('dialog',d=>d.dismiss());await p.locator('#interval-apply').click();assert.equal(await p.locator('#demo-series-count').textContent(),'0/6 séries');
 p.once('dialog',d=>d.accept());await p.locator('#interval-apply').click();assert.equal(await p.locator('#demo-series-count').textContent(),'2/6 séries');await p.locator('#demo-save').click();assert.ok(await p.locator('#demo-saved').isVisible());assert.deepEqual(await p.evaluate(()=>window.demoCalls),{get:0,set:0,remove:0,clear:0,idb:0});assert.equal(await p.evaluate(()=>window.demoOriginalRaw()),before);
 await p.locator('[data-action="demoReset"]').click();assert.equal(await p.locator('#demo-series-count').textContent(),'0/6 séries');await stage('PRONTO');assert.equal(await p.locator('#interval-sets').inputValue(),'plan');
 await p.locator('#interval-work').selectOption('custom');await p.locator('#interval-custom').fill('7');await p.locator('#interval-rest').fill('0');await p.locator('#interval-sets').selectOption('1');await p.locator('#interval-start').click();await advance(7);await stage('TRABALHO');assert.match(await p.locator('#interval-exercise').innerText(),/Prancha/);await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});await stage('PAUSADO');await advance(20);assert.match(await p.locator('#interval-progress').innerText(),/^1 de 2/);await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});await p.locator('#interval-stop').click();await stage('ENCERRADO');
 await p.locator('[data-action="demoReset"]').click();await stage('PRONTO');
 assert.deepEqual(await p.evaluate(()=>window.demoCalls),{get:0,set:0,remove:0,clear:0,idb:0});assert.equal(await p.evaluate(()=>window.demoOriginalRaw()),before);
 const links=await p.locator('a').evaluateAll(a=>a.map(x=>x.getAttribute('href')));assert.ok(links.every(x=>x.startsWith('./')||x.startsWith('#')));
 const axe=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();assert.deepEqual(axe.violations.map(v=>v.id),[]);
 for(const width of [320,390]){await p.setViewportSize({width,height:844});await p.evaluate(()=>{document.documentElement.style.fontSize='200%';});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'reflow '+width);}
 await p.evaluate(()=>{document.documentElement.style.fontSize='';});await p.setViewportSize({width:390,height:844});await p.reload();await p.locator('#demo-metrics .metric').first().waitFor();
 assert.deepEqual(await p.evaluate(()=>window.demoCalls),{get:0,set:0,remove:0,clear:0,idb:0});assert.equal(await p.evaluate(()=>window.demoOriginalRaw()),before);
 if(!isWebkit){await mkdir('demo-preview',{recursive:true});await p.screenshot({path:'demo-preview/bjj-demo-390.png',fullPage:true});await p.setViewportSize({width:1280,height:900});await p.screenshot({path:'demo-preview/bjj-demo-desktop.png',fullPage:true});}
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('Demonstração fictícia: entrada real offline, mesmo timer físico 15/20 e avançar exercício, pausa, sinais, confirmar/salvar/resetar sem gravação, 320/390 a 200%, axe, zero leituras/escritas storage/IDB e rede externa, screenshots sintéticos: OK');
 await c.close();
}finally{await b.close();}
