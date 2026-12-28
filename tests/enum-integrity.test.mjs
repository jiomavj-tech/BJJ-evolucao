import test from 'node:test';import assert from 'node:assert/strict';import {knownInjuryArea,knownInjurySide,validInjuries,injuryLabel,injuryFor,avoidedIds} from '../injuries.mjs';import {knownPlanReason,validPlan,adherence} from '../schedule.mjs';import {rawRecoveryBytes} from '../raw-recovery-copy.mjs';
const injury={id:'i1',area:'joelho',side:'direito',start:'2026-12-01',pain:3};
const slot={id:'s1',kind:'bjj',start:'07:00',end:'08:00',days:[1]},plan={id:'p1',name:'Fixture',start:'2026-12-01',end:'2026-12-31',length:'mes',slots:[slot],log:{}};
test('enum de área/lado e motivo não aceita propriedades herdadas nem conversão implícita',()=>{
 assert.ok(validInjuries([injury]));assert.ok(knownInjuryArea('joelho'));assert.ok(knownInjurySide('centro'));assert.ok(knownPlanReason('outro'));
 for(const invalid of ['constructor','__proto__','toString',{},null]){
  assert.equal(knownInjuryArea(invalid),false);assert.equal(knownInjurySide(invalid),false);assert.equal(knownPlanReason(invalid),false);
  const bad={...injury,area:invalid};assert.equal(validInjuries([bad]),false);assert.match(injuryLabel(bad),/Área desconhecida/);
  assert.equal(validInjuries([{...injury,side:invalid}]),false);assert.match(injuryLabel({...injury,side:invalid}),/lado desconhecido/);
  assert.equal(injuryFor('agachamento',[bad]),null);assert.equal(avoidedIds([bad]).size,0);
  assert.equal(validPlan({...plan,log:{'2026-12-07|s1':{s:'nao',r:invalid}}}),false);
 }
 assert.ok(validPlan({...plan,log:{'2026-12-07|s1':{s:'nao',r:'outro'}}}));
 const ad=adherence({...plan,log:{'2026-12-07|s1':{s:'nao',r:'__proto__'}}},[],new Date(2026,11,8,12));
 assert.equal(ad.reasons.desconhecido,1);assert.equal(Object.hasOwn(ad.reasons,'__proto__'),false);
});
test('texto bruto preserva whitespace/Unicode/BOM, rejeita perda ou limite sem truncar',()=>{
 const raw='\uFEFF\n  { "inválido": "ação" } \n';const bytes=rawRecoveryBytes(raw);
 assert.deepEqual(Buffer.from(bytes),Buffer.from(raw,'utf8'));assert.equal(new TextDecoder('utf-8',{ignoreBOM:true}).decode(bytes),raw);
 assert.throws(()=>rawRecoveryBytes(raw,bytes.length-1),/limite/);assert.throws(()=>rawRecoveryBytes('\ud800'),/sem perda/);assert.throws(()=>rawRecoveryBytes(null),/indisponível/);
});
