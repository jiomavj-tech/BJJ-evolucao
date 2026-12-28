import test from 'node:test';import assert from 'node:assert/strict';import {TECHNIQUES,filterTechniques} from '../techniques.mjs';
test('filtros usam somente metadados de nível e modalidade existentes',()=>{
 const state={'g-fechada':{status:1,focus:true}},before=JSON.stringify(state);
 assert.equal(filterTechniques().length,TECHNIQUES.length);
 for(const level of ['todos','1','2','3'])for(const gi of ['todos','ambos','kimono']){
  const expected=TECHNIQUES.filter(t=>(level==='todos'||t.level===Number(level))&&(gi==='todos'||t.gi===gi)).map(t=>t.id);
  assert.deepEqual(filterTechniques({level,gi}).map(t=>t.id),expected);
 }
 assert.deepEqual(filterTechniques({q:'guarda fechada',cat:'guarda',status:'foco',level:'1',gi:'ambos'},state).map(t=>t.id),['g-fechada']);
 assert.deepEqual(filterTechniques({q:'guarda fechada',cat:'guarda',status:'foco',level:'1',gi:'kimono'},state),[]);
 assert.deepEqual(filterTechniques({level:'99'}),[]);assert.equal(JSON.stringify(state),before);
});
