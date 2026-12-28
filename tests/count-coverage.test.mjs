import test from 'node:test';import assert from 'node:assert/strict';
import {optionalInteger,knownCount,countCoverage,formatCoverageCount} from '../count-coverage.mjs';
import {bjjStats} from '../bjj.mjs';
import {monthReport,monthReportHtml} from '../reports.mjs';
import {METRICS,metricDisplay,dataTable} from '../charts.mjs';
import {DEFAULT_PROFILE,validateImport} from '../core.mjs';
import {weeklyLoad} from '../evolution.mjs';
const day='2026-12-26',now=new Date('2026-12-28T12:00:00');
const history=[
 {id:'legacy',type:'bjj',date:day,duration:50,title:'Sem medidas'},
 {id:'zero',type:'bjj',date:day,duration:45,rounds:0,sweeps:0,passes:0,takedowns:0,rpe:5,kind:'nogi'},
 {id:'known',type:'bjj',date:day,duration:30,rounds:3,sweeps:2,takedowns:1,rpe:8},
 {id:'physical',type:'fisico',date:day,duration:30,rounds:20,sweeps:40},
 {id:'future',type:'bjj',date:'2026-12-30',duration:20,rounds:7,sweeps:7}
];
test('ausência, zero e valor observado distintos; campos opcionais já autorizados pelo schema',()=>{
 assert.deepEqual(optionalInteger('',30),{ok:true,value:undefined});assert.deepEqual(optionalInteger('0',30),{ok:true,value:0});assert.equal(optionalInteger('31',30).ok,false);assert.equal(optionalInteger('0',10,1).ok,false);assert.equal(optionalInteger('5.5',50).ok,false);
 assert.ok(knownCount(history[1],'rounds'));assert.ok(!knownCount(history[0],'rounds'));
 assert.ok(validateImport({schema:1,profile:{...DEFAULT_PROFILE},history}));
});
test('cobertura usa apenas campos presentes em BJJ; zeros antigos não reclassificados',()=>{
 const raw=JSON.stringify(history),past=history.filter(s=>s.date<=day);
 assert.deepEqual(countCoverage(past,'rounds'),{n:2,population:3,total:3});
 assert.deepEqual(countCoverage(past,'passes'),{n:1,population:3,total:0});
 assert.equal(formatCoverageCount(countCoverage([history[0]],'passes')),'— (0/1 preenchidos)');
 const st=bjjStats(history,30,now);assert.equal(st.rounds,3);assert.equal(st.sweeps,2);assert.deepEqual(st.measurements.passes,{n:1,population:3,total:0});assert.equal(st.sessions,3);
 assert.equal(JSON.stringify(history),raw);
});
test('relatório, tabela de gráfico e carga informam cobertura sem inventar medidas',()=>{
 const r=monthReport(history,'2026-12',now);assert.equal(r.futureExcluded,1);assert.deepEqual(r.measurements.rounds,{n:2,population:3,total:3});assert.match(monthReportHtml(r),/0 \(1\/3 preenchidos\)/);
 const none={sessions:[history[0]],label:'sem medição'},zero={sessions:[history[1]],label:'zero explícito'};
 assert.equal(METRICS.sweeps.value(none),0);assert.equal(metricDisplay('sweeps',none),'— (0/1 preenchidos)');assert.equal(metricDisplay('sweeps',zero),'0 (1/1 preenchidos)');
 assert.match(dataTable([none,zero],[{metric:'sweeps'}]),/— \(0\/1 preenchidos\).*0 \(1\/1 preenchidos\)/);
 const load=weeklyLoad(history,now);assert.equal(load.rpeKnown,2);assert.equal(load.hard,1);assert.equal(load.bjj,3);
});
