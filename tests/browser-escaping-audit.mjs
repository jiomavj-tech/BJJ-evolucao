import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';import {readFile} from 'node:fs/promises';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
const now=new Date(),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+6);
const marker='<b data-bjj-probe>FICTÍCIO</b>',attr='" data-bjj-probe="x',note='=1+1 </textarea>'+marker;
const seed={schema:1,profile:{name:marker,belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:attr,type:'bjj',date:iso(now),duration:45,title:marker,note,rounds:2,rpe:5,given:[],taken:[],worked:['g-fechada'],partners:[{name:marker,belt:'azul',out:'emp'}]}],workout:null,
 belt:{promotions:[{id:attr,date:iso(now),belt:'azul',degrees:0,note:marker}],goals:[{id:attr,text:marker,done:false}],monthlyGoal:12},
 techniques:{'g-fechada':{status:1,focus:true,note:'</textarea>'+marker}},
 injuries:[{id:attr,area:'joelho',side:'direito',start:iso(now),pain:2,note:marker}],
 plan:{id:attr,name:marker,start:iso(now),end:iso(end),length:'semana',slots:[{id:attr,kind:'bjj',label:marker,start:'07:00',end:'08:00',days:[now.getDay()]}],log:{}}};
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,reducedMotion:'reduce'});
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},seed);
 const p=await c.newPage(),external=[],errors=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});await c.setOffline(true);
 const before=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));assert.ok(before.includes('data-bjj-probe'));
 const inert=async(label)=>{assert.equal(await p.locator('[data-bjj-probe]').count(),0,'marca HTML interpretada em '+label);assert.equal(await p.locator('.note.alert[role="alert"]').count(),0,'fixture deve ser válida em '+label);};
 await inert('início');await p.locator('#settings-shortcut').click();assert.equal(await p.locator('#p-name').inputValue(),marker);await inert('perfil');
 await p.locator('[data-tab="diario"]').click();await inert('diário');assert.ok((await p.locator('main').innerText()).includes(marker));
 await p.locator('[data-tab="plano"]').click();await inert('plano');assert.ok((await p.locator('#plan-card').innerText()).includes(marker));const link=p.locator('a[href*="calendar.google.com/calendar/render"]').first();assert.ok(new URL(await link.getAttribute('href')).searchParams.get('text').includes(marker));
 const icsPromise=p.waitForEvent('download');await p.locator('[data-action="planIcs"]').click();const ics=await readFile(await (await icsPromise).path(),'utf8');assert.match(ics,/BEGIN:VCALENDAR/);assert.ok(ics.includes('data-bjj-probe'));assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,1);
 await p.locator('[data-tab="exercicios"]').click();await p.locator('#tech-list button[data-id="g-fechada"]').click();assert.equal(await p.locator('#tech-note').inputValue(),'</textarea>'+marker);await inert('nota técnica');await p.locator('[data-action="techBack"]').click();
 await p.locator('[data-tab="evolucao"]').click();await inert('evolução');if(!await p.locator('#progress-more').evaluate(e=>e.open))await p.locator('#progress-more>summary').click();await inert('histórico/parceiro');assert.ok((await p.locator('#progress-more').innerText()).includes(marker));const partner=p.locator('section').filter({has:p.getByRole('heading',{name:'Parceiros mais frequentes'})});assert.ok((await partner.innerText()).includes(marker));
 for(const d of await p.locator('#progress-more details.history-detail').all())if(!await d.evaluate(e=>e.open))await d.locator('summary').click();
 await inert('histórico expandido');
 const csvPromise=p.waitForEvent('download');await p.locator('[data-action="historyCsv"]').click();const csv=await readFile(await (await csvPromise).path(),'utf8');assert.ok(csv.includes(marker));assert.ok(csv.includes("'=1+1"),'prefixo de fórmula deve ser desativado');
 await p.locator('[data-action="navigate"][data-to="faixa"]').first().click();await inert('faixa/metas');assert.ok((await p.locator('main').innerText()).includes(marker));
 await p.locator('[data-tab="evolucao"]').click();await p.locator('[data-action="navigate"][data-to="lesoes"]').first().click();await inert('lesões');assert.ok((await p.locator('main').innerText()).includes(marker));
 await p.locator('[data-tab="evolucao"]').click();if(!await p.locator('#progress-more').evaluate(e=>e.open))await p.locator('#progress-more>summary').click();const reportPromise=p.waitForEvent('download');await p.locator('[data-action="downloadMonthReport"]').click();const report=await readFile(await (await reportPromise).path(),'utf8');assert.doesNotMatch(report,/data-bjj-probe|FICTÍCIO/);
 assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),before);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('AUDITORIA TEXTO: marcas inertes escapadas em perfil/diário/plano/técnica/histórico/parceiro/faixa/metas/lesões; CSV fórmula desativada, ICS mantém texto sem evento extra, relatório omitindo privados, sem escrita/rede/erro.');
 await c.close();
}finally{await browser.close();}
