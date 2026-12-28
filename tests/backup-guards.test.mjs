import test from 'node:test';
import assert from 'node:assert/strict';
import {validMedia} from '../media.mjs';
import {validateImport,validActiveWorkout,DEFAULT_PROFILE,summarize} from '../core.mjs';
test('base64 legado válido, padding e limites de fotos antes da decodificação',()=>{
 const data='data:image/jpeg;base64,AAAA';
 assert.equal(validMedia({}),true);
 assert.equal(validMedia({'ex:flexao':[null,data]}),true);
 for(const raw of ['A','AA=A','AA===','A===','AAAA='])assert.equal(validMedia({'ex:flexao':['data:image/jpeg;base64,'+raw]}),false);
 const huge='data:image/jpeg;base64,'+'A'.repeat(4_000_000);
 assert.equal(validMedia({'ex:flexao':[huge]}),false);
 const almost='data:image/jpeg;base64,'+'A'.repeat(3_999_960);
 assert.equal(validMedia({'ex:flexao':[almost]}),true);
 assert.equal(validMedia(Object.fromEntries(Array.from({length:21},(_,i)=>['ex:x'+i,[almost]]))),false);
});
test('campos numéricos do histórico aceitam legado textual, não objetos/coerções perigosas',()=>{
 const history=[{id:'legacy',type:'fisico',date:'2026-12-28',duration:'60',items:[{id:'flexao',done:'2',planned:'3'}]}];
 const state={schema:1,profile:{...DEFAULT_PROFILE},history};
 assert.equal(validateImport(state),true);
 for(const duration of [null,true,[],{},JSON.parse('{"toString":null}')])assert.equal(validateImport({...state,history:[{...history[0],duration}]}),false);
 for(const planned of [{},null,true,[]])assert.equal(validateImport({...state,history:[{...history[0],items:[{done:2,planned}]}]}),false);
});
test('sessão ativa local aceita legado e rejeita HTML/tipos inválidos sem impor novos campos ao backup',()=>{
 assert.equal(validActiveWorkout(null),true);
 assert.equal(validActiveWorkout({index:0,completed:{0:1},startedAt:1},2),true);
 const w={index:-1,day:{title:'Sintético',ids:['flexao']},completed:{0:2},startedAt:1,rest:60,paused:false};
 assert.equal(validActiveWorkout(w),true);
 assert.equal(validActiveWorkout({...w,rest:'<img src=x>'}),false);
 assert.equal(validActiveWorkout({...w,completed:{0:'<img src=x>'}}),false);
 assert.equal(validActiveWorkout({...w,day:{title:'x',ids:['__proto__']}}),false);
 assert.equal(validActiveWorkout({index:9,completed:{}},2),false);
 assert.equal(validateImport({schema:1,profile:{...DEFAULT_PROFILE},history:[],workout:{invalid:true}}),true,'restauração do backup descarta sessão ativa');
});
test('resumo inicial usa os mesmos 30 dias civis e não conta amanhã',()=>{
 const h=['2026-11-28','2026-11-29','2026-12-28','2026-12-29'].map(date=>({date,type:'bjj',duration:60,rounds:3}));
 for(const hour of [8,18])assert.deepEqual(summarize(h,new Date(2026,11,28,hour)),{bjj:2,physical:0,minutes:120,rounds:6});
});
