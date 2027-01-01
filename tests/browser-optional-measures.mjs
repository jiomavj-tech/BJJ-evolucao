import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 const c=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,timezoneId:'UTC'});
 // Six synthetic same-month records: freeze mid-month so Jan 1 / month boundaries do not change the intended coverage assertion.
 const fixed=new Date('2027-01-15T12:00:00Z');
 const day=n=>{const d=new Date(fixed);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
 const legacy={id:'legacy',type:'bjj',date:day(-2),title:'Aula legado',duration:45,note:'',plan:'referencia-legada'};
 const zero={id:'zero',type:'bjj',date:day(-1),title:'Aula zero',duration:40,rounds:0,sweeps:0,passes:0,takedowns:0,rpe:5,kind:'nogi',note:''};
 const sl=(id,start,end)=>({id,kind:'bjj',start,end,days:[0,1,2,3,4,5,6]});
 const plan={id:'p',name:'Confirmação opcional',start:day(-3),end:day(-3),length:'dia',slots:[sl('a','07:00','08:00'),sl('b','09:00','10:00')],log:{}};
 const s={schema:1,profile:{name:'Fixture medidas',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[legacy,zero],plan,workout:null};
 await c.addInitScript(s=>{if(!localStorage.getItem('calistenia_bjj_v1'))localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));},s);
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(fixed);await p.goto('http://127.0.0.1:8765/');
 const raw=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('calistenia_bjj_v1')));
 const absent=(r,fields=['rounds','sweeps','passes','takedowns','rpe','kind'])=>{for(const k of fields)assert.equal(Object.hasOwn(r,k),false,k+' deve ficar ausente');};
 const fields=['rounds','sweeps','passes','takedowns'],blank=async()=>{for(const k of [...fields,'rpe','kind'])assert.equal(await p.locator('#bjj-'+k).inputValue(),'');};
 const save=()=>p.locator('#bjj-form button[type="submit"]').click();
 await p.locator('[data-tab="diario"]').click();
 const edit=id=>p.locator('#diary-history-results [data-action="editSession"][data-id="'+id+'"]').click();
 await edit('legacy');await blank();await p.locator('#bjj-note').fill('Observação sem inventar medidas');await save();
 let x=await raw();absent(x.history.find(r=>r.id==='legacy'));assert.equal(x.history.find(r=>r.id==='legacy').plan,'referencia-legada');assert.equal(x.history.find(r=>r.id==='legacy').note,'Observação sem inventar medidas');
 await edit('zero');for(const k of fields)assert.equal(await p.locator('#bjj-'+k).inputValue(),'0');assert.equal(await p.locator('#bjj-kind').inputValue(),'nogi');assert.equal(await p.locator('#bjj-rpe').inputValue(),'5');
 await p.locator('#bjj-note').fill('Zero preservado');await save();x=await raw();for(const k of fields)assert.equal(x.history.find(r=>r.id==='zero')[k],0);assert.equal(x.history.find(r=>r.id==='zero').kind,'nogi');
 // Novo diário: valores opcionais não preenchidos não viram zeros.
 await blank();await p.locator('#bjj-note').fill('Nova aula sem métricas');await save();x=await raw();absent(x.history.at(-1));
 // Zero informado explicitamente é gravado, inclusive ausência real de rolas.
 for(const k of fields)await p.locator('#bjj-'+k).fill('0');await p.locator('#bjj-rpe').selectOption('6');await p.locator('#bjj-kind').selectOption('kimono');await p.locator('#bjj-note').fill('Nova aula com zeros');await save();x=await raw();for(const k of fields)assert.equal(x.history.at(-1)[k],0);assert.equal(x.history.at(-1).kind,'kimono');
 // Confirmação rápida: parceiro não implica rolas, e nenhum kimono/zero técnico é presumido.
 await p.locator('[data-tab="inicio"]').click();await p.locator('[data-action="planDone"][data-key="'+day(-3)+'|a"]').click();
 assert.equal(await p.locator('#pc-rounds').inputValue(),'');assert.equal(await p.locator('#pc-kind').inputValue(),'');assert.equal(await p.locator('#pc-rpe').inputValue(),'');
 await p.locator('#pt-name').fill('Parceiro sintético');await p.locator('#plan-confirm-form [data-action="partnerAdd"]').click();await p.locator('#plan-confirm-form button[value="save"]').click();
 x=await raw();const quick=x.history.at(-1);absent(quick);assert.equal(quick.partners.length,1);assert.equal(x.plan.log[day(-3)+'|a'].id,quick.id);
 // Tipo e zero de rolas explicitamente selecionados permanecem; contadores não perguntados continuam ausentes.
 await p.locator('[data-action="planDone"][data-key="'+day(-3)+'|b"]').click();await p.locator('#pc-rounds').fill('0');await p.locator('#pc-kind').selectOption('nogi');await p.locator('#pc-rpe').selectOption('7');await p.locator('#plan-confirm-form button[value="save"]').click();x=await raw();
 assert.equal(x.history.at(-1).rounds,0);assert.equal(x.history.at(-1).kind,'nogi');assert.equal(x.history.at(-1).rpe,7);absent(x.history.at(-1),['sweeps','passes','takedowns']);assert.equal(x.history.length,6);
 await p.locator('[data-tab="evolucao"]').click();await p.locator('#progress-more > summary').click();
 assert.match(await p.locator('#progress-more').innerText(),/Raspagens · 2\/6 aulas/);assert.match(await p.locator('main').innerText(),/Rolas anotados · 3\/6 aulas/);
 const csvFor=async q=>{await p.locator('#history-search').fill(q);const next=p.waitForEvent('download');await p.locator('[data-action="historyCsv"]').click();const csv=await readFile(await (await next).path(),'utf8');return csv.split('\r\n')[1].split(';');};
 const l=await csvFor('Aula legado');for(const i of [4,5,7,11,12,13])assert.equal(l[i],'""',i+' sem valor');
 const z=await csvFor('Aula zero');for(const i of [4,11,12,13])assert.equal(z[i],'"0"',i+' zero explícito');
 await p.locator('#report-month').fill(day(0).slice(0,7));const dl=p.waitForEvent('download');await p.locator('[data-action="downloadMonthReport"]').click();const html=await readFile(await (await dl).path(),'utf8');assert.match(html,/0 \(3\/6 preenchidos\)/);assert.match(html,/0 \(2\/6 preenchidos\)/);
 const before=JSON.stringify((await raw()).history);await p.reload();await p.locator('[data-tab="diario"]').click();assert.equal(JSON.stringify((await raw()).history),before);assert.deepEqual(errors,[]);
 console.log('Branco vs zero, edição legado, parceiro sem inferir rolas, confirmação rápida/CSV e cobertura, reabertura preservada: OK');await c.close();
}finally{await browser.close();}
