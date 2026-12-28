import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';import {EXERCISES} from '../core.mjs';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
const seed={schema:1,profile:{name:'Fixture navegação',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'nav1',type:'bjj',date:'2026-12-20',duration:45,rounds:2,rpe:5,given:[],taken:['f-armlock-guarda'],worked:[]}],workout:null};
try{
 const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage();await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});await c.setOffline(true);
 const before=await p.evaluate(()=>({records:Object.fromEntries(Object.entries(localStorage)),nativeHistory:history.length,url:location.href}));
 const returned=[];
 const detailRoundTrip=async(opener,back,check)=>{
  await opener.scrollIntoViewIfNeeded();await opener.focus();await p.waitForTimeout(80);
  const original=await opener.evaluate(e=>({scroll:window.scrollY,action:e.dataset.action,id:e.dataset.id,focus:document.activeElement===e}));assert.ok(original.focus);
  await p.keyboard.press('Enter');await p.locator(back).waitFor();await p.locator(back).focus();await p.keyboard.press('Enter');
  await opener.waitFor();await p.waitForTimeout(100);await check();
  const result=await opener.evaluate(e=>{const r=e.getBoundingClientRect(),top=document.querySelector('.topbar')?.getBoundingClientRect().bottom||0,bottom=document.querySelector('.bottom-nav')?.getBoundingClientRect().top||innerHeight;return {scroll:window.scrollY,action:e.dataset.action,id:e.dataset.id,focus:document.activeElement===e,visible:r.top+r.height/2>=top&&r.top+r.height/2<=bottom};});
  assert.equal(result.id,original.id);assert.equal(result.action,original.action);assert.ok(result.focus&&result.visible,JSON.stringify({original,result}));
  assert.ok(original.scroll<80||Math.abs(result.scroll-original.scroll)<100,'posição não preservada '+JSON.stringify({original,result}));returned.push({action:original.action,id:original.id,from:original.scroll,to:result.scroll});
 };
 await p.locator('[data-tab="exercicios"]').click();await p.locator('[data-action="libMode"][data-mode="mapa"]').click();
 await p.locator('#map-pos .pill-row [data-action="mapGo"][data-pos="montada"]').click();
 await detailRoundTrip(p.locator('#map-pos button[data-action="techView"]').first(),'[data-action="techBack"]',async()=>{
  assert.equal(await p.locator('[data-action="libMode"][data-mode="mapa"]').getAttribute('aria-pressed'),'true');assert.ok(await p.locator('#map-pos .pill-row [data-pos="montada"]').evaluate(e=>e.classList.contains('on')));
 });
 await p.locator('[data-action="libMode"][data-mode="tecnicas"]').click();await p.locator('#tech-search').fill('guarda');
 const technique=p.locator('#tech-list button[data-action="techView"]').last();
 await detailRoundTrip(technique,'[data-action="techBack"]',async()=>{assert.equal(await p.locator('#tech-search').inputValue(),'guarda');assert.equal(await p.locator('[data-action="libMode"][data-mode="tecnicas"]').getAttribute('aria-pressed'),'true');});
 await p.locator('[data-action="libMode"][data-mode="exercicios"]').click();
 const ex=EXERCISES[0];await p.locator('#filter-ex').selectOption(ex.category);await p.locator('#search-ex').fill(ex.name);
 await detailRoundTrip(p.locator('#catalog-list button[data-action="exercise"][data-id="'+ex.id+'"]'),'[data-action="backExercise"]',async()=>{assert.equal(await p.locator('#filter-ex').inputValue(),ex.category);assert.equal(await p.locator('#search-ex').inputValue(),ex.name);assert.equal(await p.locator('[data-action="libMode"][data-mode="exercicios"]').getAttribute('aria-pressed'),'true');});
 await p.locator('[data-tab="plano"]').click();
 await detailRoundTrip(p.locator('main button[data-action="exercise"]').first(),'[data-action="backExercise"]',async()=>{assert.ok(await p.locator('[data-tab="plano"]').evaluate(e=>e.classList.contains('selected')));});
 await p.locator('[data-tab="evolucao"]').click();if(!await p.locator('#progress-more').evaluate(e=>e.open))await p.locator('#progress-more>summary').click();const direct=p.locator('main button[data-action="techView"]').first();
 await detailRoundTrip(direct,'[data-action="techBack"]',async()=>{assert.ok(await p.locator('[data-tab="evolucao"]').evaluate(e=>e.classList.contains('selected')));});
 const after=await p.evaluate(()=>({records:Object.fromEntries(Object.entries(localStorage)),nativeHistory:history.length,url:location.href}));assert.deepEqual(after,before);
 // Abandonar uma ficha pela barra e abrir outra não restaura origem anterior.
 await p.locator('[data-tab="exercicios"]').click();await p.locator('[data-action="libMode"][data-mode="mapa"]').click();await p.locator('#map-pos button[data-action="techView"]').first().click();await p.locator('[data-tab="inicio"]').click();
 await p.locator('[data-tab="plano"]').click();await p.locator('main button[data-action="exercise"]').first().click();await p.locator('[data-action="backExercise"]').click();assert.ok(await p.locator('[data-tab="plano"]').evaluate(e=>e.classList.contains('selected')));
 // Se a própria ficha deixa de corresponder ao filtro por uma edição explícita,
 // o retorno não tenta focar um elemento diferente nem altera o histórico.
 await p.locator('[data-tab="exercicios"]').click();await p.locator('[data-action="libMode"][data-mode="tecnicas"]').click();await p.locator('#tech-search').fill('');await p.locator('#tech-status').selectOption('0');
 const disappearing=p.locator('#tech-list button[data-action="techView"]').first(),id=await disappearing.getAttribute('data-id');await disappearing.click();
 await p.locator('[data-action="techSetStatus"][data-id="'+id+'"][data-status="1"]').click();await p.locator('[data-action="techBack"]').click();
 assert.equal(await p.locator('#tech-status').inputValue(),'0');assert.equal(await p.locator('#tech-list button[data-id="'+id+'"]').count(),0);assert.equal(await p.evaluate(()=>document.activeElement.id),'content');
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')).history),seed.history);
 console.log('DETAIL-RETURN: '+JSON.stringify(returned)+'; modo, filtros, foco, scroll, origem direta, histórico nativo e dados preservados.');
 await c.close();
}finally{await browser.close();}
