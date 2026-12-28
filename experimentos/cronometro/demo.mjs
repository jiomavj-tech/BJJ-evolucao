import {startClock,observeClock,pauseClock,resumeClock,checkpointClock,restoreClock,resolveClockGap,acknowledgeClockReview,acceptsRevision,finishClockProposal} from '../../experimento-cronometro.mjs';
const KEY='bjj_timer_demo_v1',get=id=>document.getElementById(id),now=()=>({mono:performance.now(),wall:Date.now()});
let raw=null,w=null,result=null,conflict=false;
const msg=t=>get('status').textContent=t;
function persist(){
 try{if(localStorage.getItem(KEY)!==raw){conflict=true;render();return false;}
 const next=JSON.stringify({schema:1,clock:w?checkpointClock(w):null,result});localStorage.setItem(KEY,next);raw=next;return true;
 }catch{conflict=true;render();return false;}
}
try{raw=localStorage.getItem(KEY);if(raw){const saved=JSON.parse(raw);if(saved.schema!==1)throw Error();result=saved.result||null;if(saved.clock&&!result){const restored=restoreClock(saved.clock,now());w=restored;if(saved.clock.running)persist();}}}catch{conflict=true;}
const format=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
function render(){
 get('elapsed').textContent=format(w?.elapsedMs??(result?.elapsedSeconds||0)*1000);
 get('start').disabled=!!w||!!result||conflict;get('pause').disabled=!w?.running||conflict;get('resume').disabled=!w||w.running||!!w.pending||!!w.review||conflict||!!result;
 get('review').hidden=!w?.review||conflict;get('gap').hidden=!w?.pending||conflict;get('finish-panel').hidden=!w||w.running||!!w.pending||!!w.review||conflict||!!result;
 get('conflict').hidden=!conflict;get('result').hidden=!result;
 if(result)get('result').textContent='Resultado fictício finalizado: '+result.elapsedSeconds+' segundos. Nenhuma sessão real ou XP registrado.';
 if(w?.review)get('review-detail').textContent='O relógio civil mudou. O tempo monotônico observado foi mantido; a diferença não foi somada.';
 if(w?.pending){const x=w.pending;get('estimate').textContent='Estimativa do relógio civil: '+(x.wallEstimate===null?'indisponível':Math.round(x.wallEstimate/1000)+' s')+'. Não foi incluída. Digite o intervalo realmente conhecido.';}
 if(conflict)msg('Conflito: cronômetro desta aba bloqueado.');else if(result)msg('Demonstração finalizada.');else if(w?.pending)msg('Intervalo precisa de confirmação.');else if(w?.review)msg('Discrepância no relógio.');else if(w)msg(w.running?'Cronômetro em andamento.':'Cronômetro pausado.');else msg('Pronto.');
}
function edit(fn){if(conflict||result)return;try{w=fn(w);if(persist())render();}catch(e){msg(e.message);}}
get('start').onclick=()=>edit(()=>startClock('demo-'+crypto.randomUUID(),now()));
get('pause').onclick=()=>edit(x=>pauseClock(x,now()));
get('resume').onclick=()=>edit(x=>resumeClock(x,now()));
get('ack').onclick=()=>edit(x=>acknowledgeClockReview(x,true));
get('resolve').onclick=()=>{const val=get('seconds').value;if(val===''||!Number.isInteger(Number(val))||Number(val)<0){msg('Informe segundos válidos, inclusive zero.');return;}edit(x=>resolveClockGap(x,Number(val)*1000,true));};
get('finish').onclick=()=>{if(conflict||result)return;try{const proposed=finishClockProposal(w,get('confirm').checked,Number(get('series').value));result=proposed;if(persist()){w=null;render();}else result=null;}catch(e){msg(e.message);}};
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue!==raw){conflict=true;render();}});
setInterval(()=>{if(w?.running&&!conflict&&!result)edit(x=>observeClock(x,now()));},1000);
render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
