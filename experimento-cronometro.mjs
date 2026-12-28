/** Protótipo puro, não carregado pelo app. Relógios fornecidos pelo chamador.
 * performance.now é local ao documento; wall serve somente para diagnóstico/estimativa após reload.
 * Nenhum histórico, XP, agenda ou persistência real é criado aqui.
 */
const TOLERANCE=2000,MAX_OBSERVED_GAP=5*60000,MAX_SESSION=300*60000;
const validMs=n=>Number.isFinite(n)&&n>=0;
const validClock=c=>c&&validMs(c.mono)&&Number.isFinite(c.wall);
const check=c=>{if(!validClock(c))throw Error('Relógio inválido');};
const next=(w,patch)=>({...w,...patch,rev:w.rev+1});
export function startClock(id,c){check(c);if(typeof id!=='string'||!id)throw Error('ID inválido');return {id,rev:0,elapsedMs:0,running:true,mono:c.mono,wall:c.wall,pending:null,review:null};}
export function observeClock(w,c){
 check(c);if(!w.running)return w;
 const dm=c.mono-w.mono,dw=c.wall-w.wall;
 if(dm<0||dm>MAX_OBSERVED_GAP){
  return next(w,{running:false,mono:c.mono,wall:c.wall,pending:{reason:dm<0?'reset-monotonic':'intervalo-nao-observado',monotonicEstimate:dm>=0?dm:null,wallEstimate:dw>=0?dw:null,discrepancy:Math.abs(dm-dw)>TOLERANCE}});
 }
 const elapsed=w.elapsedMs+dm;
 if(elapsed>MAX_SESSION)return next(w,{running:false,mono:c.mono,wall:c.wall,pending:{reason:'limite',monotonicEstimate:dm,wallEstimate:dw>=0?dw:null,discrepancy:true}});
 return next(w,{elapsedMs:elapsed,mono:c.mono,wall:c.wall,review:Math.abs(dm-dw)>TOLERANCE?{reason:'salto-relogio',monotonicMs:dm,wallMs:dw}:w.review});
}
export function pauseClock(w,c){const observed=observeClock(w,c);return observed.running?next(observed,{running:false}):observed;}
export function resumeClock(w,c){check(c);if(w.running||w.pending||w.review)throw Error('Confira a pendência antes de retomar');return next(w,{running:true,mono:c.mono,wall:c.wall});}
export function acknowledgeClockReview(w,explicit){if(explicit!==true||!w.review)throw Error('Confirmação explícita necessária');return next(w,{review:null});}
/** Resolver um intervalo não observado com tempo manual, ou 0 explícito. Nunca aceita automaticamente estimativa. */
export function resolveClockGap(w,milliseconds,explicit){
 if(explicit!==true||!w.pending||!validMs(milliseconds)||w.elapsedMs+milliseconds>MAX_SESSION)throw Error('Confirmação/tempo inválidos');
 return next(w,{elapsedMs:w.elapsedMs+milliseconds,pending:null,running:false,review:null});
}
export function checkpointClock(w){return {schema:1,id:w.id,rev:w.rev,elapsedMs:w.elapsedMs,running:w.running,wall:w.wall,pending:w.pending,review:w.review};}
/** Novo documento não pode reutilizar performance.now da aba anterior.
 * Tempo entre checkpoints não é automaticamente creditado, mesmo com wall plausível.
 */
export function restoreClock(saved,c){
 check(c);if(saved?.schema!==1||typeof saved.id!=='string'||!Number.isInteger(saved.rev)||!validMs(saved.elapsedMs)||saved.elapsedMs>MAX_SESSION||!Number.isFinite(saved.wall))throw Error('Checkpoint inválido');
 const dw=c.wall-saved.wall;
 const w={...saved,mono:c.mono,wall:c.wall,running:false};
 delete w.schema;
 if(saved.running)return next(w,{pending:{reason:'reload-intervalo-nao-observado',monotonicEstimate:null,wallEstimate:dw>=0?dw:null,discrepancy:dw<0||dw>MAX_OBSERVED_GAP}});
 return w;
}
/** Simula guarda de revisão (não garante CAS atômico do browser; integração usa proteção de aba existente). */
export function acceptsRevision(expected,current){return expected?.id===current?.id&&expected?.rev===current?.rev;}
/** Só recomenda a duração contabilizada; a confirmação de sessão/XP é função separada do aplicativo. */
export function finishClockProposal(w,explicit,seriesDone){
 if(explicit!==true||w.running||w.pending||w.review||!Number.isInteger(seriesDone)||seriesDone<1||w.elapsedMs<=0)throw Error('Sessão não confirmada');
 return {sessionId:w.id,elapsedSeconds:Math.floor(w.elapsedMs/1000),reviewed:true};
}
