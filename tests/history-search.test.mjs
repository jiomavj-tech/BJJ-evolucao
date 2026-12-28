import test from 'node:test';import assert from 'node:assert/strict';
import {findHistory,parseQuery,historyText,exerciseName} from '../history-search.mjs';
const history=[
 {id:'a',type:'bjj',date:'2026-12-27',title:'Aula livre',note:'Atenção à saída',kind:'kimono',given:['f-kimura'],partners:[{name:'João Silva',belt:'azul',out:'fin'}]},
 {id:'b',type:'bjj',date:'2026-12-28',title:'Aula',kind:'nogi',taken:['f-mata-leao'],trouble:['lateral']},
 {id:'c',type:'bjj',date:'2026-12-28',title:'Aula',kind:'kimono',worked:['p-toreando']},
 {id:'d',type:'fisico',date:'2026-12-27',title:'Força',items:[{id:'prancha',done:2,planned:3,dose:'30 s'}]},
 {id:'e',type:'fisico',date:'2027-01-01',title:'Legado',items:[{id:'unknown-exercise',name:'Exercício antigo',done:1,planned:2}]},
 {id:'f',type:'bjj',date:'2027-01-02',title:'Nome literal',worked:['__proto__'],note:'<script>não executar</script>'}
];
const ids=(q,opts={})=>findHistory(history,{query:q,...opts}).map(s=>s.id);
test('busca por técnica aplicada/sofrida/treinada, parceiro e aliases sem acento',()=>{
 assert.deepEqual(ids('kimura joao'),['a']);assert.deepEqual(ids('silva atenção'),['a']);
 assert.deepEqual(ids('mata leao'),['b']);assert.deepEqual(ids('cem quilos'),['b']);
 assert.deepEqual(ids('toreando'),['c']);assert.deepEqual(ids('kimura',{kind:'nogi'}),[]);
});
test('histórico físico usa itens reais e nome legado; filtro de modalidade e período',()=>{
 assert.deepEqual(ids('prancha'),['d']);assert.deepEqual(ids('exercicio antigo'),['e']);assert.deepEqual(ids('prancha',{type:'bjj'}),[]);
 assert.deepEqual(ids('',{type:'fisico',from:'2026-12-28'}),['e']);assert.deepEqual(ids('',{from:'2027-01-02',to:'2026-12-31'}),[]);
 assert.deepEqual(ids('27/12/2026 prancha'),['d']);assert.deepEqual(ids('2026-12-28 mata'),['b']);
 assert.deepEqual(ids('31/02/2026'),[]);assert.equal(parseQuery('27/12/2026 28/12/2026').invalid,true);
});
test('texto legado literal e chaves especiais não executam nem alteram dados',()=>{
 const raw=JSON.stringify(history);assert.deepEqual(ids('proto'),['f']);assert.deepEqual(ids('script executar'),['f']);
 assert.equal(exerciseName({id:'constructor'}),'constructor');assert.match(historyText(history[5]),/script nao executar/);
 assert.equal(JSON.stringify(history),raw);assert.equal(Object.hasOwn(Object.prototype,'name'),false);
});
