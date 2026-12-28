import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';
const browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch({headless:true});
try{
 for(const [zone,unknown] of [['America/Sao_Paulo',false],['UTC',false],['America/New_York',false],['UTC',true]]){
  const c=await browser.newContext({viewport:{width:390,height:844},timezoneId:zone});
  await c.addInitScript(unknown=>{
   if(unknown){const original=Intl.DateTimeFormat.prototype.resolvedOptions;Intl.DateTimeFormat.prototype.resolvedOptions=function(){return {...original.call(this),timeZone:undefined};};}
   if(!localStorage.getItem('calistenia_bjj_v1')){
    const d=new Date(),iso=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'),last=new Date(d.getFullYear(),d.getMonth(),d.getDate()+6);
    const s={schema:1,profile:{name:'Fixture fuso',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[],workout:null,plan:{id:'tzplan',name:'Fixture',start:iso(d),end:iso(last),length:'semana',slots:[{id:'tzslot',kind:'bjj',label:'Fixture',start:'23:30',end:'00:20',days:[d.getDay()]}],log:{}},reminders:{enabled:false,time:'23:30',days:[0,1,2,3,4,5,6],duration:90,water:false,waterInterval:180,notify:false}};
    localStorage.setItem('calistenia_bjj_v1',JSON.stringify(s));
   }
   window.open=(url)=>{window.calendarCaptured=String(url);return null;};
  },unknown);
  const p=await c.newPage(),external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8765/'))external.push(r.url());});
  await p.goto('http://127.0.0.1:8765/');await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});await c.setOffline(true);
  const seed=await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1'));const plan=JSON.parse(seed).plan;const reported=await p.evaluate(()=>Intl.DateTimeFormat().resolvedOptions().timeZone);const expected=unknown?null:reported;if(!unknown){if(zone==='UTC')assert.ok(['UTC','Etc/UTC','Etc/GMT'].includes(reported));else assert.equal(reported,zone);}
  await p.locator('[data-tab="plano"]').click();const planLink=p.locator('a[href*="calendar.google.com/calendar/render"]').first();
  const link=new URL(await planLink.getAttribute('href'));assert.equal(link.searchParams.get('ctz'),expected);
  const start=plan.start.replace(/-/g,'');const next=new Date(plan.start+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);const rollover=next.toISOString().slice(0,10).replace(/-/g,'');
  assert.equal(link.searchParams.get('dates'),start+'T233000/'+rollover+'T002000');assert.match(link.searchParams.get('recur'),/UNTIL=/);
  const note=p.locator('#plan-card .calendar-zone-note').first();assert.match(await note.innerText(),unknown?/Fuso.*não identificado/:new RegExp(reported.replace('/','\\/')));
  assert.equal(await p.evaluate(()=>window.calendarCaptured),undefined);
  await p.locator('#settings-shortcut').click();await p.locator('[data-action="navigate"][data-to="rotina"]').first().click();
  assert.match(await p.locator('.calendar-zone-note').first().innerText(),unknown?/Fuso.*não identificado/:new RegExp(reported.replace('/','\\/')));
  await p.locator('[data-action="calendar"]').click();const captured=await p.evaluate(()=>window.calendarCaptured);assert.ok(captured);
  const reminder=new URL(captured);assert.equal(reminder.searchParams.get('ctz'),expected);
  const dates=reminder.searchParams.get('dates');assert.match(dates,/^\d{8}T233000\/\d{8}T010000$/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('calistenia_bjj_v1')),seed);assert.deepEqual(external,[]);
  console.log('CALENDÁRIO FUSO: '+(unknown?'desconhecido/omitido':zone)+', virada civil, link somente capturado na ação explícita, sem rede ou escrita.');
  await c.close();
 }
}finally{await browser.close();}
