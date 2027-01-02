import test from 'node:test';
import assert from 'node:assert/strict';
import {BY_ID,DEFAULT_PROFILE,EXERCISES,makePlan,legacyWorkoutPlan,safe,validateImport} from '../core.mjs';
import {EQUIPMENT,HOME_EXERCISES,requiredEquipment,equipmentCompatible,explicitEquipment,missingEquipment,exerciseInfo,validGearInventory,TRAINING_SOURCES,EXTRA_CAUTION_IDS} from '../home-training.mjs';
import {buildQuick,eligible,swapOptions,totalMinutes} from '../quick.mjs';
import {LOADS,avoidedIds} from '../injuries.mjs';
import {stageAllowed} from '../evolution.mjs';

test('novo acervo e metadados originais: 39 legados e 35 variantes, todas explicadas',()=>{
 assert.equal(EXERCISES.length,74);assert.equal(HOME_EXERCISES.length,35);assert.equal(new Set(EXERCISES.map(e=>e.id)).size,74);
 for(const e of EXERCISES){const i=exerciseInfo(e);assert.ok(i?.primary.length&&i.bjj&&i.easier&&i.harder&&i.sourceKeys.length,e.id);assert.ok(i.sourceKeys.every(k=>Object.hasOwn(TRAINING_SOURCES,k)));for(const k of requiredEquipment(e))assert.ok(Object.hasOwn(EQUIPMENT,k),e.id+' '+k);}
 for(const e of HOME_EXERCISES){assert.ok(e.info.loads.length);for(const area of e.info.loads)assert.ok(LOADS[area].includes(e.id),e.id+' '+area);}
});
test('não inferir equipamentos do grupo antigo; par implica só um peso e não outro material',()=>{
 const legacy={...DEFAULT_PROFILE,level:'avancado',equipment:'academia'};
 assert.deepEqual(explicitEquipment(legacy),[]);assert.ok(!safe(BY_ID.supino,legacy));assert.ok(!safe(BY_ID['remada-elastico'],legacy));assert.ok(!safe(BY_ID.toalha,legacy));
 assert.ok(legacyWorkoutPlan(legacy).days.some(d=>d.items.some(e=>requiredEquipment(e).length)),'lista antiga somente para sessão em andamento');
 assert.ok(safe(BY_ID['rosca-halter-uni'],{...legacy,gearInventory:['par']}));
 assert.ok(!safe(BY_ID['supino-solo-dois'],{...legacy,gearInventory:['halter']}));
 assert.deepEqual(missingEquipment(BY_ID.pallof,{gearInventory:['faixa']}),['ancora']);
 assert.deepEqual(missingEquipment(BY_ID['remada-elastico'],{gearInventory:['barra']}),['faixa','ancora']);
 assert.ok(!safe(BY_ID.pallof,{...legacy,gearInventory:['faixa']}));
 assert.ok(safe(BY_ID.pallof,{...legacy,gearInventory:['faixa','ancora']}));
 assert.ok(!safe(BY_ID['supino'],{...legacy,gearInventory:['par']}));
 assert.ok(!safe(BY_ID['concha-mini'],{...legacy,gearInventory:['faixa']}));
 assert.ok(!safe(BY_ID['rosca-faixa'],{...legacy,gearInventory:['mini']}));
 assert.ok(!stageAllowed(BY_ID['barra'],{...legacy,gearInventory:['barra']}));
});
test('inventários inválidos não inferidos; backup V1 sem inventário permanece válido',()=>{
 const backup=p=>({schema:1,profile:{...DEFAULT_PROFILE,...p},history:[]});
 assert.ok(validateImport(backup({})));assert.ok(validateImport(backup({gearInventory:['halter','mini']})));
 for(const bad of [null,'halter',['halter','halter'],['novo'],['__proto__'],[1],{},Array(100).fill('par')]){
  assert.ok(!validGearInventory(bad));assert.ok(!validateImport(backup({gearInventory:bad})));assert.deepEqual(explicitEquipment({gearInventory:bad}),[]);
 }
});
test('planos, treino rápido e substituições nunca oferecem equipamento ausente; todos os níveis e metas',()=>{
 const sets=[[],...Object.keys(EQUIPMENT).map(k=>[k]),['halter','faixa'],['par','mini'],['faixa','ancora'],Object.keys(EQUIPMENT)];
 for(const inventory of sets)for(const level of ['iniciante','intermediario','avancado'])for(const style of ['guarda','passagem','quedas','geral'])for(const goal of ['forca','mobilidade','resistencia']){
  const p={...DEFAULT_PROFILE,level,style,goal,gearInventory:inventory,days:3};
  for(const day of makePlan(p).days){
   assert.ok(day.items.length>=4);assert.equal(new Set(day.items.map(e=>e.id)).size,day.items.length);
   for(const e of day.items){assert.ok(equipmentCompatible(e,p),JSON.stringify({id:e.id,inventory}));assert.ok(safe(e,p));for(const alt of swapOptions(p,e.id,day.items.map(x=>x.id)))assert.ok(alt.pattern===e.pattern&&safe(alt,p));}
  }
  const ids=buildQuick(p,30,60);assert.ok(ids.length>=2);assert.ok(totalMinutes(ids,60)<=31);
  assert.ok(ids.every(id=>safe(BY_ID[id],p)));
 }
});
test('cada material doméstico enriquece sugestões; equipamento retirado não entra nas novas listas',()=>{
 for(const gear of ['halter','faixa','mini']){
  const p={...DEFAULT_PROFILE,level:'intermediario',gearInventory:[gear],goal:'forca'};
  const planIds=makePlan(p).days.flatMap(d=>d.items);
  assert.ok(planIds.some(e=>requiredEquipment(e).includes(gear)),gear);
  const no={...p,gearInventory:[]};assert.ok(makePlan(no).days.every(d=>d.items.every(e=>!requiredEquipment(e).length)));
 }
});
test('cautela, lesões registradas e energia baixa preservadas no novo acervo',()=>{
 const p={...DEFAULT_PROFILE,gearInventory:Object.keys(EQUIPMENT),level:'avancado',caution:true};
 assert.ok(EXTRA_CAUTION_IDS.every(id=>!safe(BY_ID[id],p)));
 const list=[{area:'joelho',pain:4,healed:null,id:'fixture'}],avoid=avoidedIds(list);
 assert.ok(avoid.has('passo-mini'));assert.ok(makePlan(p,{avoid}).days.every(d=>d.items.every(e=>!avoid.has(e.id))));assert.ok(eligible(p,list).every(e=>!avoid.has(e.id)));
 assert.ok(makePlan({...p,readiness:2}).days.flatMap(d=>d.items).every(e=>['mobilidade','aquecimento','recuperacao'].includes(e.category)));
});
