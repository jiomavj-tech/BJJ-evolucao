import test from 'node:test';import assert from 'node:assert/strict';
import {startClock,observeClock,pauseClock,resumeClock,checkpointClock,restoreClock,resolveClockGap,acknowledgeClockReview,acceptsRevision,finishClockProposal} from '../experimento-cronometro.mjs';
const c=(mono,wall)=>({mono,wall});
test('adiantar/atrasar relógio civil não multiplica tempo observado; confirmação de discrepância',()=>{
 let w=startClock('synthetic',c(0,1000000));w=observeClock(w,c(30000,8230000));assert.equal(w.elapsedMs,30000);assert.equal(w.review.reason,'salto-relogio');
 w=observeClock(w,c(60000,1060000));assert.equal(w.elapsedMs,60000);assert.equal(w.review.wallMs,-7170000);
 w=pauseClock(w,c(60000,1060000));assert.throws(()=>finishClockProposal(w,true,1));assert.throws(()=>acknowledgeClockReview(w,false));w=acknowledgeClockReview(w,true);
 assert.deepEqual(finishClockProposal(w,true,1),{sessionId:'synthetic',elapsedSeconds:60,reviewed:true});
});
test('pausa explícita não contabiliza nada durante pausa e reload pausado',()=>{
 let w=startClock('synthetic',c(0,1000000));w=pauseClock(w,c(30000,1030000));
 const saved=checkpointClock(w);w=restoreClock(saved,c(0,2000000));assert.equal(w.elapsedMs,30000);assert.equal(w.pending,null);
 w=resumeClock(w,c(0,2000000));w=pauseClock(w,c(30000,2030000));assert.equal(w.elapsedMs,60000);
});
test('reload em andamento conserva tempo conhecido e pede intervalo explícito mesmo com wall plausível',()=>{
 const w=observeClock(startClock('synthetic',c(0,1000000)),c(30000,1030000));
 let resumed=restoreClock(checkpointClock(w),c(0,1090000));assert.equal(resumed.elapsedMs,30000);assert.equal(resumed.pending.wallEstimate,60000);
 assert.throws(()=>resumeClock(resumed,c(0,1090000)));assert.throws(()=>resolveClockGap(resumed,60000,false));
 resumed=resolveClockGap(resumed,0,true);assert.equal(resumed.elapsedMs,30000);
 const wrong=restoreClock(checkpointClock(w),c(0,900000));assert.equal(wrong.pending.wallEstimate,null);assert.equal(wrong.pending.discrepancy,true);
 const jump=restoreClock(checkpointClock(w),c(0,9990000));assert.equal(jump.pending.discrepancy,true);assert.equal(jump.elapsedMs,30000);
});
test('suspensão/intervalo grande observado não presume treino; reset monotônico é pendência',()=>{
 const w=startClock('synthetic',c(100,1000000));let gap=observeClock(w,c(600100,1600000));assert.equal(gap.elapsedMs,0);assert.equal(gap.pending.reason,'intervalo-nao-observado');assert.equal(gap.running,false);
 gap=resolveClockGap(gap,45000,true);assert.equal(gap.elapsedMs,45000);
 const reset=observeClock(w,c(0,1030000));assert.equal(reset.pending.monotonicEstimate,null);assert.equal(reset.elapsedMs,0);
});
test('duas abas/revisões e finalização explícita, sem XP ou sessão inventada',()=>{
 const a=startClock('synthetic',c(0,1000000));const stale=checkpointClock(a);
 const b=pauseClock(a,c(30000,1030000));assert.equal(acceptsRevision(stale,checkpointClock(b)),false);
 assert.equal(acceptsRevision(checkpointClock(b),checkpointClock(b)),true);
 assert.throws(()=>finishClockProposal(b,false,1));assert.throws(()=>finishClockProposal(b,true,0));
 assert.equal(finishClockProposal(b,true,1).elapsedSeconds,30);assert.equal(b.history,undefined);assert.equal(b.xp,undefined);
});
