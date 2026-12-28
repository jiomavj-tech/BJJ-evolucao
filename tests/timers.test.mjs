import test from 'node:test';import assert from 'node:assert/strict';
import {makeRounds,startRounds,observeRounds,pauseRounds,makeRest,beginRest,observeRest,pauseRest,resumeRest,extendRest,skipRest} from '../timers.mjs';
const at=(mono,wall=1e9+mono)=>({mono,wall});
test('rounds avançam em tempo observado, pausa, descanso e final único',()=>{
 let t=startRounds(makeRounds(60000,15000,2),at(0));for(let i=1;i<=4;i++){const o=observeRounds(t,at(i*15000));t=o.timer;if(i<4)assert.equal(o.signal,false);else assert.equal(o.signal,true);}assert.equal(t.phase,'rest');assert.equal(t.remainingMs,15000);let o=observeRounds(t,at(75000));t=o.timer;assert.equal(o.signal,true);assert.equal(t.round,2);assert.equal(t.phase,'round');assert.equal(t.remainingMs,60000);t=pauseRounds(t,at(80000));assert.equal(t.remainingMs,55000);t=startRounds(t,at(90000));for(let n=105000;n<=135000;n+=15000)t=observeRounds(t,at(n)).timer;o=observeRounds(t,at(145000));assert.equal(o.timer.done,true);assert.equal(o.timer.remainingMs,0);assert.equal(o.signal,true);assert.equal(observeRounds(o.timer,at(146000)).signal,false);
});
test('salto civil, reset monotônico e lacuna longa pausam sem inventar fase',()=>{
 const t=startRounds(makeRounds(),at(0));const moved=observeRounds(t,at(1000)).timer;assert.equal(moved.remainingMs,299000);
 for(const c of [at(2000,1),at(2000,9e9),at(20000),at(500)]){const o=observeRounds(moved,c);assert.equal(o.timer.running,false);assert.equal(o.timer.reason,'intervalo');assert.equal(o.timer.remainingMs,299000);assert.equal(o.timer.phase,'round');assert.equal(o.signal,false);}
 const hidden=pauseRounds(moved,at(1500),'oculto');assert.equal(hidden.remainingMs,298500);assert.equal(hidden.reason,'oculto');assert.equal(startRounds(hidden,at(90000)).remainingMs,298500);
});
test('descanso não duplica séries, adiciona até limite, pausa e retomada manual',()=>{
 let r=beginRest(makeRest(60),at(0));assert.equal(r.sets,1);assert.equal(beginRest(r,at(100)).sets,1);r=observeRest(r,at(15000)).timer;assert.equal(r.remainingMs,45000);r=extendRest(r);assert.equal(r.remainingMs,60000);r=pauseRest(r,at(16000),'modo');assert.equal(r.remainingMs,59000);assert.equal(r.reason,'modo');assert.equal(beginRest(r,at(17000)).sets,1);r=resumeRest(r,at(20000));r=observeRest(r,at(40000)).timer;assert.equal(r.reason,'intervalo');assert.equal(r.remainingMs,59000);r=resumeRest(r,at(50000));r=observeRest(r,at(60000)).timer;assert.equal(r.remainingMs,49000);r=skipRest(r);assert.equal(r.remainingMs,0);assert.equal(beginRest(r,at(65000)).sets,2);
});
