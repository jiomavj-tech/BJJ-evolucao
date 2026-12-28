/** Relógio da sessão física: compatível com campos persistidos antigos.
 * Nenhuma chave ou schema novo. Tempo não observado exige confirmação. */
export const MAX_WORKOUT_MS=300*60000;
const MAX_GAP=15000,TOLERANCE=2000;
const valid=n=>Number.isFinite(n)&&n>=0;
const validWall=n=>Number.isFinite(n)&&n>=0;
const clock=c=>{if(!c||!valid(c.mono)||!validWall(c.wall))throw Error('Relógio inválido');return {mono:c.mono,wall:c.wall};};
const estimate=(from,to)=>validWall(from)&&from>0&&validWall(to)&&to>=from?to-from:null;
export function loadWorkoutClock(workout,clockNow,startNew=false){
 const now=clock(clockNow),elapsed=Number(workout?.elapsedMs)||0;
 if(!valid(elapsed))throw Error('Duração armazenada inválida');
 const from=validWall(workout?.resumeAt)?workout.resumeAt:validWall(workout?.startedAt)?workout.startedAt:0;
 const base={elapsedMs:elapsed,running:false,sample:null,checkpointWall:from,pending:null};
 if(elapsed>MAX_WORKOUT_MS)return {...base,pending:{kind:'total',reason:'limite',estimate:null}};
 if(startNew)return {...base,running:true,sample:now,checkpointWall:now.wall};
 if(!workout?.paused)return {...base,pending:{kind:'gap',reason:'reabertura',estimate:estimate(from,now.wall)}};
 return base;
}
export function observeWorkoutClock(s,clockNow){
 const now=clock(clockNow);if(!s.running)return s;
 const dm=now.mono-s.sample.mono,dw=now.wall-s.sample.wall;
 if(dm<0||dm>MAX_GAP||Math.abs(dm-dw)>TOLERANCE)return {...s,running:false,sample:null,pending:{kind:'gap',reason:'intervalo',estimate:estimate(s.sample.wall,now.wall)}};
 if(s.elapsedMs+dm>MAX_WORKOUT_MS)return {...s,running:false,sample:null,pending:{kind:'total',reason:'limite',estimate:null}};
 return {...s,elapsedMs:s.elapsedMs+dm,sample:now,checkpointWall:now.wall};
}
export function pauseWorkoutClock(s,clockNow){
 const next=observeWorkoutClock(s,clockNow);return next.running?{...next,running:false,sample:null}:next;
}
export function interruptWorkoutClock(s,clockNow){
 const next=observeWorkoutClock(s,clockNow);return next.running?{...next,running:false,sample:null,pending:{kind:'gap',reason:'oculto',estimate:null}}:next;
}
export function refreshWorkoutEstimate(s,clockNow){
 const now=clock(clockNow);if(s.pending?.reason!=='oculto')return s;
 return {...s,pending:{...s.pending,estimate:estimate(s.checkpointWall,now.wall)}};
}
export function resumeWorkoutClock(s,clockNow){
 const now=clock(clockNow);if(s.running||s.pending)throw Error('Confirme o intervalo antes de retomar');
 return {...s,running:true,sample:now,checkpointWall:now.wall};
}
export function resolveWorkoutClock(s,seconds,explicit,clockNow){
 const now=clock(clockNow);if(explicit!==true||!s.pending||!Number.isInteger(seconds)||seconds<0)throw Error('Confirmação ou segundos inválidos');
 const elapsed=s.pending.kind==='total'?seconds*1000:s.elapsedMs+seconds*1000;
 if(!valid(elapsed)||elapsed>MAX_WORKOUT_MS)throw Error('O total deve ficar entre 0 e 300 minutos');
 return {...s,elapsedMs:elapsed,running:false,sample:null,pending:null,checkpointWall:now.wall};
}
/** Campos antigos: pausa real = true, sessão em execução/interrompida sem resolução = false.
 * Reabrir sempre exige revisar a faixa desde o último checkpoint conhecido. */
export function workoutClockFields(s){
 return {elapsedMs:s.elapsedMs,resumeAt:s.checkpointWall,paused:!s.running&&!s.pending};
}
