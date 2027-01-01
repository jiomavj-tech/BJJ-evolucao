import test from 'node:test';
import assert from 'node:assert/strict';
import {makeIntervals,startIntervals,observeIntervals,pauseIntervals,stopIntervals,interruptIntervals,intervalCount,intervalSlot} from '../interval-trainer.mjs';
const c=t=>({mono:t,wall:100000+t}),exercise=(sets=3)=>({id:'fake',name:'Fictício',sets});
function advance(t,from,delta){let out,at=from;while(delta>0){const step=Math.min(1000,delta);at+=step;delta-=step;out=observeIntervals(t,c(at));t=out.timer;}return {...out,at}}
test('three 30/30 second sets: one signal per work/rest, no extra rest',()=>{
 let t=startIntervals(makeIntervals([exercise()],30,30),c(0)),time=0;
 for(const phase of ['rest','work','rest','work','done']){
  const o=advance(t,time,30000);t=o.timer;time=o.at;assert.equal(o.signal,phase);
 }
 assert.equal(time,150000);assert.equal(t.status,'done');assert.equal(t.remainingMs,0);assert.equal(intervalCount(t),3);
 assert.equal(observeIntervals(t,c(time+1000)).signal,null);
});
test('plan exercise progression, unequal series, rest zero, no extra signal',()=>{
 let t=startIntervals(makeIntervals([exercise(2),{id:'next',name:'Próximo',sets:1}],15,0),c(0));
 let o=advance(t,0,15000);assert.equal(o.signal,'work');assert.equal(intervalSlot(o.timer).series,2);assert.equal(o.timer.phase,'work');
 o=advance(o.timer,15000,15000);assert.equal(intervalSlot(o.timer).id,'next');assert.equal(intervalSlot(o.timer).series,1);
 o=advance(o.timer,30000,15000);assert.equal(o.signal,'done');assert.equal(intervalCount(o.timer),3);
});
test('pause/resume keeps remaining time, stop leaves uncompleted interval uncounted',()=>{
 let t=startIntervals(makeIntervals([exercise()],20,30),c(0));
 t=pauseIntervals(t,c(7000));assert.equal(t.status,'paused');assert.equal(t.remainingMs,13000);
 t=observeIntervals(t,c(20000)).timer;assert.equal(t.remainingMs,13000);t=startIntervals(t,c(20000));
 t=advance(t,20000,13000).timer;assert.equal(t.phase,'rest');assert.equal(intervalCount(t),1);assert.equal(t.remainingMs,30000);
 t=stopIntervals(t,c(34000));assert.equal(t.status,'stopped');assert.equal(intervalCount(t),1);assert.equal(observeIntervals(t,c(35000)).signal,null);
});
test('small overshoot carries remainder, missed multiple phases pause without accumulated beep',()=>{
 let t=startIntervals(makeIntervals([exercise()],5,5),c(0));
 let o=observeIntervals(t,c(5200));assert.equal(o.signal,'rest');assert.equal(o.timer.remainingMs,4800);assert.equal(intervalCount(o.timer),1);
 t=startIntervals(makeIntervals([exercise()],5,5),c(0));o=observeIntervals(t,c(12000));assert.equal(o.signal,null);assert.equal(o.timer.status,'paused');assert.equal(o.timer.phase,'rest');assert.equal(o.timer.remainingMs,5000);
});
test('suspension, wall-clock jump and explicit interruption stop without advancement',()=>{
 const t=startIntervals(makeIntervals([exercise()],30,30),c(0));
 for(const now of [c(16000),{mono:1000,wall:900000},{mono:1,wall:1}]){
 const o=observeIntervals(t,now);assert.equal(o.signal,null);assert.equal(o.timer.status,'paused');assert.equal(o.timer.remainingMs,30000);assert.equal(intervalCount(o.timer),0);}
 const p=interruptIntervals(t,'oculto');assert.equal(p.status,'paused');assert.equal(p.reason,'oculto');assert.equal(intervalCount(p),0);
});
test('custom input bounds and no implicit workout bookkeeping',()=>{
 assert.equal(makeIntervals([exercise(1)],37,12).workMs,37000);
 assert.throws(()=>makeIntervals([exercise()],0,30));assert.throws(()=>makeIntervals([exercise()],30,-1));assert.throws(()=>makeIntervals([exercise(21)],30,30));
 assert.throws(()=>makeIntervals(Array.from({length:11},()=>exercise(20)),30,30));
 const copy=exercise(),t=makeIntervals([copy],30,30);copy.sets=1;assert.equal(t.slots.length,3);assert.equal(t.completed,undefined);assert.equal(t.history,undefined);
});
