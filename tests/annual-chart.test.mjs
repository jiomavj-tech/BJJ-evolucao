import test from 'node:test';import assert from 'node:assert/strict';import {buckets,PERIODS,METRICS,metricDisplay,dataTable,COLORS} from '../charts.mjs';
test('12 meses civis: virada do ano, fevereiro bissexto, ausência e futuro',()=>{
 const history=[
 {date:'2023-03-31',type:'bjj',duration:15,sweeps:9},
 {date:'2023-04-01',type:'bjj',duration:30,sweeps:0},
 {date:'2023-12-31',type:'fisico',duration:20},
 {date:'2024-02-29',type:'bjj',duration:45},
 {date:'2024-03-10',type:'bjj',duration:50,sweeps:2},
 {date:'2024-03-11',type:'bjj',duration:60,sweeps:49}];
 const now=new Date(2024,2,10,12),group=buckets(history,'12m',now);
 assert.equal(PERIODS['12m'],'12 meses');assert.equal(group.length,12);
 assert.equal(group[0].from,'2023-04-01');assert.equal(group.at(-1).to,'2024-03-31');assert.equal(group.find(k=>k.label==='fev').to,'2024-02-29');
 assert.equal(group.reduce((n,k)=>n+k.sessions.length,0),4);assert.equal(group.find(k=>k.label==='fev').sessions.length,1);
 assert.equal(group.find(k=>k.label==='mai').sessions.length,0);assert.equal(METRICS.sweeps.coverage(group[0]).total,0);
 assert.equal(METRICS.sweeps.coverage(group.find(k=>k.label==='fev')).total,null);
 assert.match(metricDisplay('sweeps',group.find(k=>k.label==='fev')),/—/);
 assert.equal(METRICS.sweeps.coverage(group.at(-1)).total,2);
 const table=dataTable(group,[{metric:'bjj',color:COLORS.c1}]);assert.match(table,/abr\/2023/);assert.match(table,/mar\/2024/);assert.match(table,/scope="row"/);
 assert.deepEqual(history.map(s=>s.date),['2023-03-31','2023-04-01','2023-12-31','2024-02-29','2024-03-10','2024-03-11']);
});
test('30 mil registros sintéticos: agrupamento anual soma exatamente sem alterar registros',()=>{
 const history=Array.from({length:30000},(_,i)=>({id:'f'+i,date:'2024-'+String(i%12+1).padStart(2,'0')+'-01',type:i%2?'fisico':'bjj',duration:30}));
 const start=performance.now(),groups=buckets(history,'12m',new Date(2024,11,31,12)),elapsed=performance.now()-start;
 assert.equal(groups.length,12);assert.equal(groups.reduce((n,k)=>n+k.sessions.length,0),30000);
 assert.equal(groups.reduce((n,k)=>n+METRICS.minBjj.value(k)+METRICS.minFis.value(k),0),900000);assert.equal(history[0].id,'f0');assert.equal(history.at(-1).id,'f29999');
 console.log('ANUAL-30K: '+Math.round(elapsed)+'ms de agrupamento em runner; não mede dispositivo físico.');
});
