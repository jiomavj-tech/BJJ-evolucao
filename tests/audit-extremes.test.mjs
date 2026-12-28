import test from 'node:test';
import assert from 'node:assert/strict';
import {partnerStats,bjjStats,beltStats,validBeltState,techName} from '../bjj.mjs';
import {monthReport,monthReportHtml} from '../reports.mjs';
import {TECHNIQUES,aliasesFor,filterTechniques} from '../techniques.mjs';
import {gamification} from '../gamification.mjs';
import {validateImport,DEFAULT_PROFILE} from '../core.mjs';

test('nomes e IDs legados especiais são valores, não chaves de protótipo',()=>{
 const s={type:'bjj',date:'2026-12-28',duration:60,partners:[{name:'__proto__',belt:'azul',out:'fin'},{name:'constructor',belt:'azul',out:'emp'}],worked:['constructor','__proto__']};
 const now=new Date(2026,11,28,18);
 const ps=partnerStats([s],90,now);
 assert.equal(techName('constructor'),'constructor');assert.equal(ps.partners.length,2);assert.equal(ps.partners[0].rolls,1);
 assert.equal(Object.hasOwn(Object.prototype,'rolls'),false);
 assert.deepEqual(bjjStats([s],30,now).worked,[{id:'constructor',n:1},{id:'__proto__',n:1}]);
 assert.equal(validBeltState({promotions:[{belt:'constructor',date:'2026-12-28',degrees:0}],goals:[]}),false);
 const base={schema:1,profile:{...DEFAULT_PROFILE},history:[s]};
 assert.equal(validateImport(base),true);
 assert.equal(validateImport({...base,history:[{type:'fisico',date:s.date,duration:20,partners:[null]}]}),false);
});
test('limites locais de data sem contar amanhã e sem esperar o meio-dia',()=>{
 const h=['2026-11-28','2026-11-29','2026-12-28','2026-12-29'].map(date=>({type:'bjj',date,duration:60}));
 for(const hour of [8,18])assert.equal(bjjStats(h,30,new Date(2026,11,28,hour)).sessions,2);
 assert.equal(gamification([h[2],h[3]],{},2,new Date(2026,11,28,8)).context.sessions,1);
 assert.equal(beltStats({promotions:[{belt:'azul',degrees:0,date:'2026-12-27'}]},[],'azul',new Date(2026,11,28,8)).daysInBelt,1);
});
test('relatório mensal no limite de 30 mil registros: somas exatas, únicas por técnica e confidencialidade',()=>{
 const id=TECHNIQUES[0].id;
 const h=Array.from({length:30000},(_,i)=>({type:i%2?'bjj':'fisico',date:'2026-12-'+String(i%30+1).padStart(2,'0'),duration:300,rounds:30,rpe:i%2?10:undefined,worked:[id,id,'__proto__'],note:'PRIVATE_SYNTHETIC'}));
 const r=monthReport(h,'2026-12',new Date(2026,11,31,12));
 assert.deepEqual([r.total,r.days,r.minutes,r.bjj,r.physical,r.bjjMinutes,r.physicalMinutes,r.rounds,r.avgRpe,r.rpeCount,r.top[0].count],[30000,30,9000000,15000,15000,4500000,4500000,450000,10,15000,15000]);
 assert.equal(r.top.length,1);assert.ok(!monthReportHtml(r).includes('PRIVATE_SYNTHETIC'));
});
test('cada alias retorna seu ID com categoria e domínio corretos',()=>{
 for(const t of TECHNIQUES)for(const q of aliasesFor(t.id)){
  const s={[t.id]:{status:2,focus:true}};
  assert.ok(filterTechniques({q,cat:t.cat,status:2},s).some(x=>x.id===t.id));
  assert.ok(filterTechniques({q,cat:t.cat,status:'foco'},s).some(x=>x.id===t.id));
  assert.ok(!filterTechniques({q,cat:t.cat,status:3},s).some(x=>x.id===t.id));
 }
});
