import test from 'node:test';import assert from 'node:assert/strict';import {localCalendarZone} from '../calendar-timezone.mjs';import {calendarUrl,calendarIcs} from '../gamification.mjs';import {googleCalendarUrl,planIcs} from '../schedule.mjs';
const params=u=>new URL(u).searchParams;
test('fuso IANA informado, desconhecido/offset inválido sem inventar UTC',()=>{
 for(const z of ['America/Sao_Paulo','UTC','America/New_York','Etc/GMT+3'])assert.equal(localCalendarZone(()=>z),z);
 for(const z of [null,undefined,'Invalid/Zone','+03:00','https://foo','',true])assert.equal(localCalendarZone(()=>z),null);
 assert.equal(localCalendarZone(()=>{throw Error('indisponível');}),null);
});
test('links preservam datas civis e ICS local em Brasil, UTC, Nova York; virada e DST',()=>{
 const prior=process.env.TZ;
 try{
  for(const zone of ['America/Sao_Paulo','UTC','America/New_York']){
   process.env.TZ=zone;
   const slot={id:'slot1',kind:'bjj',label:'Fixture',start:'23:30',end:'00:20',days:[2]},plan={id:'p1',name:'Fixture',start:'2024-12-31',end:'2025-01-06',length:'semana',slots:[slot],log:{}};
   const link=params(googleCalendarUrl(plan,slot,'https://example.invalid/'));
   assert.equal(link.get('ctz'),zone);assert.equal(link.get('dates'),'20241231T233000/20250101T002000');assert.match(link.get('recur'),/BYDAY=TU;UNTIL=20250106/);
   const ics=planIcs(plan,'https://example.invalid/',new Date(2024,11,30,12));assert.match(ics,/DTSTART:20241231T233000/);assert.match(ics,/DTEND:20250101T002000/);assert.doesNotMatch(ics,/TZID|ctz/);
   const rem={time:'23:30',days:[2],duration:90};const r=params(calendarUrl(rem,new Date(2024,11,31,18)));assert.equal(r.get('ctz'),zone);assert.equal(r.get('dates'),'20241231T233000/20250101T010000');
   assert.match(calendarIcs(rem,new Date(2024,11,31,18)),/DTSTART:20241231T233000/);
  }
  process.env.TZ='America/New_York';
  const dst=params(calendarUrl({time:'01:30',days:[0],duration:90},new Date(2024,2,9,23)));assert.equal(dst.get('ctz'),'America/New_York');assert.equal(dst.get('dates'),'20240310T013000/20240310T040000');
 }finally{if(prior===undefined)delete process.env.TZ;else process.env.TZ=prior;}
});
