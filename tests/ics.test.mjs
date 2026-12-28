import test from 'node:test';
import assert from 'node:assert/strict';
import {formatIcs,icsText} from '../ics-utils.mjs';
import {planIcs} from '../schedule.mjs';
import {calendarIcs} from '../gamification.mjs';
test('iCalendar dobrado em até 75 bytes; não injeta linha com CR/LF',()=>{
 const long='Descrição: '+('ação '.repeat(40));
 const content=formatIcs(['DESCRIPTION:'+icsText(long+'\r\nSUMMARY:INJETADO')]);
 assert.ok(content.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75));
 assert.equal(content.replace(/\r\n[ \t]/g,''),'DESCRIPTION:'+icsText(long+'\r\nSUMMARY:INJETADO')+'\r\n');
 assert.ok(!content.includes('\r\nSUMMARY:INJETADO'));
 const p={id:'p\r\nx',name:'Plano açõ es',start:'2026-12-28',end:'2026-12-28',length:'dia',slots:[{id:'s\r\nx',kind:'bjj',label:'calistenia\r\nSUMMARY:INJETADO',start:'23:00',end:'23:45',days:[1]}]};
 const ics=planIcs(p,'https://example.test/BJJ-evolucao/');
 assert.ok(ics.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75));
 assert.ok(!ics.includes('\r\nSUMMARY:INJETADO'));
 assert.match(ics.replace(/\r\n[ \t]/g,''),/UID:s%0D%0Ax-p%0D%0Ax@bjj-evolucao/);
});
test('rotina às 23h de segunda mantém segunda e horário local na recorrência',()=>{
 process.env.TZ='America/Sao_Paulo';
 const now=new Date('2026-12-28T12:00:00-03:00');
 const ics=calendarIcs({enabled:true,days:[1],time:'23:00',duration:40},now).replace(/\r\n[ \t]/g,'');
 assert.match(ics,/DTSTART:20261228T230000\r\n/);
 assert.match(ics,/DTEND:20261228T234000\r\n/);
 assert.match(ics,/RRULE:FREQ=WEEKLY;BYDAY=MO/);
});
