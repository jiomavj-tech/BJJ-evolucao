import test from 'node:test';
import assert from 'node:assert/strict';
import {bjjStats,beltStats,currentBelt,monthSessions,techniqueHistory,validBjjSession} from '../bjj.mjs';
import {monthReport,monthReportHtml} from '../reports.mjs';
import {buckets,METRICS} from '../charts.mjs';
import {statuses,adherence} from '../schedule.mjs';
import {recordedSets} from '../evolution.mjs';
import {validateImport,DEFAULT_PROFILE} from '../core.mjs';
const now=new Date(2026,11,28,8),bjj=(date,overrides={})=>({type:'bjj',date,duration:60,rounds:5,...overrides});
test('legado, parcial, completo sem finalizações e numerador da amostra não se misturam',()=>{
 const h=[
  bjj('2026-12-27',{given:[],taken:[]}), // legado vazio: desconhecido
  bjj('2026-12-27',{given:['f-kimura','f-kimura'],taken:[]}), // legado positivo: prova apenas a anotação
  bjj('2026-12-28',{submissionsRecorded:true,rounds:2,given:[],taken:[]}), // zero explícito
  bjj('2026-12-28',{submissionsRecorded:true,rounds:3,given:['f-triangulo'],taken:['f-kimura']}),
  bjj('2026-12-28',{submissionsRecorded:false,rounds:4,given:['f-kimura'],taken:[]}),
  bjj('2026-12-28',{submissionsRecorded:true,rounds:0,given:['f-kimura'],taken:[]}), // sem denominador
  bjj('2026-12-29',{submissionsRecorded:true,rounds:10,given:['f-kimura'],taken:['f-kimura']})
 ];
 const raw=JSON.stringify(h),s=bjjStats(h,30,now),m=monthReport(h,'2026-12',now);
 assert.deepEqual([s.sessions,s.rounds,s.given,s.taken,s.roundsTracked,s.trackedGiven,s.trackedTaken,s.sessionsComplete,s.sessionsTracked,s.legacyUnknown,s.incompleteSessions],[6,19,5,1,5,1,1,3,2,2,1]);
 assert.deepEqual([m.total,m.futureExcluded,m.submissions.roundsTracked,m.submissions.trackedGiven],[6,1,5,1]);
 assert.match(monthReportHtml(m),/1 registro\(s\) com data futura/);assert.equal(raw,JSON.stringify(h));
 const alone=bjjStats([h[2]],30,now);assert.equal(alone.roundsTracked,2);assert.equal(alone.trackedGiven,0);
 const legacy=bjjStats([h[0],h[1]],30,now);assert.equal(legacy.roundsTracked,0);assert.equal(legacy.given,2);
 assert.equal(validBjjSession({submissionsRecorded:true}),false);
 assert.equal(validBjjSession({submissionsRecorded:true,given:[],taken:[]}),true);
 assert.equal(validBjjSession({submissionsRecorded:'true'}),false);
 assert.equal(validateImport({schema:1,profile:{...DEFAULT_PROFILE},history:h}),true);
});
test('datas futuras no histórico não são apagadas nem entram nos indicadores realizados',()=>{
 const h=[bjj('2026-12-28',{id:'today',worked:['g-fechada']}),bjj('2026-12-29',{id:'future',worked:['g-fechada']}),{id:'futurephys',type:'fisico',date:'2026-12-30',duration:30,items:[{id:'flexao',done:3}]}];
 const raw=JSON.stringify(h);
 assert.equal(monthSessions(h,now),1);
 assert.deepEqual(techniqueHistory(h,'g-fechada',now),{given:0,taken:0,worked:1});
 assert.equal(METRICS.bjj.value(buckets(h,'6m',now).at(-1)),1);
 assert.equal(METRICS.fisico.value(buckets(h,'6m',now).at(-1)),0);
 assert.equal(recordedSets(h,'flexao',now),0);
 const plan={id:'plan',name:'sintético',start:'2026-12-28',end:'2026-12-29',length:'semana',slots:[{id:'b',kind:'bjj',start:'07:00',end:'08:00',days:[1,2]}],log:{'2026-12-29|b':{s:'feito',id:'future'}}};
 assert.equal(statuses(plan,h,now).find(x=>x.date==='2026-12-29').status,'futuro');
 assert.equal(adherence(plan,h,now).done,1);
 assert.equal(JSON.stringify(h),raw);
});
test('sem graduação datada não há grau nem contagem presumidos; datas futuras não promovem',()=>{
 const h=[bjj('2026-12-27'),bjj('2026-12-28'),bjj('2026-12-29')],past={belt:'azul',degrees:1,date:'2026-12-27'},future={belt:'roxa',degrees:0,date:'2026-12-30'};
 const b=beltStats({promotions:[]},h,'azul',now);
 assert.deepEqual([b.belt,b.degrees,b.beltSince,b.sessionsSinceDegree,b.hoursSinceDegree,b.sessionsInBelt,b.sessionsAll],['azul',null,null,null,null,null,2]);
 assert.deepEqual(currentBelt({promotions:[past,future]},'azul',now),{belt:'azul',degrees:1,beltSince:'2026-12-27',degreeSince:'2026-12-27'});
 const s=beltStats({promotions:[past,future]},h,'azul',now);assert.equal(s.futurePromotions,1);assert.equal(s.sessionsSinceDegree,2);
 const futureOnly=beltStats({promotions:[future]},h,'azul',now);assert.equal(futureOnly.belt,'azul');assert.equal(futureOnly.sessionsSinceDegree,null);assert.equal(futureOnly.futurePromotions,1);
});
