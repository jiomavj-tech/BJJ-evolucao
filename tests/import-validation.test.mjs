import test from 'node:test';
import assert from 'node:assert/strict';
import {validateImport,DEFAULT_PROFILE} from '../core.mjs';
const valid={schema:1,profile:{...DEFAULT_PROFILE},history:[{id:'one',type:'fisico',date:'2026-11-01',duration:30,rpe:5,items:[{id:'flexao',done:2}]}]};
test('import protege datas impossíveis, itens quebrados e identificadores repetidos',()=>{
 assert.equal(validateImport(valid),true);
 assert.equal(validateImport({...valid,history:[{...valid.history[0],date:'2026-02-30'}]}),false);
 assert.equal(validateImport({...valid,history:[{...valid.history[0],items:[null]}]}),false);
 assert.equal(validateImport({...valid,history:[valid.history[0],valid.history[0]]}),false);
 const {id,...legacy}=valid.history[0];assert.equal(validateImport({...valid,history:[legacy]}),true);
 assert.equal(validateImport({...valid,history:[{type:'bjj',date:'2026-11-01',duration:30,kind:'__proto__'}]}),false);
});
