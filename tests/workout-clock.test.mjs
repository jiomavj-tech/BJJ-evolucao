import test from 'node:test';import assert from 'node:assert/strict';
import {MAX_WORKOUT_MS,loadWorkoutClock,observeWorkoutClock,pauseWorkoutClock,interruptWorkoutClock,refreshWorkoutEstimate,resumeWorkoutClock,resolveWorkoutClock,workoutClockFields} from '../workout-clock.mjs';
const c=(mono,wall=1e9+mono)=>({mono,wall});
test('legado em andamento nunca credita intervalo guardado automaticamente; manter bytes até ação explícita',()=>{
 const w={index:0,elapsedMs:60000,resumeAt:1e9,startedAt:1e9-120000,paused:false,restUntil:1e9+30000,completed:{0:1}},raw=JSON.stringify(w);
 let s=loadWorkoutClock(w,c(0,1e9+90000));assert.equal(s.elapsedMs,60000);assert.equal(s.pending.kind,'gap');assert.equal(s.pending.estimate,90000);assert.equal(JSON.stringify(w),raw);assert.throws(()=>resumeWorkoutClock(s,c(0)));assert.throws(()=>resolveWorkoutClock(s,90,false,c(0)));s=resolveWorkoutClock(s,0,true,c(0,1e9+90000));assert.equal(s.elapsedMs,60000);assert.equal(workoutClockFields(s).paused,true);
 const merged={...w,...workoutClockFields(s)};assert.deepEqual(Object.keys(merged).sort(),Object.keys(w).sort());assert.deepEqual(merged.completed,w.completed);assert.equal(loadWorkoutClock(merged,c(0,1e9+180000)).pending,null);
});
test('tempo observado, checkpoint/reabertura e saltos sem multiplicar duração',()=>{
 let s=loadWorkoutClock({elapsedMs:0,paused:false,resumeAt:1e9},c(0),true);s=observeWorkoutClock(s,c(10000));s=observeWorkoutClock(s,c(20000));assert.equal(s.elapsedMs,20000);
 const checkpoint={...workoutClockFields(s)};const resumed=loadWorkoutClock(checkpoint,c(0,1e9+120000));assert.equal(resumed.elapsedMs,20000);assert.equal(resumed.pending.estimate,100000);
 for(const time of [c(21000,9e9),c(21000,1),c(80000),c(1000)]){const n=observeWorkoutClock(s,time);assert.equal(n.elapsedMs,20000);assert.equal(n.pending.reason,'intervalo');assert.equal(workoutClockFields(n).paused,false);}
 s=pauseWorkoutClock(s,c(21000));assert.equal(s.elapsedMs,21000);assert.equal(s.running,false);s=resumeWorkoutClock(s,c(40000));assert.equal(observeWorkoutClock(s,c(45000)).elapsedMs,26000);
});
test('ocultar e retornar tem pendência, estimativa nunca é somada automaticamente',()=>{
 let s=loadWorkoutClock({elapsedMs:1000,paused:false,resumeAt:1e9},c(0),true);s=interruptWorkoutClock(s,c(5000));assert.equal(s.elapsedMs,6000);assert.equal(s.pending.reason,'oculto');s=refreshWorkoutEstimate(s,c(65000));assert.equal(s.pending.estimate,60000);assert.equal(s.elapsedMs,6000);s=resolveWorkoutClock(s,30,true,c(65000));assert.equal(s.elapsedMs,36000);
});
test('legado acima do limite preserva valor e só corrige total explicitamente',()=>{
 const raw={elapsedMs:MAX_WORKOUT_MS+1000,resumeAt:1e9,paused:true};let s=loadWorkoutClock(raw,c(0));assert.equal(s.elapsedMs,raw.elapsedMs);assert.equal(s.pending.kind,'total');assert.throws(()=>resolveWorkoutClock(s,18001,true,c(0)));assert.throws(()=>resolveWorkoutClock(s,5.1,true,c(0)));s=resolveWorkoutClock(s,1800,true,c(100));assert.equal(s.elapsedMs,1800000);assert.equal(s.pending,null);
});
