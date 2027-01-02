import {DEMO_HISTORY,demoSummary} from './demo-data.mjs';
import {knownCount,formatCoverageCount} from './count-coverage.mjs';
const el=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
const fmt=d=>d.slice(8,10)+'/'+d.slice(5,7);
const mode=t=>t==='bjj'?'Jiu-jitsu':'Preparação física';
const {audit,report}=demoSummary();
const metrics=[['Registros',report.total],['Minutos anotados',report.minutes],['Dias com treino',report.days],['Rolas informados',report.measurements.rounds.total??'—',report.measurements.rounds.n+'/'+report.measurements.rounds.population+' aulas preenchidas']];
for(const [label,value,detail] of metrics){const box=node('div',undefined,'metric');box.append(node('strong',value),node('span',label));if(detail)box.appendChild(node('small',detail,'metric-detail'));el('demo-metrics').appendChild(box);}
el('demo-adherence').textContent=audit.confirmed+' de '+audit.eligible+' horários vencidos com vínculo explícito';
const progress=el('demo-progress');progress.max=audit.eligible||1;progress.value=audit.confirmed;
for(const row of audit.rows){
 const li=node('li');li.appendChild(node('strong',fmt(row.date)+' · '+mode(row.slot.kind)+' · '+row.slot.start+'–'+row.slot.end));
 const status=row.status==='confirmado'?'Confirmado explicitamente':row.status==='nao'?'Não feito, informado':row.status==='pendente'&&row.candidateIds?.length?'A confirmar · existe registro do mesmo dia':row.status==='pendente'?'A confirmar':row.status==='em_andamento'?'Em andamento':'Previsto';
 li.appendChild(node('span',status,'pill'));el('demo-plan').appendChild(li);
}
el('demo-plan-note').textContent=audit.registered+' sessões do diário no período, '+audit.unlinked+' sem vínculo explícito. Sessões fora do plano também são válidas.';
for(const row of [...DEMO_HISTORY].sort((a,b)=>a.date.localeCompare(b.date))){
 const li=node('li');li.append(node('strong',fmt(row.date)+' · '+row.title),node('div',mode(row.type)+' · '+row.duration+' min'+(row.type==='bjj'?' · '+(knownCount(row,'rounds')?row.rounds+' rolas':'rolas não informados'):'')+(Number.isInteger(row.rpe)?' · esforço '+row.rpe+'/10':' · esforço não informado'),'muted'));el('demo-diary').appendChild(li);
}
el('demo-report').textContent=report.bjj+' aulas de BJJ e '+report.physical+' sessões físicas; rolas: '+formatCoverageCount(report.measurements.rounds)+'. Técnicas anotadas em aula:';
for(const item of report.top){el('demo-techniques').appendChild(node('li',item.name+' · '+item.count+' aula(s)'));}

// Mesma interface, motor e sinais do cronômetro de treino real.
// Estado de exemplo exclusivamente em memória; nenhuma leitura do app.
import {makeIntervals,startIntervals,observeIntervals,pauseIntervals,interruptIntervals,stopIntervals,intervalCount,intervalReviewRows,reviewedIntervals} from './interval-trainer.mjs';
import {intervalCard,syncIntervalCard,timerInputs,createIntervalCue,intervalReviewSelection} from './interval-ui.mjs';
import {BY_ID} from './core.mjs';
const examples=['flexao','prancha'].map(id=>BY_ID[id]);
const demoConfig=()=>({work:'30',custom:'30',rest:'30',sets:'plan',target:'all'});
let cfg=demoConfig(),timer=null,applied=false,completed={},saved=false,audio=null,lock=null,lockRequest=null,wantAwake=false;
const clock=()=>({mono:performance.now(),wall:Date.now()});
const {intervalSound,cancelIntervalAudio}=createIntervalCue(()=>audio);
const active=()=>['running','paused'].includes(timer?.status);
const candidates=()=>examples.map((ex,i)=>({id:String(i),name:ex.name,sets:Math.min(ex.sets-(completed[i]||0),cfg.sets==='plan'?ex.sets:Number(cfg.sets))})).filter(x=>x.sets>0);
const plan=()=>candidates().filter(x=>cfg.target==='all'||cfg.target==='ex:'+x.id);
async function awake(on){
 wantAwake=!!on&&!document.hidden;
 if(!wantAwake){const prev=lock;lock=null;try{await prev?.release()}catch{}return;}
 if(lock||lockRequest||!navigator.wakeLock)return;
 let req;try{req=navigator.wakeLock.request('screen');lockRequest=req;const next=await req;if(!wantAwake||document.hidden){await next.release();return;}lock=next;next.addEventListener?.('release',()=>{if(lock===next)lock=null});}catch{}finally{if(lockRequest===req)lockRequest=null;}
}
function unlock(){try{const A=window.AudioContext||window.webkitAudioContext;if(A){audio=audio||new A();audio.resume?.().catch?.(()=>{})}}catch{}}
function warning(){return timer?.reason==='oculto'?'Pausado quando a página ficou oculta. Retome quando estiver pronto.':timer?.reason?'Intervalo ou relógio não acompanhado. A fase seguinte não foi pulada. Retome quando estiver pronto.':applied?'Séries confirmadas no checklist de exemplo. Confira os dados e salve a sessão simulada.':''}
function sync(){
 if(saved)return;
 syncIntervalCard('physical',cfg,timer,{plan:plan(),candidates:candidates(),applied,warning:warning()});
 const n=Object.values(completed).reduce((a,b)=>a+b,0),total=examples.reduce((a,b)=>a+b.sets,0);
 el('demo-series-count').textContent=n+'/'+total+' séries';el('demo-series-fill').style.width=(100*n/total)+'%';
 examples.forEach((_,i)=>{el('demo-sets-'+i).textContent=String(completed[i]||0)});
 el('demo-save').disabled=active()||!n;
}
function reset(){
 cancelIntervalAudio();awake(false);timer=null;completed={};applied=false;saved=false;cfg=demoConfig();
 el('demo-timer').innerHTML=intervalCard('physical',cfg,timer,{demo:true});
 el('demo-checklist').hidden=false;el('demo-saved').hidden=true;el('demo-message').textContent='';sync();
}
function scrollCard(){el('interval-card').scrollIntoView({behavior:'instant',block:'start'});}
function start(resume=false){
 if(resume){if(timer?.status!=='paused')return;}
 else{
  if(active())return;
  try{const input=timerInputs(cfg);if(!String(cfg.rest).trim()||cfg.work==='custom'&&!String(cfg.custom).trim())throw Error('Informe os tempos.');
   timer=makeIntervals(plan(),input.work,input.rest);applied=false;
  }catch(e){el('demo-message').textContent=e.message;return;}
 }
 el('demo-message').textContent='';unlock();timer=startIntervals(timer,clock());awake(true);sync();scrollCard();
}
function pause(hidden=false){if(timer?.status!=='running')return;cancelIntervalAudio();timer=hidden?interruptIntervals(timer,'oculto'):pauseIntervals(timer,clock());awake(false);sync();}
for(const [i,ex] of examples.entries()){
 const div=node('div',undefined,'session-step');const icon=node('div','•','exicon');icon.setAttribute('aria-hidden','true');const body=node('div',undefined,'exbody');body.append(node('h3',ex.name),node('p',ex.sets+' séries de '+ex.dose));const row=node('div',undefined,'count-pill'),out=node('output','0');out.id='demo-sets-'+i;row.append(out,node('span','de '+ex.sets+' séries','small muted'));body.append(row);div.append(icon,body);el('demo-exercises').append(div);
}
el('demo-practice').addEventListener('change',e=>{const key={'interval-work':'work','interval-custom':'custom','interval-rest':'rest','interval-sets':'sets','interval-target':'target'}[e.target.id];if(key&&!active()){cfg[key]=e.target.value;sync();}});
el('demo-practice').addEventListener('input',e=>{const key={'interval-custom':'custom','interval-rest':'rest'}[e.target.id];if(key&&!active()){cfg[key]=e.target.value;sync();}});
el('demo-practice').addEventListener('click',e=>{
 const action=e.target.closest('button')?.dataset.action;
 if(action==='intervalStart')start();
 else if(action==='intervalResume')start(true);
 else if(action==='intervalPause')pause();
 else if(action==='intervalStop'&&active()){cancelIntervalAudio();timer=stopIntervals(timer,clock());awake(false);sync();}
 else if(action==='intervalConfigure'&&!active()){
  if(timer&&intervalCount(timer)>0&&!applied&&!confirm('Configurar nova sequência sem confirmar os intervalos anteriores do exemplo?'))return;
  cancelIntervalAudio();timer=null;applied=false;sync();scrollCard();
 }else if(['intervalApply','intervalApplyPartial'].includes(action)&&timer&&!active()&&!applied&&intervalCount(timer)>0){
  const counts=reviewedIntervals(timer,action==='intervalApplyPartial'?intervalReviewSelection():Object.fromEntries(intervalReviewRows(timer).map(x=>[x.id,x.count])));
  if(!counts){el('demo-message').textContent='Escolha pelo menos uma série de exemplo.';return;}
  const n=Object.values(counts).reduce((a,b)=>a+b,0);
  if(!confirm('Demonstração: simular a confirmação dos '+n+' intervalos cronometrados? Nenhum treino real será registrado.'))return;
  for(const [id,count] of Object.entries(counts))completed[id]=Math.min(examples[Number(id)].sets,(completed[id]||0)+count);
  applied=true;sync();el('demo-checklist').scrollIntoView({behavior:'instant',block:'start'});
 }else if(action==='demoSave'&&!active()&&!el('demo-save').disabled){
  saved=true;el('demo-timer').hidden=true;el('demo-checklist').hidden=true;el('demo-saved').hidden=false;el('demo-saved').scrollIntoView({behavior:'instant',block:'start'});
 }else if(action==='demoReset'){
  if(active()&&!confirm('Reiniciar apenas a demonstração?'))return;
  el('demo-timer').hidden=false;reset();scrollCard();
 }
});
setInterval(()=>{if(timer?.status!=='running')return;if(document.hidden){pause(true);return;}const out=observeIntervals(timer,clock());timer=out.timer;if(out.signal)intervalSound(out.signal);if(timer.status!=='running')awake(false);sync();},250);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelIntervalAudio();pause(true);awake(false)}});
window.addEventListener('pagehide',()=>{cancelIntervalAudio();pause(true);awake(false)});
reset();
