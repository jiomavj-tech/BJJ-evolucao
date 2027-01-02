/** Timer de trabalho/descanso. Apenas intervalos do relógio, nunca repetições,
 * séries físicas confirmadas, histórico ou XP. Nenhuma persistência. */
const MAX_GAP=15000,TOLERANCE=2000,MAX_INTERVALS=200;
const bounded=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
function clock(c){if(!c||!Number.isFinite(c.mono)||c.mono<0||!Number.isFinite(c.wall))throw Error('Relógio inválido');return {mono:c.mono,wall:c.wall};}
export function makeIntervals(exercises,workSeconds=30,restSeconds=30){
 if(!bounded(workSeconds,5,300)||!bounded(restSeconds,0,300)||!Array.isArray(exercises)||!exercises.length||exercises.length>100)throw Error('Use trabalho de 5–300 s e descanso de 0–300 s.');
 const slots=[];
 for(const x of exercises){
  if(typeof x?.id!=='string'||!x.id||typeof x.name!=='string'||!x.name.trim()||!bounded(x.sets,1,20))throw Error('Exercício ou número de séries inválido.');
  for(let i=1;i<=x.sets;i++){slots.push({id:x.id,name:x.name,series:i,sets:x.sets});if(slots.length>MAX_INTERVALS)throw Error('Limite de 200 intervalos por sequência.');}
 }
 return {slots,workMs:workSeconds*1000,restMs:restSeconds*1000,status:'ready',phase:'work',cursor:0,remainingMs:workSeconds*1000,last:null,reason:null};
}
export const intervalCount=t=>t.status==='done'?t.slots.length:t.cursor;
export const intervalSlot=t=>t.slots[Math.min(t.cursor,t.slots.length-1)];
export function startIntervals(t,c){return ['ready','paused'].includes(t.status)?{...t,status:'running',last:clock(c),reason:null}:t;}
function nextPhase(t){
 if(t.phase==='work'){
  const next=t.cursor+1;
  if(next>=t.slots.length)return {...t,cursor:next,status:'done',remainingMs:0,last:null};
  return {...t,cursor:next,phase:t.restMs?'rest':'work',remainingMs:t.restMs||t.workMs};
 }
 return {...t,phase:'work',remainingMs:t.workMs};
}
export function observeIntervals(t,c){
 if(t.status!=='running')return {timer:t,signal:null};
 const now=clock(c),dm=now.mono-t.last.mono,dw=now.wall-t.last.wall;
 if(dm<0||dm>MAX_GAP||Math.abs(dm-dw)>TOLERANCE)return {timer:{...t,status:'paused',last:null,reason:'intervalo'},signal:null};
 if(dm<t.remainingMs)return {timer:{...t,remainingMs:t.remainingMs-dm,last:now},signal:null};
 const remainder=dm-t.remainingMs,next=nextPhase({...t,last:now});
 if(next.status==='done')return {timer:next,signal:'done'};
 // A delayed tick that crossed another whole phase could not announce that
 // phase in time. Pause at the beginning of the next phase instead of
 // silently skipping it / accumulating late beeps.
 if(remainder>=next.remainingMs)return {timer:{...next,status:'paused',last:null,reason:'intervalo'},signal:null};
 return {timer:{...next,remainingMs:next.remainingMs-remainder},signal:next.phase};
}
export function pauseIntervals(t,c,reason=null){
 if(t.status!=='running')return t;
 const out=observeIntervals(t,c).timer;
 return out.status==='running'?{...out,status:'paused',last:null,reason}:out.status==='paused'&&reason?{...out,reason}:out;
}
export function interruptIntervals(t,reason='intervalo'){
 return t.status==='running'?{...t,status:'paused',last:null,reason}:t;
}
export function stopIntervals(t,c){
 if(t.status==='ready'||t.status==='done'||t.status==='stopped')return t;
 const next=t.status==='running'?pauseIntervals(t,c):t;
 return next.status==='done'?next:{...next,status:'stopped',last:null,reason:null};
}

/** Revisão explícita e independente do checklist. Os tempos não provam execução.
 * Cada linha só pode confirmar até os intervalos observados daquele exercício. */
export function intervalReviewRows(t){
 if(!t||!['done','stopped'].includes(t.status))return [];
 const rows=new Map();
 for(const x of t.slots.slice(0,intervalCount(t))){
  const row=rows.get(x.id)||{id:x.id,name:x.name,count:0};
  row.count++;rows.set(x.id,row);
 }
 return [...rows.values()];
}
export function reviewedIntervals(t,selection){
 const rows=intervalReviewRows(t);
 if(!rows.length||!selection||typeof selection!=='object'||Array.isArray(selection))return null;
 const allowed=new Map(rows.map(x=>[x.id,x.count])),out=Object.create(null);
 for(const [id,n] of Object.entries(selection)){
  if(!allowed.has(id)||!Number.isInteger(n)||n<0||n>allowed.get(id))return null;
  if(n>0)out[id]=n;
 }
 return Object.keys(out).length?out:null;
}
