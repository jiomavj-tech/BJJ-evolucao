import test from 'node:test';import assert from 'node:assert/strict';
import {TECHNIQUES,aliasesFor,techniqueSources} from '../techniques.mjs';
import {flashcards,filterCards,validProgress,updateProgress} from '../experimento-flashcards.mjs';
test('53 técnicas, 63 associações verificadas do catálogo e nenhuma instrução nova',()=>{
 const all=flashcards(),pt=all.filter(c=>c.direction==='pt'),terms=all.filter(c=>c.direction==='termo');
 assert.equal(pt.length,53);assert.equal(TECHNIQUES.reduce((n,t)=>n+aliasesFor(t.id).length,0),63);
 assert.equal(pt.filter(c=>c.note.includes('Sem termo inglês')).length,4);
 assert.equal(terms.reduce((n,c)=>n+c.ids.length,0),63);
 assert.equal(new Set(all.map(c=>c.id)).size,all.length);
 for(const c of all){assert.ok(c.ids.every(id=>TECHNIQUES.some(t=>t.id===id)));assert.ok(c.sources.length>0);assert.ok(c.sources.every(s=>s.url.startsWith('https://')&&c.ids.some(id=>techniqueSources(id).some(v=>v.url===s.url))));assert.ok(!Object.hasOwn(c,'points'));}
});
test('armbar mantém duas fichas, seatbelt é associação e filtros não inventam traduções',()=>{
 const all=flashcards(),arm=all.find(c=>c.id==='termo:armbar');assert.equal(arm.ids.length,2);assert.match(arm.note,/mais de uma/);
 assert.ok(all.find(c=>c.id==='termo:seatbelt grip').note.includes('Associação'));
 assert.deepEqual(filterCards(all,{category:'guarda',direction:'pt',query:'guarda fechada'}).map(c=>c.id),['pt:g-fechada']);
 assert.ok(filterCards(all,{category:'finalizacao',direction:'termo',query:'armbar'}).every(c=>c.categories.includes('finalizacao')));
});
test('revisão opcional idempotente, não muda catálogo nem permite nova chave',()=>{
 const all=flashcards(),old={schema:1,marks:{}},next=updateProgress(old,'pt:g-fechada','rever',all);
 assert.deepEqual(old.marks,{});assert.equal(next.marks['pt:g-fechada'],'rever');assert.equal(updateProgress(next,'pt:g-fechada','lembrei',all).marks['pt:g-fechada'],'lembrei');
 assert.equal(validProgress({schema:1,marks:{'fake':'lembrei'}},all),false);assert.throws(()=>updateProgress(old,'__proto__','lembrei',all));assert.equal(validProgress({schema:2,marks:{}},all),false);
});
