import test from 'node:test';import assert from 'node:assert/strict';import {recordsOnlyCopy} from '../records-only-copy.mjs';
const seed={schema:1,profile:{name:'Fixture',belt:'azul',style:'guarda',goal:'forca',level:'iniciante',equipment:'corpo',days:2,readiness:3,caution:false},history:[{id:'r1',type:'bjj',date:'2026-01-01',duration:30,note:'Nota: ação'}],workout:{fixture:'ativa'},media:{'ex:flexao':['data:image/png;base64,AAAA']}};
test('cópia deliberadamente sem media, bytes UTF-8 e registros completos',()=>{
 const before=JSON.stringify(seed),copy=recordsOnlyCopy(seed),parsed=JSON.parse(copy.json);
 assert.equal(Object.hasOwn(parsed,'media'),false);assert.equal(parsed.workout,null);assert.equal(copy.trainingCount,1);assert.deepEqual(parsed.history,seed.history);assert.deepEqual(parsed.profile,seed.profile);assert.equal(copy.bytes,new Blob([copy.json]).size);assert.equal(JSON.stringify(seed),before);
});
test('limite simulado antes de download e estrutura inválida',()=>{
 const full=recordsOnlyCopy(seed);assert.throws(()=>recordsOnlyCopy(seed,full.bytes-1),/80 MB/);assert.equal(recordsOnlyCopy(seed,full.bytes).bytes,full.bytes);
 assert.throws(()=>recordsOnlyCopy({...seed,schema:99}),/incompatíveis/);assert.throws(()=>recordsOnlyCopy(null),/indisponíveis/);
});
