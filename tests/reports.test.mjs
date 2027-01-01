import test from 'node:test';
import assert from 'node:assert/strict';
import {monthReport,monthReportHtml,validMonth} from '../reports.mjs';
import {TECHNIQUES} from '../techniques.mjs';
test('resumo mensal conta apenas registros e omite dados pessoais',()=>{
 const id=TECHNIQUES[0].id;
 const rows=[{type:'bjj',date:'2026-11-01',duration:60,rounds:3,rpe:6,worked:[id,id],note:'SECRET_NOTE',partners:[{name:'SECRET_PARTNER'}]},{type:'fisico',date:'2026-11-01',duration:30,rpe:4},{type:'bjj',date:'2026-12-01',duration:99,rounds:4}];
 const r=monthReport(rows,'2026-11',new Date(2026,11,31,12));assert.deepEqual([r.total,r.days,r.minutes,r.bjj,r.physical,r.rounds,r.avgRpe],[2,1,90,1,1,3,5]);
 assert.equal(r.top[0].count,1);const html=monthReportHtml(r);assert.ok(!html.includes('SECRET_NOTE')&&!html.includes('SECRET_PARTNER'));assert.match(html,/11\/2026/);
 assert.equal(monthReport(rows,'2026-10',new Date(2026,11,31,12)).avgRpe,null);assert.equal(validMonth('2026-19'),false);
});

test('virada de mês e registros futuros não entram no total observado',()=>{
 const history=[{type:'bjj',date:'2026-12-31',duration:30,rounds:5},{type:'bjj',date:'2027-01-01',duration:40,rounds:0},{type:'bjj',date:'2027-01-02',duration:90,rounds:7}];
 const r=monthReport(history,'2027-01',new Date(2027,0,1,12));
 assert.deepEqual([r.total,r.bjj,r.minutes,r.rounds,r.futureExcluded],[1,1,40,0,1]);
 assert.equal(monthReport(history,'2026-12',new Date(2027,0,1,12)).rounds,5);
});
