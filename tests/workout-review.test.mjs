import test from 'node:test';
import assert from 'node:assert/strict';
import {makeIntervals,intervalReviewRows,reviewedIntervals,startIntervals,stopIntervals,observeIntervals} from '../interval-trainer.mjs';
import {monthReport,monthReportHtml} from '../reports.mjs';
test('revisão parcial somente de intervalos já observados, sem contar fase incompleta',()=>{
 const clock=ms=>({mono:ms,wall:ms}),plan=[{id:'0',name:'A',sets:2},{id:'1',name:'B',sets:1}];
 let t=makeIntervals(plan,5,0);assert.deepEqual(intervalReviewRows(t),[]);assert.equal(reviewedIntervals(t,{'0':1}),null);
 t=startIntervals(t,clock(0));t=observeIntervals(t,clock(5000)).timer;t=observeIntervals(t,clock(10000)).timer;t=stopIntervals(t,clock(11000));
 assert.deepEqual(intervalReviewRows(t),[{id:'0',name:'A',count:2}]);
 assert.equal(reviewedIntervals(t,{'1':1}),null);assert.equal(reviewedIntervals(t,{'0':3}),null);assert.equal(reviewedIntervals(t,{'0':1.5}),null);assert.equal(reviewedIntervals(t,{'0':'1'}),null);assert.equal(reviewedIntervals(t,{'0':0}),null);
 assert.deepEqual({...reviewedIntervals(t,{'0':1})},{'0':1});assert.deepEqual({...reviewedIntervals(t,{'0':2})},{'0':2});
});
test('esforço mensal separado, ausência não é zero, registros anteriores não sofrem mutação',()=>{
 const rows=[{type:'bjj',date:'2026-12-01',duration:60,rpe:7},{type:'bjj',date:'2026-12-02',duration:30},{type:'fisico',date:'2026-12-01',duration:25,rpe:4},{type:'fisico',date:'2026-12-02',duration:15},{type:'fisico',date:'2026-12-10',duration:99,rpe:10}];
 const raw=JSON.stringify(rows),r=monthReport(rows,'2026-12',new Date(2026,11,2,12));
 assert.deepEqual(r.effortByType,{bjj:{n:1,population:2,mean:7},physical:{n:1,population:2,mean:4}});
 assert.equal(r.futureExcluded,1);assert.match(monthReportHtml(r),/Esforço BJJ \(1–10\)<\/td><td>7 \(1\/2 informados\)/);assert.match(monthReportHtml(r),/Esforço físico \(1–10\)<\/td><td>4 \(1\/2 informados\)/);
 assert.equal(JSON.stringify(rows),raw);
});

import {injuryFor} from '../injuries.mjs';
test('alertas de lombar das fichas legadas também aparecem na exclusão',()=>{
 const lesion=[{id:'x',area:'lombar',pain:4}];
 for(const id of ['prancha','deadbug','ponte-gluteo','shrimp','gato-vaca'])assert.equal(injuryFor(id,lesion).level,'evitar');
 assert.equal(injuryFor('remada-elastico',[{id:'y',area:'ombro',pain:4}]).level,'evitar');
});
