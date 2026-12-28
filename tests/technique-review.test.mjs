import test from 'node:test';
import assert from 'node:assert/strict';
import {TECHNIQUES,techniqueReviewQueue,filterTechniques,validTechState,aliasesFor} from '../techniques.mjs';
test('fila apenas técnicas conhecidas, foco primeiro e estudo não implica domínio',()=>{
 const [a,b,c,d]=TECHNIQUES;const state={[a.id]:{status:0,focus:true},[b.id]:{status:2},[c.id]:{status:1,reviewed:'2026-12-27'}};
 const history=[{type:'bjj',date:'2026-12-15',worked:[d.id]}];
 const q=techniqueReviewQueue(state,history,'2026-12-28');
 assert.equal(q[0].technique.id,a.id);assert.equal(q[0].status,0);
 assert.ok(q.some(v=>v.technique.id===b.id));assert.ok(q.some(v=>v.technique.id===d.id));assert.ok(!q.some(v=>v.technique.id===c.id));
 assert.equal(q.length,3);assert.ok(validTechState(state));
});
test('busca sem acento e com mais de uma palavra',()=>{
 const t=TECHNIQUES.find(t=>/[áéíóúãõç]/i.test(t.name));assert.ok(t);
 const q=t.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/).filter(Boolean).slice(0,2).join(' ');
 assert.ok(filterTechniques({q}).some(v=>v.id===t.id));
});

test('termos em inglês e hifens localizam fichas sem alterar seus IDs',()=>{
 assert.ok(filterTechniques({q:'knee-on-belly'}).some(t=>t.id==='c-joelho-barriga'));
 assert.ok(filterTechniques({q:'side control'}).some(t=>t.id==='c-lateral'));
 assert.ok(filterTechniques({q:'armbar'}).some(t=>t.id==='f-armlock-guarda'));
 assert.ok(filterTechniques({q:'half guard'}).some(t=>t.id==='g-meia'));
 assert.deepEqual(aliasesFor('desconhecido'),[]);
});
