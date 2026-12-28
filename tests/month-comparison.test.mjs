import test from 'node:test';
import assert from 'node:assert/strict';
import {monthlyComparison,comparisonRows,comparisonDescription,monthlyComparisonHtml} from '../reports.mjs';

test('mês em curso compara dia equivalente anterior, sem projetar nem incluir futuro',()=>{
 const h=[{type:'bjj',date:'2027-03-01',duration:'75',rounds:0,rpe:7},{type:'fisico',date:'2027-03-01',duration:0},{type:'bjj',date:'2027-02-01',duration:60,rounds:2,rpe:5},{type:'bjj',date:'2027-02-02',duration:90,rpe:9},{type:'bjj',date:'2027-03-02',duration:100,rounds:4}],raw=JSON.stringify(h);
 const c=monthlyComparison(h,'2027-03',new Date(2027,2,1,8));
 assert.equal(c.status,'em curso');assert.equal(c.selected.to,'2027-03-01');assert.equal(c.previous.to,'2027-02-01');
 assert.deepEqual([c.selected.sessions,c.previous.sessions,c.futureExcluded,c.selected.daysRecorded,c.selected.daysWithoutRecord],[2,1,1,1,0]);
 assert.deepEqual(c.selected.duration,{n:1,population:2,total:75,mean:75});
 assert.deepEqual(c.selected.rounds,{n:1,population:1,total:0,mean:0});
 assert.deepEqual(c.selected.rpe,{n:1,population:2,total:7,mean:7});
 assert.equal(c.selected.physicalDuration.total,null);assert.equal(c.selected.restDays,null);
 const rows=comparisonRows(c);
 assert.deepEqual(rows.find(x=>x.label==='Rolas registradas'),{label:'Rolas registradas',selected:'0 (1/1)',previous:'2 (1/1)'});
 assert.deepEqual(rows.find(x=>x.label==='RPE médio (1–10)'),{label:'RPE médio (1–10)',selected:'7,0 (1/2)',previous:'5,0 (1/1)'});
 assert.equal(JSON.stringify(h),raw);
});
test('virada do ano, fevereiro bissexto e dias desiguais aparecem no recorte real',()=>{
 const leap=monthlyComparison([],'2028-03',new Date(2028,2,31,23));
 assert.equal(leap.status,'em curso');assert.equal(leap.selected.calendarDays,31);assert.equal(leap.previous.calendarDays,29);assert.ok(leap.unequalDays);assert.match(comparisonDescription(leap),/números de dias diferentes/);
 const closed=monthlyComparison([],'2027-01',new Date(2027,1,1,8));
 assert.equal(closed.status,'fechado');assert.equal(closed.selected.calendarDays,31);assert.equal(closed.previous.month,'2026-12');assert.equal(closed.previous.to,'2026-12-31');
 const nonLeap=monthlyComparison([],'2027-03',new Date(2027,3,1,0));
 assert.equal(nonLeap.previous.calendarDays,28);
 assert.throws(()=>monthlyComparison([],'2026-13'),/Mês/);
});
test('período sem registros não vira descanso, zero rolas explícito difere de ausência',()=>{
 const c=monthlyComparison([{type:'bjj',date:'2026-11-30',duration:60},{type:'bjj',date:'2026-11-30',duration:50,rounds:0}], '2026-12',new Date(2027,0,1,12));
 assert.equal(c.selected.sessions,0);assert.equal(c.selected.daysWithoutRecord,31);assert.equal(c.selected.restDays,null);
 assert.equal(c.selected.duration.total,null);assert.equal(c.selected.rpe.mean,null);assert.equal(c.selected.rounds.total,null);
 assert.deepEqual(c.previous.rounds,{n:1,population:2,total:0,mean:0});
 assert.equal(c.previous.daysRecorded,1);assert.equal(c.previous.daysWithoutRecord,29);
 assert.match(comparisonDescription(c),/sem registro, não necessariamente sem treino/);
 const html=monthlyComparisonHtml(c);assert.match(html,/não significam dias de descanso/);assert.match(html,/Sem registros/);assert.match(html,/0 \(1\/2\)/);
});
test('mês futuro não tem dias observados, mas registros futuros são sinalizados',()=>{
 const h=[{type:'bjj',date:'2027-04-01',duration:60}];
 const c=monthlyComparison(h,'2027-04',new Date(2027,2,1,12));
 assert.equal(c.status,'futuro');assert.equal(c.selected,null);assert.equal(c.previous,null);assert.equal(c.futureExcluded,1);
 assert.deepEqual(comparisonRows(c),[]);assert.match(monthlyComparisonHtml(c),/Mês futuro ainda não observado/);
});
test('30 mil registros: amostra exata, duração zero não vira medida, exportação sem dados privados',()=>{
 const h=Array.from({length:30000},(_,i)=>({type:i%2?'bjj':'fisico',date:'2026-12-'+String(i%30+1).padStart(2,'0'),duration:i%3===0?0:300,rounds:i%4===1?0:undefined,rpe:i%5===0?8:undefined,note:'PRIVATE_SYNTHETIC_NOTE',partners:[{name:'PRIVATE_SYNTHETIC_PARTNER'}]}));
 const raw=JSON.stringify(h),c=monthlyComparison(h,'2026-12',new Date(2027,0,1,12));
 const s=c.selected;assert.deepEqual([s.sessions,s.calendarDays,s.daysRecorded,s.daysWithoutRecord,s.bjj,s.physical],[30000,31,30,1,15000,15000]);
 assert.deepEqual(s.duration,{n:20000,population:30000,total:6000000,mean:300});
 assert.deepEqual(s.rounds,{n:7500,population:15000,total:0,mean:0});
 assert.deepEqual(s.rpe,{n:6000,population:30000,total:48000,mean:8});
 assert.equal(c.previous.sessions,0);assert.equal(s.restDays,null);assert.equal(JSON.stringify(h),raw);
 const html=monthlyComparisonHtml(c);assert.ok(!html.includes('PRIVATE_SYNTHETIC'));assert.match(html,/n\/total/);assert.match(html,/<th scope="row">/);
});
