/** Cronômetros auxiliares de rounds/descanso: somente memória da página.
 * Não grava treinos, não altera XP ou sessões físicas persistidas. */
const GAP_LIMIT=15000,TOLERANCE=2000;
const finite=n=>Number.isFinite(n)&&n>=0;
const clock=c=>{if(!c||!finite(c.mono)||!Number.isFinite(c.wall))throw Error('Relógio inválido');return {mono:c.mono,wall:c.wall};};
function elapsed(before,after){const c=clock(after),dm=c.mono-before.mono,dw=c.wall-before.wall;
 if(dm<0||dm>GAP_LIMIT||Math.abs(dm-dw)>TOLERANCE)return {c,ms:0,reason:'intervalo'};
 return {c,ms:dm,reason:null};}
export function makeRounds(roundMs=300000,restMs=60000,total=5){
 if(!Number.isInteger(roundMs)||roundMs<60000||roundMs>600000||!Number.isInteger(restMs)||restMs<0||restMs>120000||!Number.isInteger(total)||total<1||total>10)throw Error('Configuração do timer inválida');
 return {running:false,started:false,phase:'round',round:1,total,roundMs,restMs,remainingMs:roundMs,done:false,last:null,reason:null};
}
export function startRounds(t,c){if(t.running||t.done)return t;return {...t,running:true,started:true,last:clock(c),reason:null};}
export function observeRounds(t,c){
 if(!t.running)return {timer:t,signal:false};
 const d=elapsed(t.last,c);if(d.reason)return {timer:{...t,running:false,last:null,reason:d.reason},signal:false};
 let n={...t,last:d.c,remainingMs:t.remainingMs-d.ms},signal=false;
 while(n.running&&n.remainingMs<=0){signal=true;
  if(n.phase==='round'){if(n.round>=n.total){n={...n,running:false,done:true,remainingMs:0,last:null};break;}
   n={...n,phase:'rest',remainingMs:n.remainingMs+n.restMs};
  }else n={...n,phase:'round',round:n.round+1,remainingMs:n.remainingMs+n.roundMs};
 }
 return {timer:n,signal};
}
export function pauseRounds(t,c,reason=null){
 const n=observeRounds(t,c).timer;if(!n.running)return n;
 return {...n,running:false,last:null,reason};
}
export function makeRest(seconds=60,sets=0){
 if(!Number.isInteger(seconds)||seconds<10||seconds>300||!Number.isInteger(sets)||sets<0)throw Error('Descanso inválido');
 return {rest:seconds,sets,remainingMs:0,running:false,last:null,reason:null};
}
export function beginRest(t,c){
 if(t.running||t.remainingMs>0)return t;
 return {...t,sets:t.sets+1,remainingMs:t.rest*1000,running:true,last:clock(c),reason:null};
}
export function observeRest(t,c){
 if(!t.running)return {timer:t,signal:false};
 const d=elapsed(t.last,c);if(d.reason)return {timer:{...t,running:false,last:null,reason:d.reason},signal:false};
 const remaining=Math.max(0,t.remainingMs-d.ms);return {timer:{...t,remainingMs:remaining,running:remaining>0,last:remaining?d.c:null},signal:remaining===0};
}
export function pauseRest(t,c,reason=null){
 const n=observeRest(t,c).timer;if(!n.running)return n;return {...n,running:false,last:null,reason};
}
export function resumeRest(t,c){return t.running||t.remainingMs<=0?t:{...t,running:true,last:clock(c),reason:null};}
export function extendRest(t){return t.remainingMs>0?{...t,remainingMs:Math.min(300000,t.remainingMs+15000)}:t;}
export function skipRest(t){return {...t,remainingMs:0,running:false,last:null,reason:null};}
