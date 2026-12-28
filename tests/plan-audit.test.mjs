import test from 'node:test';import assert from 'node:assert/strict';
import {auditPlan,linkExisting,unlinkInvalid,proposedArchive,routineImpact} from '../plan-audit.mjs';
import {adherence} from '../schedule.mjs';
const dt=s=>new Date(s+'T20:00:00');
const slot=(id,start='08:00',end='09:00')=>({id,kind:'bjj',start,end,days:[0,1,2,3,4,5,6]});
const plan=(slots=[slot('a'),slot('b','10:00','11:00')],start='2026-12-31',end=start)=>({id:'p',name:'Rotina sintética',start,end,length:'dia',slots,log:{}});
const sess=(id,date='2026-12-31',type='bjj')=>({id,date,type});
test('prova de regressão: diário no mesmo dia não prova o horário; associação só explícita',()=>{
 const p=plan(),h=[sess('one')],n=dt(p.start),before=JSON.stringify({p,h});
 assert.equal(adherence(p,h,n).done,1);
 let x=auditPlan(p,h,n);assert.equal(x.confirmed,0);assert.equal(x.pending,2);assert.equal(x.registered,1);assert.equal(x.unlinked,1);
 assert.deepEqual(x.rows.map(r=>r.candidateIds),[['one'],['one']]);
 const next=linkExisting(p,h,x.rows[1].key,'one',n);assert.ok(next);assert.equal(JSON.stringify({p,h}),before);
 x=auditPlan(next,h,n);assert.equal(x.confirmed,1);assert.equal(x.pending,1);assert.equal(x.unlinked,0);
 assert.equal(linkExisting(next,h,x.rows[0].key,'one',n),null);
});
test('não feito somente explícito, motivo ausente não inventado e amanhã nem descanso',()=>{
 const p=plan([slot('a')],'2026-12-31','2027-01-02'),n=dt('2027-01-01');
 p.log={'2026-12-31|a':{s:'nao'},'2027-01-02|a':{s:'feito',id:'future'}};
 const h=[sess('future','2027-01-02'),sess('extra','2027-01-01','fisico')],x=auditPlan(p,h,n);
 assert.equal(x.missed,1);assert.equal(x.pending,1);assert.equal(x.planned,1);assert.equal(x.confirmed,0);assert.equal(x.registered,1);
 assert.equal(x.rows[0].reason,null);assert.equal(x.rows[2].status,'previsto');
 assert.equal(x.restDays,undefined);
});
test('ID duplicado no log, registro removido, tipo errado e ID ambíguo exigem revisão sem apagar',()=>{
 const p=plan([slot('a'),slot('b'),slot('c'),slot('d'),slot('e')]),n=dt(p.start);
 p.log=Object.fromEntries(['a','b','c','d','e'].map((v,i)=>[p.start+'|'+v,{s:'feito',id:['same','same','missing','wrong','dup'][i]}]));
 const h=[sess('same'),sess('wrong',p.start,'fisico'),sess('dup'),sess('dup')],raw=JSON.stringify(p);
 const x=auditPlan(p,h,n);assert.equal(x.review,5);assert.equal(x.confirmed,0);assert.equal(x.pending,5);
 assert.equal(x.ambiguousIds,1);assert.equal(JSON.stringify(p),raw);
});
test('recorte mensal ano novo e madrugada: reserva global e não encerra antecipadamente',()=>{
 const p=plan([slot('night','23:00','01:00')],'2026-12-31','2027-01-02');
 const h=[sess('n','2026-12-31'),sess('future','2027-01-02')];
 const before=new Date('2027-01-01T00:30:00'),after=new Date('2027-01-01T01:01:00');
 assert.equal(auditPlan(p,h,before,'2026-12-01','2026-12-31').inProgress,1);
 assert.equal(auditPlan(p,h,before,'2026-12-01','2026-12-31').pct,null);
 assert.equal(auditPlan(p,h,after,'2026-12-01','2026-12-31').pending,1);
 assert.equal(auditPlan(p,h,after,'2027-01-01','2027-01-31').registered,0);
});
test('alterar rotina histórica exige arquivo explícito; arquivo é resumo não reinterpretado',()=>{
 const p=plan([slot('a')],'2026-12-31','2027-01-02'),n=dt('2027-01-01'),h=[sess('one')];
 const next=linkExisting(p,h,p.start+'|a','one',n);assert.ok(next);
 assert.equal(routineImpact(next,{...next,slots:[slot('a','09:00','10:00')]},n).requiresArchive,true);
 assert.equal(routineImpact(next,{...next,log:{}},n).requiresArchive,true);
 assert.equal(routineImpact(next,{...next,name:'novo nome'},n).requiresArchive,false);
 const snapshot=proposedArchive(next,h,n);assert.equal(snapshot.semantics,'explicit-v1');assert.equal(snapshot.done,1);assert.equal(snapshot.past,2);assert.equal(snapshot.pending,1);assert.equal(snapshot.end,'2027-01-01');assert.equal(snapshot.total,3);
 const legacy={name:'antigo',done:9,past:10,start:'2026-01-01',end:'2026-01-31'},raw=JSON.stringify(legacy);
 proposedArchive(next,[],dt('2027-01-02'));assert.equal(JSON.stringify(legacy),raw);
 const future=plan([slot('a')],'2027-02-01','2027-02-01');assert.equal(proposedArchive(future,h,n),null);
 assert.equal(routineImpact(future,{...future,slots:[slot('b')]},n).requiresArchive,false);
});

test('órfãos reservam ID; duplicatas de horário não confirmam; retirada explícita não altera diário',()=>{
 const p=plan([slot('a'),slot('a'),slot('b')]),h=[sess('one')],n=dt(p.start);
 p.log={[p.start+'|orphan']:{s:'feito',id:'one'}};
 let a=auditPlan(p,h,n);assert.equal(a.review,3);assert.equal(a.orphans.length,1);assert.equal(a.confirmed,0);assert.equal(linkExisting(p,h,p.start+'|b','one',n),null);
 const next=unlinkInvalid(p,h,p.start+'|orphan',n);assert.ok(next);assert.equal(Object.keys(p.log).length,1);assert.equal(Object.keys(next.log).length,0);
 const linked=linkExisting(next,h,p.start+'|b','one',n);assert.ok(linked);assert.equal(auditPlan(linked,h,n).confirmed,1);assert.equal(unlinkInvalid(linked,h,p.start+'|b',n),null);assert.equal(h.length,1);
});
