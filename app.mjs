import {emptyFinish,timerSnapshot,setSeriesField,validCustomRoutine} from './physical-draft.mjs';
import { EQUIPMENT, EQUIPMENT_GROUPS, EQUIPMENT_HINTS, TRAINING_SOURCES, explicitEquipment, validGearInventory, requiredEquipment, requirementText, missingEquipment, equipmentCompatible, exerciseInfo } from './home-training.mjs';
import {loadWorkoutClock,observeWorkoutClock,pauseWorkoutClock,interruptWorkoutClock,refreshWorkoutEstimate,resumeWorkoutClock,resolveWorkoutClock,workoutClockFields} from './workout-clock.mjs';
import {intervalCard as sharedIntervalCard,syncIntervalCard,timerInputs,createIntervalCue,intervalReviewSelection} from './interval-ui.mjs';
import {makeIntervals,startIntervals,observeIntervals,pauseIntervals,interruptIntervals,stopIntervals,intervalCount,intervalSlot,intervalReviewRows,reviewedIntervals} from './interval-trainer.mjs';
import {makeRounds,startRounds,observeRounds,pauseRounds,makeRest,beginRest,observeRest,pauseRest,resumeRest,extendRest,skipRest} from './timers.mjs';
import { monthReport, monthReportHtml, validMonth, monthlyComparison,monthlyComparisonHtml,comparisonDescription,comparisonRows,comparisonPeriodLabel,COMPARISON_NOTE } from './reports.mjs';
import { DRAFT_FIELDS,DRAFT_PENDING,readDiaryDraft,writeDiaryDraft,removeDiaryDraft,draftSourceHash,sameDraftContent } from './diary-draft.mjs';
import { VERSION, DEFAULT_PROFILE, EXERCISES, BY_ID, LABELS, makePlan, legacyWorkoutPlan, safe, isoLocalDate, summarize, validateImport, validateSession, validActiveWorkout } from './core.mjs';
import { TRACKS, skillIndex, skillCompleted, stageAllowed, recordedSets, weeklyLoad, visualGuide } from './evolution.mjs';
import { DEFAULT_REMINDERS, normalizeReminders, AWARDS, gamification, calendarUrl, calendarIcs, inQuietTime } from './gamification.mjs';
import { imagesHtml, remoteImages, matchCount, bjjDiagram, animatedPhoto } from './visuals.mjs';
import { techniqueDiagram, positionFor, POSITION_LABELS } from './positions.mjs';
import { ATTACKS, LEADS_TO, CHAINS, NODES, START, roleLabel, nodeLabel, planFor, togglePlan, gameLine, nodesWithTech } from './gameplan.mjs';
import { AREAS, SIDES, RED_FLAGS, knownInjuryArea,knownInjurySide, active, currentPain, injuryLabel, injuryFor, avoidedIds, daysSince } from './injuries.mjs';
import { PLAN_LENGTHS, SLOT_KINDS, REASONS, knownPlanReason, WEEKDAYS, planEnd, occurrences, statuses, pendingList, adherence, planActive, planIcs, googleCalendarUrl, slotMinutes, validPlan } from './schedule.mjs';
import {auditPlan,linkExisting,unlinkInvalid} from './plan-audit.mjs';
import {findHistory,parseQuery,exerciseName} from './history-search.mjs';
import {optionalInteger,knownCount,countCoverage} from './count-coverage.mjs';
import {originStorageInfo,storageDiagnostic,formatStorageBytes} from './storage-diagnostics.mjs';
import {copySelectedPhoto} from './photo-copy.mjs';
import {readBackupFile,inspectBackupFile} from './backup-inspection.mjs';
import {offlinePacketStatus} from './offline-packet.mjs';
import {localCalendarZone} from './calendar-timezone.mjs';
import {rawRecoveryBytes} from './raw-recovery-copy.mjs';
import {recordsOnlyCopy} from './records-only-copy.mjs';
import {STUDY_PATHS,studyPathTechniques} from './study-paths.mjs';
import {rememberDetailOrigin,restoreDetailOpener} from './navigation-memory.mjs';
import { COLORS, PERIODS, buckets, stackedBars, legend, dataTable, METRICS } from './charts.mjs';
import { loadAllMedia, saveFrame, removeFrame, exportMedia, importMedia, validMedia, stageRestore, stagedRestore, settleRestore, inspectLocalMediaFootprint } from './media.mjs';
import { buildQuick, totalMinutes, estimateSeconds, swapOptions, restFor, eligible, REST_OPTIONS } from './quick.mjs';
import { TECHNIQUES, TECH_BY_ID, TECH_CATEGORIES, TECH_LEVELS, TECH_GI, TECH_STATUS, TROUBLE_SPOTS, SESSION_KINDS, videoSearchUrl, techniqueStatus, techniqueSummary, filterTechniques, techniqueReviewQueue, aliasesFor, techniqueSources } from './techniques.mjs';
import { PARTNER_OUT, partnerStats, knownPartners, BELTS, IBJJF_MIN_MONTHS, DEFAULT_BELT_STATE, normalizeBelt, sortedPromotions, currentBelt, beltStats, formatDuration, bjjStats, monthSessions, techniqueHistory, techName } from './bjj.mjs';

const STORAGE_KEY='calistenia_bjj_v1',RESTORE_KEY='bjj_evolucao_restauracao_pendente';
function pendingRestore(){try{return localStorage.getItem(RESTORE_KEY);}catch{return null;}}
let restoreLock=!!pendingRestore(),restoreBusy=false,restoreConflict=false;
const content=document.getElementById('content');
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options=(map,value)=>Object.entries(map).map(([id,name])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(name)}</option>`).join('');
const fmtDate=(v)=>{const d=new Date((v||isoLocalDate())+'T12:00:00');return Number.isNaN(d.valueOf())?esc(v):d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});};
const greeting=()=>new Date().getHours()<12?'Bom dia':new Date().getHours()<18?'Boa tarde':'Boa noite';
function freshState(){return {schema:VERSION,profile:{...DEFAULT_PROFILE},history:[],workout:null,skills:{},reminders:{...DEFAULT_REMINDERS},belt:normalizeBelt(),techniques:{},gameplan:{},injuries:[],plan:null,planHistory:[]};}
/* BJJ-V11-PATCH — proteção contra sobrescrita de dados inválidos */
let memoryOnly=false,storageReadOnly=false,storageConflict=false,lastRaw=null,lastSaveError='';
let recoveryRaw=null,recoveryUnknownInjury=false,recoveryUnknownReason=false;
function load(){let raw=null;recoveryRaw=null;recoveryUnknownInjury=false;recoveryUnknownReason=false;
 try{raw=localStorage.getItem(STORAGE_KEY);lastRaw=raw;storageConflict=false;if(!raw)return freshState();const v=JSON.parse(raw);
 recoveryUnknownInjury=Array.isArray(v?.injuries)&&v.injuries.some(i=>i&&(!knownInjuryArea(i.area)||(i.side!==undefined&&!knownInjurySide(i.side))));
 const log=v?.plan?.log;recoveryUnknownReason=!!log&&typeof log==='object'&&Object.values(log).some(l=>l&&l.r!==undefined&&!knownPlanReason(l.r));
 if(!validateImport(v)||!validActiveWorkout(v.workout,v.profile.days))throw Error('Dados inválidos');
 return {...freshState(),...v,history:withIds(v.history),profile:{...DEFAULT_PROFILE,...v.profile},reminders:normalizeReminders(v.reminders),belt:normalizeBelt(v.belt),techniques:v.techniques||{},gameplan:v.gameplan||{},injuries:v.injuries||[],plan:v.plan||null,planHistory:v.planHistory||[]};
 }catch(err){recoveryRaw=typeof raw==='string'?raw:null;memoryOnly=true;storageReadOnly=true;return freshState();}}
let state=load(),tab='inicio',search='',filter='todos',selectedExercise=null,exerciseReturn='exercicios',selectedTrack=null,installPrompt=null,toastTimer=null;
// Registros antigos ganham id fixo na primeira abertura, para poder editar e apagar um a um.
try{const raw=localStorage.getItem(STORAGE_KEY);if(raw&&!restoreLock&&!memoryOnly&&JSON.parse(raw).history?.some(x=>!x.id)){const migrated=JSON.stringify(state);localStorage.setItem(STORAGE_KEY,migrated);lastRaw=migrated;}}catch{}
let gearFilter='todos',physicalVariations=new Map(),customDraft=null;
let libMode='tecnicas',techQuery='',techCat='todas',techStatusFilter='todos',selectedTech=null,techReturn='exercicios';
let studyPathsOpen=false,openedStudyPaths=new Set();
let techLevel='todos',techGi='todos',techExtraOpen=false;
let techniqueOrigin=null,exerciseOrigin=null;
let diaryDraft={given:[],taken:[],worked:[],partners:[]},activeDraftId=null;
let diaryQuery='',diaryKind='todos',diaryLimit=12;
let historyQuery='',historyType='todos',historyFrom='',historyTo='',historyLimit=24,progressMoreOpen=false;
let reportMonth=isoLocalDate().slice(0,7);
let editingId=null,editReturn='evolucao';
let userMedia={},mediaReady=false,mapPos='guarda_fechada';
let localDiagnostic=null,localDiagnosticBusy=false,localDiagnosticAt=null;
let backupCheck=null,backupCheckBusy=false,backupCheckSerial=0;
let offlinePacketResult=null,offlinePacketBusy=false,offlinePacketAt=null;
let planDraft=null,confirmKey=null,missKey=null,pendingLimit=6,auditLimit=12,chartPeriod='12s',chartSel={},chartDetailPage=0;
const PUBLIC_APP_URL='https://jiomavj-tech.github.io/BJJ-evolucao/';
const APP_URL=globalThis.location?location.origin+location.pathname.replace(/index\.html$/,''):'https://jiomavj-tech.github.io/BJJ-evolucao/';
let quickDraft=null,quickVariant=0,timerMode='bjj',wakeLock=null;
let calTimer=makeRest();
let workoutClockOwner=null,workoutClock=null,physicalRest=null,restInterrupted=false,lastWorkCheckpoint=0;
const observedClock=()=>({mono:performance.now(),wall:Date.now()});
const clockWarning=r=>r==='oculto'?'Pausado quando a página ficou oculta. Retome quando estiver pronto.':r==='modo'?'Pausado ao trocar de cronômetro. Retome quando quiser.':r?'Intervalo ou relógio não acompanhado. O trecho incerto não foi contado; retome quando estiver pronto.':'';
function alarm(){beep();setTimeout(beep,260);setTimeout(beep,520);try{navigator.vibrate?.([260,120,260,120,260]);}catch{}}
let wakeWanted=false,wakePending=null;
async function keepAwake(on){wakeWanted=!!on&&document.visibilityState==='visible';if(!wakeWanted){const lock=wakeLock;wakeLock=null;try{await lock?.release()}catch{}return;}if(wakeLock||wakePending||!navigator.wakeLock)return;let request;try{request=navigator.wakeLock.request('screen');wakePending=request;const lock=await request;if(!wakeWanted||document.hidden){await lock.release();return;}wakeLock=lock;lock.addEventListener?.('release',()=>{if(wakeLock===lock)wakeLock=null;});}catch{}finally{if(wakePending===request)wakePending=null;}}
const BACKUP_KEY='bjj_evolucao_ultimo_backup',BACKUP_SUMMARY_KEY='bjj_evolucao_ultimo_backup_resumo';
const APP_BUILD='5.1 · revisão 02/01/2027';
function newId(){return crypto.randomUUID?.()||String(Date.now())+Math.random().toString(16).slice(2);}
function withIds(h){return (h||[]).map(s=>s&&s.id?s:{...s,id:newId()});}
function basePhysicalPlan(){
 const plan=makePlan(state.profile,{avoid:avoidedIds(state.injuries)}),load=weeklyLoad(state.history);
 if(load.high&&!plan.recovery){plan.days=plan.days.slice(0,2);plan.why+=' Foram registrados vários treinos de BJJ nesta semana: considere reduzir volume e inserir recuperação.';}return plan;
}
function currentPlan(){
 const plan=basePhysicalPlan(),avoid=avoidedIds(state.injuries);
 for(const [i,d] of plan.days.entries()){
  const ids=new Set(d.items.map(e=>e.id));
  d.items=d.items.map((ex,j)=>{
   const saved=physicalVariations.get(i+':'+j),alt=BY_ID[saved?.choice];
   if(!saved||saved.baseId!==ex.id||!alt||alt.pattern!==ex.pattern||!safe(alt,state.profile)||avoid.has(alt.id)||ids.has(alt.id))return ex;
   ids.delete(ex.id);ids.add(alt.id);return alt;
  });
 }
 return plan;
}
function freezeLegacyWorkout(){
 const w=state.workout;if(!w||w.day)return;
 const oldDay=legacyWorkoutPlan(state.profile).days[w.index];if(oldDay?.items?.length)w.day={title:oldDay.title,ids:oldDay.items.map(e=>e.id)};
}
function save(){
 const failed=msg=>{lastSaveError=msg;memoryOnly=true;notify(msg);return false;};
 if(restoreLock||pendingRestore())return failed('Restauração pendente. Seus ajustes não foram gravados.');
 if(storageReadOnly)return failed('Dados anteriores inválidos: gravação bloqueada. Restaure um backup em Ajustes.');
 try{
   if(storageConflict||localStorage.getItem(STORAGE_KEY)!==lastRaw){storageConflict=true;return failed('Outra aba alterou os dados. Esta cópia está só na memória; faça um backup de emergência antes de sair.');}
   syncWorkoutFields();const raw=JSON.stringify(state);localStorage.setItem(STORAGE_KEY,raw);lastRaw=raw;memoryOnly=false;lastSaveError='';return true;
 }catch{return failed('Armazenamento indisponível. Seus ajustes ficaram só na memória; exporte um backup antes de sair.');}
}
function notifySaved(msg){notify(lastSaveError||msg);}
function notify(msg){const t=document.getElementById('toast');t.textContent=msg;t.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.display='none',3900);}

function detailOrigin(btn){return rememberDetailOrigin(content,btn,{tab,mode:libMode,scroll:window.scrollY});}
function returnFromDetail(origin,fallback){
 if(!origin){go(fallback);return;}
 libMode=origin.mode;go(origin.tab);
 const target=restoreDetailOpener(content,origin);
 window.scrollTo({top:origin.scroll,behavior:'instant'});
 if(!target)return;
 target.focus({preventScroll:true});
 const r=target.getBoundingClientRect(),top=(document.querySelector('.topbar')?.getBoundingClientRect().bottom||0)+8,bottom=(document.querySelector('.bottom-nav')?.getBoundingClientRect().top||innerHeight)-8;
 const middle=r.top+r.height/2;
 if(middle<top||middle>bottom)target.scrollIntoView({block:'center',behavior:'instant'});
}

function go(next){pauseIntervalsForNavigation(next);techniqueOrigin=null;exerciseOrigin=null;if(tab==='diario'&&activeDraftId){activeDraftId=null;diaryDraft={given:[],taken:[],worked:[],partners:[]};}if(next!=='diario'&&next!=='editar'&&editingId){editingId=null;diaryDraft={given:[],taken:[],worked:[],partners:[]};}tab=next;selectedExercise=null;selectedTech=null;render();content.focus?.({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
function header(eyebrow,title,subtitle=''){return `<header class="top-section"><div class="eyebrow">${esc(eyebrow)}</div><h1 class="headline">${title}</h1>${subtitle?`<p class="lead">${subtitle}</p>`:''}</header>`;}
function section(title,body,classes=''){return `<section class="card ${classes}"><h2 class="section-title">${title}</h2>${body}</section>`;}
function chip(value){return `<span class="chip">${esc(value)}</span>`;}
function tagCat(ex){return LABELS.category[ex.category]||ex.category;}
function exIcon(ex){return ({aquecimento:'↗',forca:'◆',musculacao:'▰',mobilidade:'◌',drill:'◎',condicionamento:'◷',recuperacao:'☾'})[ex.category]||'◈';}
const SHORT_GEAR={halter:'1 peso de mão',par:'2 halteres',faixa:'elástico longo',mini:'mini band',ancora:'ancoragem própria',barra:'barra fixa',cadeira:'cadeira firme',degrau:'degrau baixo',toalha:'toalha',bancoTreino:'banco de treino',remada:'máquina de remada',polia:'polia alta',legpress:'leg press',bike:'bicicleta ergométrica'};
function shortGear(ex){const req=requiredEquipment(ex);return req.length?req.map(k=>SHORT_GEAR[k]).join(' + '):'Peso corporal'}
function equipmentSummary(profile){const list=explicitEquipment(profile);return list.length?list.map(k=>SHORT_GEAR[k]).join(' · '):'Peso corporal (sem acessório)'}
function equipmentFieldset(p){
 const selected=explicitEquipment(p),old=p.gearInventory===undefined&&p.equipment!=='corpo';
 return `<fieldset class="gear-fieldset" id="home-equipment"><legend>Meus equipamentos para treinar</legend><p class="small muted">O app só usa os itens marcados. Sem seleção, monta opções com peso corporal. Confirme o que tem e o que é seguro usar. Não calcula peso em kg nem tensão do elástico.</p>${old?'<div class="note warn">O perfil antigo agrupava equipamentos. Confirme os itens abaixo individualmente; até salvar, as novas sugestões não presumem equipamentos.</div>':''}
 ${EQUIPMENT_GROUPS.map(([title,keys],i)=>`<details class="gear-group" ${i<2||keys.some(k=>selected.includes(k))?'open':''}><summary>${esc(title)} · <span data-inventory-count>${keys.filter(k=>selected.includes(k)).length} ${keys.filter(k=>selected.includes(k)).length===1?'marcado':'marcados'}</span></summary><div class="gear-options">${keys.map(k=>`<label class="toggle-line gear-option"><input type="checkbox" name="gearInventory" value="${esc(k)}" ${selected.includes(k)?'checked':''}><span><strong>${esc(EQUIPMENT[k])}</strong>${EQUIPMENT_HINTS[k]?`<small class="muted">${esc(EQUIPMENT_HINTS[k])}</small>`:''}</span></label>`).join('')}</div></details>`).join('')}
 <p class="tiny muted">O par de halteres também permite usar apenas um deles. Elástico longo e mini band são diferentes; ancoragem é independente. Não use fixações improvisadas. Salvar o perfil atualiza as novas sugestões: sessões iniciadas e histórico permanecem.</p></fieldset>`;
}
function exRow(ex,withButton=true){const media=exMedia(ex);return `<div class="exercise"><div class="exicon">${media?(media.svg?media.svg:`<img loading="lazy" src="${media.photos[0]}" alt="" data-hide-on-error />`):exIcon(ex)}</div><div class="exbody"><h3>${esc(ex.name)}</h3><p>${esc(tagCat(ex))} · ${ex.sets} ${ex.sets===1?'série':'séries'} · ${esc(ex.dose)} · ${esc(shortGear(ex))}</p>${injBadge(ex)}<div class="row wrap">${withButton?`<button class="linklike" data-action="exercise" data-id="${ex.id}">Ver execução e cuidados →</button>`:`<span class="small muted">${esc(ex.why)}</span>`}</div></div></div>`;}
function recent(days){const now=new Date(),since=new Date(now);since.setDate(since.getDate()-(days-1));return state.history.filter(s=>s.date>=isoLocalDate(since)&&s.date<=isoLocalDate(now));}
function currentTip(){if(state.profile.readiness<=1)return 'Energia muito baixa: priorize repouso; evite treinos intensos.';if(state.profile.readiness===2)return 'Energia reduzida: mobilidade opcional e recuperação; evite treinos pesados.';return 'Treine com controle: deixe dias de recuperação entre sessões intensas.';}
function historyDetails(s){
 const list=(label,items)=>items.length?`<div class="small"><strong>${label}:</strong> ${items.map(esc).join(', ')}</div>`:'';
 const note=s.note&&s.note.length>240?`<div class="small"><strong>Nota completa:</strong> ${esc(s.note)}</div>`:'';
 const arr=v=>Array.isArray(v)?v:[];
 let body='';
 if(s.type==='bjj'){
  const coverage=s.submissionsRecorded===true?'Registro de finalizações completo':s.submissionsRecorded===false?'Registro de finalizações parcial ou não preenchido':'Cobertura de finalizações não informada (legado)';
  body=`<p class="small muted">${coverage}.${s.submissionsRecorded===true?'':' Ausência de anotação não prova ausência de finalização.'}</p>${list('Técnicas trabalhadas',arr(s.worked).map(techName))}${list('Aplicadas informadas',arr(s.given).map(techName))}${list('Sofridas informadas',arr(s.taken).map(techName))}${s.submissionsRecorded===true&&!arr(s.given).length&&!arr(s.taken).length?'<div class="small">Nenhuma finalização registrada (aplicada ou sofrida).</div>':''}${list('Dificuldades',arr(s.trouble).map(id=>Object.hasOwn(TROUBLE_SPOTS,id)?TROUBLE_SPOTS[id].label:id))}${list('Parceiros anotados',arr(s.partners).map(p=>p.name+' · '+(Object.hasOwn(BELTS,p.belt)?BELTS[p.belt].label:p.belt)+' · '+(Object.hasOwn(PARTNER_OUT,p.out)?PARTNER_OUT[p.out]:p.out)))}`;
  body+=list('Contagens informadas',[['Raspagens',s.sweeps],['Passagens',s.passes],['Quedas',s.takedowns]].filter(x=>Number.isInteger(x[1])).map(([k,v])=>k+' '+v));
 }else{
  const items=arr(s.items);
  body=items.length?`<ul class="small history-exercises">${items.map(item=>`<li><strong>${esc(exerciseName(item))}</strong> · ${Number.isInteger(item.done)?item.done:'—'}/${Number.isInteger(item.planned)?item.planned:'—'} séries${item.dose?' · dose sugerida: '+esc(item.dose):''}${item.series?.length?'<ul>'+item.series.map(r=>'<li>Série '+esc(r.n)+': '+[r.reps===undefined?'':esc(r.reps)+' reps',r.kg===undefined?'':esc(r.kg)+' kg',r.seconds===undefined?'':esc(r.seconds)+' s'].filter(Boolean).join(' · ')+'</li>').join('')+'</ul>':''}</li>`).join('')}</ul>`:'<p class="small muted">Este registro não contém detalhes das séries.</p>';
  if(Number.isInteger(s.elapsedSeconds))body+=`<div class="small">Tempo observado: ${s.elapsedSeconds} s</div>`;
 }
 return `<details class="history-detail"><summary>Detalhes registrados</summary><div class="stack">${body}${note}</div></details>`;
}
function latestHistory(limit=6,actions=false,records=state.history){return [...records].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,limit).map(s=>`<div class="history-item"><div class="history-symbol">${s.type==='bjj'?'🥋':'◆'}</div><div class="meta"><h4>${s.type==='bjj'?'Jiu-jitsu':'Preparação física'} · ${esc(s.title||'Treino')}${s.kind&&SESSION_KINDS[s.kind]?' · '+esc(SESSION_KINDS[s.kind]):''}</h4><p>${fmtDate(s.date)}${s.date>isoLocalDate()?' · Data futura (fora dos indicadores)':''} · ${Number(s.duration)||0} min ${s.type==='bjj'?`· ${knownCount(s,'rounds')?s.rounds+' rolas':'rolas não informados'}${s.given?.length||s.taken?.length?` · ✓${s.given?.length||0} ✗${s.taken?.length||0} finalizações`:''}`:''} · esforço ${Number.isInteger(s.rpe)?esc(s.rpe)+'/10':'não informado'}</p>${s.note?`<div class="small muted">${esc(s.note.slice(0,240))}</div>`:''}${actions?historyDetails(s):''}${actions?`<div class="row" style="gap:14px;margin-top:6px"><button class="linklike" data-action="editSession" data-id="${esc(s.id)}">Editar</button><button class="linklike danger-link" data-action="deleteSession" data-id="${esc(s.id)}">Apagar</button></div>`:''}</div></div>`).join('')||'<div class="empty">Nenhum treino registrado ainda.</div>';}

function publicShareCard(){return `<section class="card public-share" aria-label="Compartilhar o aplicativo"><div class="row wrap"><button class="btn secondary small-btn" data-action="sharePublicApp"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8.5 10.5 15.5 6.5m-7 7 7 4"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></svg> Compartilhar aplicativo</button><a class="btn ghost small-btn" href="./demonstracao.html">Ver exemplo fictício</a><span class="tiny muted">Compartilhar envia apenas o link público, não seus treinos.</span></div><div class="field" id="public-share-link" hidden><label for="public-share-url">Copie o link público</label><input id="public-share-url" type="url" readonly value="${PUBLIC_APP_URL}"></div></section>`;}
async function sharePublicApp(){
 if(typeof navigator.share==='function'){try{await navigator.share({title:'BJJ Evolução',url:PUBLIC_APP_URL});notify('Link entregue ao compartilhamento do aparelho.');return;}catch(e){if(e?.name==='AbortError'){notify('Compartilhamento cancelado.');return;}}}
 try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(PUBLIC_APP_URL);notify('Link público copiado.');return;}catch{}
 const box=document.getElementById('public-share-link'),input=document.getElementById('public-share-url');if(box&&input){box.hidden=false;input.focus();input.select();notify('Copie o link público selecionado.');}
}
function renderHome(){
 const week=recent(7),bjj=week.filter(s=>s.type==='bjj'),phys=week.filter(s=>s.type==='fisico');
 const pname=state.profile.name.trim().split(' ')[0]||'atleta';
 const load=weeklyLoad(state.history);
 const p=state.profile;
 return `${header('Seu espaço de evolução',`${greeting()}, <span>${esc(pname)}.</span>`,'Técnica, faixa e preparo físico do seu jiu-jitsu.')}
 <div class="grid">
  ${!state.history.length?`<div class="span-12">${section('Conheça antes de registrar',`<p class="small muted">Você pode ver um exemplo fictício de diário, plano e evolução, sem usar seus dados. Ajustar o perfil é opcional.</p><div class="row wrap" style="gap:8px"><a class="btn secondary small-btn" href="./demonstracao.html">Conhecer por exemplo →</a><button class="btn ghost small-btn" data-action="navigate" data-to="ajustes">Ajustar perfil</button></div>`)}</div>`:''}
  ${pendingCard()}<div class="span-12"><section class="card hero"><span class="badge">HOJE</span><div class="row wrap" style="margin-top:14px"><button class="btn" data-action="navigate" data-to="diario">🥋 Registrar treino de BJJ</button><button class="btn secondary" data-action="navigate" data-to="plano">${p.readiness<=2?'Sessão leve de recuperação':'Treino físico'} →</button></div><div class="field" style="margin-top:16px"><label for="readiness">Energia hoje: <strong id="readiness-text">${p.readiness}/5</strong></label><input id="readiness" type="range" min="1" max="5" step="1" value="${p.readiness}" aria-label="Energia de hoje" /></div><div class="note ${p.readiness<=2?'warn':''}" style="margin-top:10px" id="readiness-note">${currentTip()}</div></section></div>
  ${backupNote()}${injuryHome()}
  <div class="span-6">${beltCard()}</div><div class="span-6" id="home-tech-focus">${focusCard()}</div>
  <div class="span-12"><section class="card"><div class="eyebrow">Últimos 7 dias</div><div class="week-row"><div><div class="kpi">${bjj.length}</div><div class="kpi-label">Treinos de BJJ</div></div><div><div class="kpi">${phys.length}</div><div class="kpi-label">Sessões físicas</div></div><div><div class="kpi">${week.reduce((sum,s)=>sum+Number(s.duration||0),0)}</div><div class="kpi-label">Minutos</div></div></div>${load.high?`<div class="note warn" style="margin-top:12px">Carga alta: ${load.bjj} treinos de BJJ, ${load.minutes} minutos, ${load.hard} intensos anotados (de ${load.rpeKnown} aulas com esforço informado). O app sugere considerar até duas sessões físicas, sem estimar sua fadiga real. Ajuste com orientação individual.</div>`:''}${load.rpeKnown<load.bjj?'<p class="small muted">Há aulas sem intensidade informada; ausência de esforço anotado não significa carga leve.</p>':''}<div class="divider"></div>${latestHistory(3)}<button class="btn ghost small-btn" data-action="navigate" data-to="evolucao" style="margin-top:12px">Ver evolução completa →</button></section></div>
 </div><p class="small muted" style="margin-top:18px">Atenção: fadiga incomum, dor intensa, falta de ar ou tontura exigem interromper o exercício e avaliar a situação. O aplicativo não substitui avaliação profissional.</p>${publicShareCard()}`;
}

function trainingPrinciples(){
 return `<details class="card gear-principles"><summary><strong>Princípios do treino em casa</strong></summary><p>Força, controle de tronco, pegada, mobilidade e capacidade de sustentar esforços são qualidades úteis ao BJJ. A preparação física não substitui aulas técnicas nem determina o nível no tatame.</p><ul><li>Escolha material que tem e sabe usar com segurança. Peso corporal, halteres e elásticos podem desenvolver força.</li><li>Comece pelo que consegue controlar; progrida com calma, uma variável por vez. Não é necessário treinar até falhar.</li><li>Distribua o trabalho ao longo da semana, intercala recuperação e considera sua carga de tatame. O app não define peso em kg, intensidade clínica ou diagnóstico.</li><li>Se não houver equipamento de puxada, use movimentos leves de controle; eles não equivalem a uma remada com resistência. Não improvise ancoragem para compensar.</li></ul><p class="small muted">Diretrizes de adultos saudáveis; condições clínicas, retorno após lesão e necessidades pessoais devem ser orientados por profissional qualificado.</p><ul>${['acsmStudy','nhs2','bjjReview','bjjStudy','bandSafe'].map(k=>TRAINING_SOURCES[k]).map(x=>`<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.name)} ↗</a></li>`).join('')}</ul></details>`;
}
function customEligible(ex){return !!ex&&safe(ex,state.profile)&&!avoidedIds(injs()).has(ex.id)&&(state.profile.readiness>2||['aquecimento','mobilidade','recuperacao'].includes(ex.category));}
function customCard(){
 const saved=state.customRoutine,d=customDraft,blocked=saved?.rows.filter(r=>!customEligible(BY_ID[r.id]))||[];
 if(!d)return section('Meu treino personalizado',saved?`<h3>${esc(saved.title)}</h3><ol class="small">${saved.rows.map(r=>`<li>${esc(BY_ID[r.id].name)} · ${r.sets} séries</li>`).join('')}</ol>${blocked.length?'<p class="note warn">Movimentos indisponíveis no perfil ou condição atual: '+blocked.map(r=>esc(BY_ID[r.id].name)).join(', ')+'. Ajuste o treino antes de iniciar.</p>':''}<div class="row wrap"><button class="btn small-btn" data-action="startCustom" ${blocked.length?'disabled':''}>Iniciar meu treino</button><button class="btn secondary small-btn" data-action="editCustom">Editar treino</button></div>`:'<p class="small muted">Monte sua própria sequência com seleção e séries de cada exercício. A proposta não registra treino até você realizar e salvar.</p><button class="btn secondary small-btn" data-action="editCustom">Montar meu treino</button>');
 const avail=EXERCISES.filter(e=>customEligible(e)&&!d.rows.some(r=>r.id===e.id));
 return section('Editar meu treino',`<div class="field"><label for="custom-title">Nome do treino</label><input id="custom-title" maxlength="80" value="${esc(d.title)}"></div><p class="small muted">Escolha movimentos adequados, inclua aquecimento, força/controle e volta à calma conforme sua situação. Quantidades são escolhas suas, não recomendação de carga.</p><div class="custom-rows">${d.rows.map((r,i)=>`<div class="custom-row"><div><strong>${esc(BY_ID[r.id].name)}</strong>${customEligible(BY_ID[r.id])?'':'<span class="badge orange">Indisponível</span>'}</div><div class="field"><label for="custom-sets-${i}">Séries</label><select data-custom-sets="${i}" id="custom-sets-${i}">${Array.from({length:10},(_,j)=>`<option value="${j+1}" ${r.sets===j+1?'selected':''}>${j+1}</option>`).join('')}</select></div><div class="row wrap"><button type="button" class="btn ghost small-btn" data-action="customUp" data-i="${i}" aria-label="Subir ${esc(BY_ID[r.id].name)}" ${i===0?'disabled':''}>↑</button><button type="button" class="btn ghost small-btn" data-action="customDown" data-i="${i}" aria-label="Descer ${esc(BY_ID[r.id].name)}" ${i===d.rows.length-1?'disabled':''}>↓</button><button type="button" class="btn ghost small-btn" data-action="customRemove" data-i="${i}">Retirar</button></div></div>`).join('')}</div><div class="field"><label for="custom-add">Exercício disponível</label><select id="custom-add"><option value="">Escolher exercício</option>${avail.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select></div><button class="btn secondary small-btn" data-action="customAdd" ${d.rows.length>=12||!avail.length?'disabled':''}>Adicionar exercício</button><p class="tiny muted">Até 12 exercícios distintos. Sem sugestão de peso; escolha ritmo controlado e pausas.</p><div class="row wrap"><button class="btn small-btn" data-action="saveCustom">Salvar meu treino</button><button class="btn ghost small-btn" data-action="cancelCustom">Cancelar edição</button></div>`);
}
function renderPlan(){
 if(storageReadOnly)return section('Plano anterior protegido','<p>Os registros anteriores não foram carregados nesta cópia protegida. O texto original não foi alterado. Não use sugestões físicas baseadas nesta cópia; confira um arquivo válido em Ajustes.</p>');
 if(state.workout)return renderWorkout();
 const p=state.profile, plan=currentPlan(), load=weeklyLoad(state.history);
 const dayCards=plan.days.map((d,i)=>`<div class="session-card"><div class="row between" style="align-items:flex-start"><div class="row"><div class="session-count">${String.fromCharCode(65+i)}</div><div><h3>${esc(d.title)}</h3><p class="small muted" style="margin:3px 0">${esc(d.subtitle)}</p></div></div><span class="badge ${plan.recovery?'orange':'gray'}">${d.items.length} exercícios</span></div><div class="divider"></div>${d.items.map((ex,j)=>exRow(ex)+(!plan.recovery&&swapOptions(p,ex.id,d.items.map(e=>e.id),injs()).length?`<button class="linklike gear-swap" data-action="planSwap" data-day="${i}" data-slot="${j}" aria-label="Trocar variação de ${esc(ex.name)}">Trocar variação ↔</button>`:'')).join('')}<button class="btn" ${d.items.length?'':'disabled'} data-action="startWorkout" data-index="${i}">${plan.recovery?'Registrar sessão leve':'Iniciar sessão'} →</button></div>`).join('');
 return `${header('Planejamento','Seu <span>plano de treino.</span>','Seus horários, o treino por tempo e as sessões sugeridas para o seu perfil.')}<div id="plan-card">${scheduleCard()}</div><div style="height:15px"></div>${quickCard()}<div style="height:15px"></div>${customCard()}<div style="height:15px"></div>${trainingPrinciples()}<div style="height:15px"></div>
 <div class="grid"><div class="span-4"><section class="card"><div class="eyebrow">Configuração</div><h2 class="card-title" style="margin-top:10px">${esc(LABELS.style[p.style])}</h2><p class="small muted">${esc(LABELS.goal[p.goal])} · ${esc(LABELS.level[p.level])}</p><div class="divider"></div><div class="stack small"><div class="stack small"><span class="muted">Equipamentos confirmados</span><strong class="gear-summary">${esc(equipmentSummary(p))}</strong><p class="tiny muted">Trocas são sugestões nesta aba; não registram atividade nem alteram seu histórico.</p>${p.gearInventory===undefined&&p.equipment!=='corpo'?'<p class="tiny muted">Confirme individualmente os materiais do perfil anterior para incluí-los no plano.</p>':''}</div><div class="row between"><span class="muted">Sessões sugeridas</span><strong>${plan.days.length}${plan.recovery?' leve':''}</strong></div><div class="row between"><span class="muted">Energia informada</span><strong>${p.readiness}/5</strong></div></div><div class="divider"></div><button class="btn secondary" data-action="navigate" data-to="ajustes">Editar perfil e equipamentos</button></section><div class="note ${plan.recovery?'warn':''}" style="margin-top:14px">${esc(plan.why)} ${p.caution?'Ativada a preferência de cautela para lombar/quadril.':''}</div></div>
 <div class="span-8">${load.high?`<div class="note warn">Carga de BJJ registrada como elevada pelos critérios simples do app (${load.bjj} aulas, ${load.minutes} min, ${load.hard} intensas anotadas em 7 dias, ${load.rpeKnown}/${load.bjj} aulas com esforço informado). A indicação foi reduzida para até 2 sessões, sem substituir orientação individual.</div>`:``}${load.rpeKnown<load.bjj?'<p class="small muted">A intensidade de algumas aulas não foi informada. Não presuma carga leve nem recuperação apenas por ausência de dados.</p>':''}${dayCards}</div></div><p class="small muted">Sugestão geral: organize as sessões físicas em dias que permitam recuperação do jiu-jitsu. Os exercícios são exemplos educativos, não prescrição individual.</p>`;
}
function activeWorkoutDay(){
 const w=state.workout;if(!w)return null;
 if(w.day&&Array.isArray(w.day.ids)){const items=w.day.ids.filter(id=>Object.hasOwn(BY_ID,id)).map((id,i)=>w.day.sets?{...BY_ID[id],sets:w.day.sets[i]}:BY_ID[id]);return items.length?{title:w.day.title,items}:null;}
 return legacyWorkoutPlan(state.profile).days[w.index]||null;
}
// Cronômetro automático de séries: configurações e progresso vivem apenas na página.
const intervalDefaults=mode=>({work:'30',custom:'30',rest:'30',sets:mode==='physical'?'plan':'3',target:'all'});
let intervalConfig={physical:intervalDefaults('physical'),free:intervalDefaults('free')};
let physicalIntervals=null,freeIntervals=null,intervalBaseline=null,intervalApplied=false;
// Rascunho de conclusão persiste somente na sessão em andamento, nunca no histórico automático.
let finishDraft=emptyFinish(),seriesDraft={};
function intervalOf(mode){return mode==='physical'?physicalIntervals:freeIntervals;}
function putInterval(mode,t){if(mode==='physical')physicalIntervals=t;else freeIntervals=t;}
const activeInterval=t=>!!t&&['running','paused'].includes(t.status);
const physicalAutoActive=()=>activeInterval(physicalIntervals);
function physicalIntervalCandidates(config){
 const w=state.workout,day=activeWorkoutDay(),candidates=[],blocked=[];if(!w||!day)return {candidates,blocked};
 day.items.forEach((ex,i)=>{
  const remaining=Math.max(0,ex.sets-(Number(w.completed?.[i])||0)),limit=config.sets==='plan'?remaining:Math.min(remaining,Number(config.sets));
  if(!(limit>0))return;
  const injury=injuryFor(ex.id,injs());
  const reason=!equipmentCompatible(ex,state.profile)?'equipamento não confirmado':injury?.level==='evitar'?'região com lesão ativa':state.profile.caution&&!safe(ex,{...state.profile,level:'avancado'})?'cautela ativada no perfil':state.profile.readiness<=2&&!['aquecimento','mobilidade','recuperacao'].includes(ex.category)?'energia reduzida indicada no perfil':w.day?.sets&&!safe(ex,state.profile)?'nível informado mudou':'';
  if(reason)blocked.push({name:ex.name,reason});else candidates.push({id:String(i),name:ex.name,sets:limit});
 });
 return {candidates,blocked};
}
function currentIntervalPlan(config,candidates=physicalIntervalCandidates(config).candidates){
 return candidates.filter(x=>!config.target||config.target==='all'||config.target==='ex:'+x.id);
}
function captureFinishDraft(el){
 const key={'work-duration':'duration','work-rpe':'rpe','work-notes':'note'}[el?.id];if(!key||!state.workout)return false;
 ensureWorkoutRuntime();const value=String(el.value??'').slice(0,key==='note'?1000:20);if(finishDraft[key]!==value){finishDraft[key]=value;if(key==='duration')el.dataset.userEdited='true';save();}return true;
}
function effortOptions(value){return '<option value="" '+(value===''||value===undefined?'selected':'')+'>Não informado</option>'+Array.from({length:10},(_,i)=>'<option value="'+(i+1)+'" '+(Number(value)===i+1?'selected':'')+'>'+(i+1)+'/10'+(i===0?' · muito leve':i===4?' · moderado':i===7?' · muito difícil':i===9?' · máximo':'')+'</option>').join('');}
function intervalCard(mode){return sharedIntervalCard(mode,intervalConfig[mode],intervalOf(mode));}
function updateIntervalConfig(el){
 if(!['interval-work','interval-custom','interval-rest','interval-sets','interval-target'].includes(el.id))return false;
 const mode=document.getElementById('interval-card')?.dataset.intervalMode;if(!mode||activeInterval(intervalOf(mode)))return true;
 const key=el.id==='interval-work'?'work':el.id==='interval-custom'?'custom':el.id==='interval-rest'?'rest':el.id==='interval-target'?'target':'sets';
 intervalConfig[mode][key]=String(el.value).slice(0,20);if(mode==='physical')save();syncIntervalUI(mode);return true;
}
function intervalWarning(mode,t){
 if(mode==='physical'&&ensureWorkoutRuntime()?.pending)return 'Confira o intervalo da sessão física antes de iniciar ou retomar.';
 if(t?.reason==='recuperado')return 'Cronômetro recuperado pausado. Retome quando estiver pronto; o tempo fora do app não foi contado.';
 if(t?.reason==='oculto')return 'Pausado quando a página ficou oculta. Retome quando estiver pronto.';
 if(t?.reason==='modo')return 'Pausado ao sair do timer. Retome quando estiver pronto.';
 if(t?.reason)return 'Intervalo ou relógio não acompanhado. A fase seguinte não foi pulada. Retome quando estiver pronto.';
 if(mode==='physical'&&intervalApplied)return 'Séries confirmadas no checklist. Confira os dados e salve a sessão quando estiver pronto.';
 return '';
}
function syncIntervalUI(mode){
 const t=intervalOf(mode),cfg=intervalConfig[mode],physical=mode==='physical';
 if(document.getElementById('interval-card')?.dataset.intervalMode!==mode)return;
 const available=physical?physicalIntervalCandidates(cfg):{candidates:[],blocked:[]};
 syncIntervalCard(mode,cfg,t,{plan:physical?currentIntervalPlan(cfg,available.candidates):[{sets:timerInputs(cfg).sets}],candidates:available.candidates,blocked:available.blocked,pending:physical&&!!ensureWorkoutRuntime()?.pending,applied:intervalApplied,warning:intervalWarning(mode,t)});
}
const {intervalSound,cancelIntervalAudio}=createIntervalCue(()=>audioCtx);
function placeIntervalCard(){const el=document.getElementById('interval-card');if(el){el.scrollIntoView({behavior:'instant',block:'start'});}}
function pausePhysicalInterval(reason=null,uncertain=false){
 if(physicalIntervals?.status!=='running')return false;
 cancelIntervalAudio();const now=observedClock();physicalIntervals=uncertain?interruptIntervals(physicalIntervals,reason):pauseIntervals(physicalIntervals,now,reason);
 if(workoutClock?.running)workoutClock=pauseWorkoutClock(workoutClock,now);
 keepAwake(false);save();return true;
}
function pauseFreeInterval(reason=null,uncertain=false){
 if(freeIntervals?.status!=='running')return;
 cancelIntervalAudio();freeIntervals=uncertain?interruptIntervals(freeIntervals,reason):pauseIntervals(freeIntervals,observedClock(),reason);keepAwake(false);syncIntervalUI('free');
}
function pauseIntervalsForNavigation(next){
 if(next!==tab)cancelIntervalAudio();
 if(next!=='plano')pausePhysicalInterval('modo');
 if(next!=='diario')pauseFreeInterval('modo');
}
function physicalIntervalTick(s,now){
 if(physicalIntervals?.status!=='running')return;
 if(s.pending||!s.running){cancelIntervalAudio();physicalIntervals=interruptIntervals(physicalIntervals,'intervalo');keepAwake(false);return;}
 if(document.hidden){cancelIntervalAudio();physicalIntervals=interruptIntervals(physicalIntervals,'oculto');keepAwake(false);return;}
 if(tab!=='plano'){pausePhysicalInterval('modo');return;}
 const out=observeIntervals(physicalIntervals,now);physicalIntervals=out.timer;
 if(out.signal){intervalSound(out.signal);if(physicalIntervals.status==='running')save();}
 if(physicalIntervals.status!=='running'){
  workoutClock=pauseWorkoutClock(workoutClock,now);keepAwake(false);save();
 }
}
function freeIntervalTick(){
 if(freeIntervals?.status!=='running')return;
 if(document.hidden||tab!=='diario'||timerMode!=='interval'){pauseFreeInterval(document.hidden?'oculto':'modo',document.hidden);return;}
 const out=observeIntervals(freeIntervals,observedClock());freeIntervals=out.timer;if(out.signal)intervalSound(out.signal);
 if(freeIntervals.status!=='running')keepAwake(false);syncIntervalUI('free');
}
function startAutomaticInterval(mode,resume=false){
 const physical=mode==='physical',s=physical?ensureWorkoutRuntime():null,old=intervalOf(mode),cfg=intervalConfig[mode];
 if(physical&&(!s||s.pending)){notify('Confira o intervalo da sessão física antes de retomar.');return;}
 if(resume){if(old?.status!=='paused')return;
  if(physical){const allowed=new Set(physicalIntervalCandidates(cfg).candidates.map(x=>x.id));if(old.slots.slice(old.cursor).some(x=>!allowed.has(x.id))){notify('O perfil, equipamento ou lesão mudou. Encerre o timer e monte uma nova sequência segura.');return;}}
 }
 else if(activeInterval(old))return;
 else{
  if(physical&&old&&intervalCount(old)>0&&!intervalApplied&&!confirm('Iniciar nova sequência sem confirmar os intervalos anteriores? Os registros manuais ficam preservados.'))return;
  const input=timerInputs(cfg),plan=physical?currentIntervalPlan(cfg):[{id:'free',name:'Exercício livre',sets:input.sets}];
  if(!plan.length){notify('Não há séries restantes no plano. Confira o checklist manual.');return;}
  let fresh;try{if(cfg.work==='custom'&&!String(cfg.custom).trim()||!String(cfg.rest).trim())throw Error('Informe os tempos.');fresh=makeIntervals(plan,input.work,input.rest);}catch(e){notify(e.message);return;}
  if(physical&&(physicalRest?.remainingMs>0||restInterrupted)&&!confirm('Encerrar o descanso manual e iniciar o timer automático?'))return;
  if(physical){stopPhysicalRest();intervalBaseline={...state.workout.completed};intervalApplied=false;}
  putInterval(mode,fresh);
 }
 const now=observedClock();
 if(physical){if(!workoutClock.running)workoutClock=resumeWorkoutClock(workoutClock,now);save();}
 putInterval(mode,startIntervals(intervalOf(mode),now));if(physical)save();unlockTimerAudio();keepAwake(true);syncIntervalUI(mode);
 if(physical)sessionTick();placeIntervalCard();
}
function configureNewInterval(mode){
 const t=intervalOf(mode);if(!t||activeInterval(t))return;
 if(mode==='physical'&&intervalCount(t)>0&&!intervalApplied&&!confirm('Configurar nova sequência sem confirmar os intervalos anteriores? Os registros manuais ficam preservados.'))return;
 cancelIntervalAudio();putInterval(mode,null);if(mode==='physical'){intervalApplied=false;intervalBaseline=null;save();}syncIntervalUI(mode);placeIntervalCard();
}
function stopAutomaticInterval(mode){
 const t=intervalOf(mode);if(!activeInterval(t))return;cancelIntervalAudio();putInterval(mode,stopIntervals(t,observedClock()));keepAwake(false);
 if(mode==='physical'){if(workoutClock?.running)workoutClock=pauseWorkoutClock(workoutClock,observedClock());save();}
 if(mode==='physical')sessionTick();else syncIntervalUI(mode);
}
function updateWorkoutChecklist(){
 const day=activeWorkoutDay(),w=state.workout;if(!day||!w)return;let done=0,total=0;
 day.items.forEach((ex,i)=>{const n=Number(w.completed[i]||0);done+=n;total+=ex.sets;const out=document.getElementById('sets-'+i);if(out)out.textContent=String(n);});
 refreshSeriesEditor();
 const progress=document.querySelector('.progress-fill');if(progress)progress.style.width=Math.min(100,done/Math.max(1,total)*100)+'%';
 const badge=document.getElementById('work-series-count');if(badge)badge.textContent=done+'/'+total+' séries';
}
function confirmIntervalWork(partial=false){
 const t=physicalIntervals,w=state.workout,day=activeWorkoutDay();if(!w||!day||!t||activeInterval(t)||intervalApplied||!intervalCount(t))return;
 const counts=reviewedIntervals(t,partial?intervalReviewSelection():Object.fromEntries(intervalReviewRows(t).map(x=>[x.id,x.count])));
 if(!counts){notify('Escolha pelo menos uma série que realizou.');return;}
 for(const {id:i} of intervalReviewRows(t))if(Number(w.completed[i]||0)!==Number(intervalBaseline?.[i]||0)){notify('O checklist mudou depois de iniciar o timer. Confira as séries manualmente para não contar duas vezes.');return;}
 const n=Object.values(counts).reduce((a,b)=>a+b,0);
 if(!confirm('Confirma que realizou fisicamente os '+n+' intervalos de trabalho cronometrados? '+(partial?'Só o que marcou será adicionado; as demais séries continuam não confirmadas.':'Se não realizou todos, cancele e use a revisão parcial ou checklist.')+' Nenhuma repetição será inventada.'))return;
 const previous={...w.completed};
 for(const [i,n] of Object.entries(counts))w.completed[i]=Math.min(day.items[Number(i)].sets,Number(w.completed[i]||0)+n);
 intervalApplied=true;if(!save()){w.completed=previous;intervalApplied=false;notify('Não foi possível gravar as séries. A revisão continua disponível nesta aba.');return;}updateWorkoutChecklist();syncIntervalUI('physical');notifySaved('Séries confirmadas. Revise e salve a sessão.');document.getElementById('work-finish')?.scrollIntoView({behavior:'instant',block:'center'});
}

function seriesEditorRows(day,w){
 return day.items.map((ex,i)=>{const done=Math.min(100,ex.sets,Number(w.completed[i]||0));if(!done)return '';return `<section class="series-exercise"><h3>${esc(ex.name)}</h3>${Array.from({length:done},(_,j)=>{const n=j+1,row=seriesDraft[i]?.find(x=>x.n===n)||{};return `<div class="series-entry"><strong>Série ${n}</strong><div class="series-fields">${[['reps','Reps',1,1000,'1'],['kg','kg (carga)',0,1000,'any'],['seconds','Tempo (s)',1,3600,'1']].map(([k,label,min,max,step])=>`<div class="field"><label for="sr-${i}-${n}-${k}">${label}</label><input type="number" inputmode="${k==='kg'?'decimal':'numeric'}" min="${min}" max="${max}" step="${step}" data-series-index="${i}" data-series-n="${n}" data-series-field="${k}" id="sr-${i}-${n}-${k}" value="${esc(row[k]??'')}"></div>`).join('')}</div></div>`;}).join('')}</section>`;}).join('')||'<p class="small muted">Confirme uma série realizada para incluir dados opcionais.</p>';
}
function refreshSeriesEditor(){const node=document.getElementById('series-rows'),w=state.workout,day=activeWorkoutDay();if(node&&w&&day)node.innerHTML=seriesEditorRows(day,w);}
function captureSeries(el){if(!el.dataset?.seriesField||!state.workout)return false;const i=Number(el.dataset.seriesIndex),n=Number(el.dataset.seriesN),w=state.workout;if(!Number.isInteger(i)||!Number.isInteger(n)||n<1||n>Number(w.completed[i]||0))return true;if(el.validity.badInput){el.setCustomValidity('Informe valor válido ou deixe em branco.');return true;}const next=setSeriesField(seriesDraft[i]||[],n,el.dataset.seriesField,el.value);if(!next){el.setCustomValidity('Informe valor válido ou deixe em branco.');return true;}el.setCustomValidity('');if(next.length)seriesDraft[i]=next;else delete seriesDraft[i];save();return true;}
function renderWorkout(){
 const work=state.workout,day=activeWorkoutDay();
 if (!day) {state.workout=null;save();return renderPlan();}
 const done=Object.values(work.completed||{}).reduce((a,b)=>a+Number(b||0),0),total=day.items.reduce((a,e)=>a+e.sets,0),beforeMs=activeMs();
 keepAwake(!!ensureWorkoutRuntime()?.running);
 return `${header('Sessão em andamento','Treino <span>em execução.</span>',esc(day.title))}
 <div id="rest-panel" class="rest-panel" hidden><div class="eyebrow">Descanso</div><div class="rest-big" id="rest-big">01:00</div><div class="row" style="gap:8px;justify-content:center"><button class="btn secondary small-btn" data-action="restResume" id="work-rest-resume" hidden>Retomar descanso</button><button class="btn secondary small-btn" data-action="restAdd" id="work-rest-add">+15 s</button><button class="btn small-btn" data-action="restStop">Pular descanso</button></div></div>
 <button class="back" data-action="leaveWorkout">← Voltar ao início (mantém sessão)</button>
 ${day.items.some(ex=>!equipmentCompatible(ex,state.profile))?'<div class="note warn" role="status">Esta sessão começou com uma lista anterior. Há equipamentos que não estão confirmados no perfil atual. Não execute esses movimentos se não tiver material adequado; registre apenas as séries que realizou. A lista da sessão não foi alterada.</div>':''}
 ${intervalCard('physical')}
 <div class="grid"><div class="span-8"><section class="card"><div class="row between"><h2 class="section-title">Cronômetro da sessão</h2><span class="badge">TEMPO REAL</span></div>
 <div class="timer-face" id="work-clock">00:00</div><p class="timer-caption" id="work-clock-label">Tempo observado</p><div class="note warn" id="work-clock-review" hidden><h3>Conferir tempo antes de continuar</h3><p id="work-clock-estimate" class="small" aria-live="polite"></p><label for="work-gap-seconds" id="work-gap-label">Segundos que devem contar</label><input id="work-gap-seconds" type="number" min="0" max="18000" step="1" inputmode="numeric" value=""><button class="btn secondary small-btn" data-action="resolveWorkClock">Confirmar tempo informado</button><p class="tiny muted">Não chute o intervalo: zero é válido. Confira a duração total antes de salvar.</p></div>
 <div class="timer-controls"><button class="btn secondary small-btn" data-action="workPause" id="work-pause">Pausar</button><button class="btn ghost small-btn" data-action="workResume" id="work-resume">Retomar</button><button class="btn secondary small-btn" data-action="restStart" id="work-rest-start">Descansar ${Number(work.rest)||60} s</button></div>
 <div class="rest-pick"><span class="small muted">Descanso automático:</span>${REST_OPTIONS.map(r=>`<button class="chip ${r===(work.rest||60)?'on':''}" data-action="restSet" data-sec="${r}">${r} s</button>`).join('')}</div>
 <p id="rest-countdown" class="small muted" style="margin-top:11px;text-align:center">Marque a série feita: o descanso começa sozinho.</p>
 <div class="divider"></div><div class="row between"><h2 class="section-title">Checklist de séries</h2><span class="badge" id="work-series-count">${done}/${total} séries</span></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100,done/Math.max(1,total)*100)}%"></div></div><p class="small muted">Marque as séries concluídas. A qualidade do movimento vale mais que o número de repetições.</p>
 ${day.items.map((ex,i)=>`<div class="session-step">${exMedia(ex)?animatedPhoto(exMedia(ex),'step'):`<div class="exicon">${exIcon(ex)}</div>`}<div class="exbody"><h3>${esc(ex.name)}</h3><p>${ex.sets} ${ex.sets===1?'série':'séries'} de ${esc(ex.dose)} · ${esc(shortGear(ex))}</p>${!equipmentCompatible(ex,state.profile)?'<span class="badge orange">Equipamento não confirmado</span>':''}${injBadge(ex)}<div class="count-pill"><button aria-label="Retirar série de ${esc(ex.name)}" data-action="setMinus" data-index="${i}">−</button><output id="sets-${i}">${Number(work.completed?.[i])||0}</output><button aria-label="Adicionar série de ${esc(ex.name)}" data-action="setPlus" data-index="${i}">+</button><span class="small muted">de ${ex.sets} séries</span><button class="linklike" data-action="exercise" data-id="${ex.id}">Ver técnica</button></div></div></div>`).join('')}
 <details class="more series-editor"><summary>Repetições, carga e tempo realizados (opcional)</summary><p class="small muted">Apenas séries confirmadas. Informe o que realmente realizou; peso em kg é carga externa total usada, não estime resistência de elástico ou peso corporal. Deixe em branco o que não mediu.</p><div id="series-rows">${seriesEditorRows(day,work)}</div></details>
 <div class="form-grid" style="margin-top:18px"><div class="field"><label for="work-duration">Tempo total (minutos)</label><input type="number" id="work-duration" min="1" max="300" step="1" inputmode="numeric" value="${esc(finishDraft.duration??Math.max(1,Math.min(300,Math.ceil(beforeMs/60000))))}" ${finishDraft.duration!==null?'data-user-edited="true"':''} required></div><div class="field"><label for="work-rpe">Esforço da sessão (opcional)</label><select id="work-rpe">${effortOptions(finishDraft.rpe)}</select></div></div><div class="field" style="margin-top:12px"><label for="work-notes">Observações do treino</label><textarea id="work-notes" maxlength="1000" placeholder="Como foi? Algum desconforto ou dificuldade?">${esc(finishDraft.note)}</textarea></div><p class="tiny muted">Duração sugerida pelo relógio (arredondada para cima em minutos, inclui pausas cronometradas), editável. Registre o esforço global que sentiu; deixe em branco se não souber. Estes campos ficam no rascunho local até salvar. Fechar ou recarregar não cria histórico; confira o rascunho antes de retomar.</p><div class="session-actions"><button class="btn" data-action="finishWorkout" id="work-finish">Salvar sessão</button><button class="btn ghost" data-action="cancelWorkout">Cancelar sessão</button></div></section></div><div class="span-4">${section('Orientações',`<p class="small muted">Realize movimentos de forma controlada. Utilize pausas conforme necessidade e evite falhar deliberadamente em todas as séries.</p><div class="note warn">Se sentir dor significativa, tontura, falta de ar incomum ou mal-estar, interrompa. Dor no peito, falta de ar intensa ou desmaio: socorro imediato (Brasil: SAMU 192). Registre apenas o que realizou.</div>`)}</div></div>`;
}
function exerciseContext(ex){
 const info=exerciseInfo(ex),missing=missingEquipment(ex,state.profile),req=requiredEquipment(ex),alternatives=swapOptions(state.profile,ex.id,[ex.id],injs()).slice(0,4);
 if(!info)return '';
 return `<div class="exercise-context"><h3>O que trabalha</h3><p><strong>Principais:</strong> ${esc(info.primary.join(' · '))}</p>${info.secondary.length?`<p class="small muted"><strong>Também envolvidos:</strong> ${esc(info.secondary.join(' · '))}</p>`:''}<p class="small muted">Em mobilidade, aquecimento ou recuperação, são regiões movimentadas; não significa ganho de força.</p>
 <h3>Por que no preparo do BJJ?</h3><p>${esc(info.bjj)}</p><p class="tiny muted">Contribuição possível ao preparo físico, não garantia de desempenho, técnica de luta nem tratamento.</p>
 <h3>Equipamento necessário</h3><p>${esc(requirementText(ex))}</p>${missing.length?`<div class="note warn">Não confirmado no perfil: ${esc(missing.map(k=>EQUIPMENT[k]).join(' + '))}. Escolha uma alternativa ou ajuste seu cadastro se realmente tiver o material. <button class="linklike" data-action="navigate" data-to="ajustes">Meus equipamentos →</button></div>`:'<p class="tiny muted">Requisitos de material correspondem à sua seleção; ainda é preciso conferir o estado do material, a técnica e a segurança.</p>'}
 ${req.filter(k=>EQUIPMENT_HINTS[k]).map(k=>`<p class="small muted">${esc(EQUIPMENT_HINTS[k])}</p>`).join('')}
 <h3>Variações e progressão</h3><div class="note"><strong>Mais simples</strong><p>${esc(info.easier)}</p><strong>Quando dominar</strong><p>${esc(info.harder)}</p><p class="tiny muted">Opções educativas, não etapas automáticas de carga. Mude uma variável por vez, sem buscar falha ou dor. Respeite o equipamento de cada variação.</p></div>
 ${alternatives.length?`<h3>Exercícios semelhantes com seu perfil</h3><div class="stack">${alternatives.map(x=>`<button class="btn secondary small-btn gear-alt" data-action="exercise" data-id="${esc(x.id)}">${esc(x.name)} · ${esc(shortGear(x))} →</button>`).join('')}</div>`:''}
 <details class="more gear-references"><summary>Fontes para estudo</summary><p class="tiny muted">Síntese própria. Não copiamos vídeos, fotos ou instruções; as fontes dão contexto geral de treinamento e podem não demonstrar esta variação exata.</p><ul>${[...new Set([...info.sourceKeys,'bjjReview'])].map(k=>TRAINING_SOURCES[k]).filter(Boolean).map(src=>`<li><a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.name)} ↗</a></li>`).join('')}</ul></details></div>`;
}
function renderExerciseDetail(ex){return `<button class="back" data-action="backExercise">← Voltar</button>${header('Biblioteca de movimentos',`${esc(ex.name)}`,'Descrição educativa de execução e atenção à técnica.')}
 <div class="grid"><div class="span-7">${section('Como executar',`${userMedia['ex:'+ex.id]?`<div class="real-demo"><div class="eyebrow">Sua foto</div>${animatedPhoto(userRef('ex:'+ex.id,'Sua foto'),'big')}</div>`:''}${userMedia['ex:'+ex.id]&&remoteImages(ex)?.drawn?'':imagesHtml(ex)}${userMedia['ex:'+ex.id]?'':bjjDiagram(ex)}${visualGuide(ex)}${exVideoCard(ex)}${remoteImages(ex)?.neutral&&!userMedia['ex:'+ex.id]||!remoteImages(ex)&&!bjjDiagram(ex)&&!visualGuide(ex)?`<div class="note warn" style="margin-bottom:13px">Este cartão não é uma demonstração do movimento. Confira com o professor ou treinador; não execute apenas pela descrição escrita.</div>`:""}<div class="pill-row">${chip(tagCat(ex))}${chip(shortGear(ex))}${chip('Nível '+(ex.level===1?'básico':ex.level===2?'intermediário':'avançado'))}</div><p class="lead">${esc(ex.why)}</p><ol style="padding-left:22px">${ex.steps.map(s=>`<li style="margin:10px 0">${esc(s)}</li>`).join('')}</ol><div class="note warn"><strong>Atenção:</strong> ${esc(ex.caution)}</div>${exerciseContext(ex)}`)}</div><div class="span-5">${section('Dose inicial sugerida',`<div class="kpi">${ex.sets} <span style="font-size:15px;font-weight:650">séries</span></div><p>${esc(ex.dose)}</p><p class="small muted">Ajuste conforme a técnica, esforço e recuperação. Essa dose não é individualizada.</p>`)}<div style="margin-top:15px">${section('Sua prática registrada',`<strong class="kpi">${recordedSets(recent(30),ex.id)}</strong><p class="small muted">Séries anotadas nos últimos 30 dias para este exercício. Não mede repetições, carga, técnica ou capacidade física. Só conta os registros do diário.</p>`)}</div><div style="margin-top:15px">${exPhotoCard(ex)}</div></div></div>`;}
function renderCatalogList(){
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
 const q=norm(search.trim()),found=EXERCISES.filter(e=>{
  const eq=requiredEquipment(e),info=exerciseInfo(e);
  return (filter==='todos'||e.category===filter)&&(gearFilter==='todos'||(gearFilter==='meus'?equipmentCompatible(e,state.profile):gearFilter==='corpo'?eq.length===0:eq.includes(gearFilter)))&&norm([e.name,e.why,...e.focus,...(info?.primary||[]),...(info?.secondary||[]),shortGear(e)].join(' ')).includes(q);
 });
 return `<div class="row between"><span class="small muted">${found.length} exercícios encontrados</span><span class="badge gray">Catálogo próprio</span></div>${found.map(e=>exRow(e)).join('')||'<div class="empty">Nenhum exercício corresponde à pesquisa.</div>'}`;
}
function renderExercises(){if(selectedTech&&TECH_BY_ID[selectedTech])return renderTechDetail(TECH_BY_ID[selectedTech]);if(selectedExercise)return renderExerciseDetail(BY_ID[selectedExercise]);if(libMode==='mapa')return renderMap();if(libMode==='tecnicas')return renderTechniques();return `${header('Biblioteca de movimentos','Cada exercício tem <span>um propósito.</span>','Fotos de referência quando disponíveis, instruções e cuidados. Drills sem imagem verificada são identificados.')}${libToggle()}
 <section class="card"><div class="form-grid"><div class="field"><label for="search-ex">Buscar exercício</label><input id="search-ex" type="search" placeholder="Ex.: bíceps, glúteo, elástico..." value="${esc(search)}" autocomplete="off"></div><div class="field"><label for="filter-ex">Tipo de exercício</label><select id="filter-ex"><option value="todos">Todas as categorias</option>${options(LABELS.category,filter)}</select></div><div class="field"><label for="gear-filter">Equipamentos</label><select id="gear-filter">${options({todos:"Todos os equipamentos",meus:"Somente meus equipamentos",corpo:"Só peso corporal, sem acessórios",...EQUIPMENT},gearFilter)}</select></div></div><p class="tiny muted">O filtro de equipamento indica material, não liberação física. Na preparação, as sugestões também respeitam nível e cautela informados.</p><div class="divider"></div><div id="catalog-list">${renderCatalogList()}</div></section>`;}

function timerHtml(){return `<section class="card" id="timer-card"><div class="row between"><div><div class="eyebrow">Timer BJJ</div><h2 class="card-title" style="margin-top:7px">Rounds e descanso</h2></div><span class="badge gray" id="timer-stage">PRONTO</span></div><div class="form-grid" style="margin:12px 0"><div class="field"><label for="round-min">Duração de cada round</label><select id="round-min">${[2,3,4,5,6,8,10].map(v=>`<option value="${v}" ${v===timer.roundMs/60000?'selected':''}>${v} min</option>`).join('')}</select></div><div class="field"><label for="rest-sec">Descanso entre rounds</label><select id="rest-sec">${[15,30,45,60,90,120].map(v=>`<option value="${v}" ${v===timer.restMs/1000?'selected':''}>${v} s</option>`).join('')}</select></div><div class="field"><label for="round-count">Quantidade de rounds</label><select id="round-count">${[1,2,3,4,5,6,8,10].map(v=>`<option value="${v}" ${v===timer.total?'selected':''}>${v}</option>`).join('')}</select></div><div class="field"><label>Áudio</label><div class="field-output small">Aviso sonoro quando permitido</div></div></div><div class="timer-face" id="timer-face">05:00</div><div class="timer-caption" id="timer-caption">Round 1 de 5</div><div class="timer-controls" style="margin-top:20px"><button class="btn" data-action="timerStart" id="timer-start">Iniciar</button><button class="btn secondary" data-action="timerPause" id="timer-pause">Pausar</button><button class="btn ghost" data-action="timerReset">Reiniciar</button></div><p id="timer-warning" class="small muted" role="status" hidden></p><p class="tiny muted" style="margin-top:17px">Contagem por tempo observado, sem registrar treino automaticamente. Ao ocultar a página, trocar de modo ou detectar intervalo incerto, o cronômetro pausa. Fechar/recarregar reinicia; som e vibração dependem do navegador.</p></section>`;}

function draftPanelHtml(){const current=readDiaryDraft();
 if(current.status==='unavailable')return '<p class="tiny muted">Armazenamento de rascunho indisponível; não há cópia confirmada.</p>';
 if(current.status==='none')return '<p class="small muted">Rascunho opcional: use “Guardar rascunho” ao final. Não registra treino, XP nem entra no backup.</p>';
 if(current.status==='invalid')return '<div class="note warn">Rascunho local não pôde ser validado. Ele não foi apagado. <button type="button" class="btn ghost small-btn" data-action="discardLocalDraft">Descartar cópia inválida</button></div>';
 const d=current.draft;return `<div class="note"><strong>Rascunho guardado · ${d.editingId?'edição':'novo treino'}</strong><p class="small muted" style="margin:4px 0 9px">${esc(new Date(d.savedAt).toLocaleString('pt-BR'))} · Não registrado. Só fica neste navegador, fora do backup e do histórico.</p><div class="row wrap"><button class="btn secondary small-btn" type="button" data-action="resumeLocalDraft" data-draft-id="${esc(d.id)}">Retomar</button><button class="btn ghost small-btn" type="button" data-action="discardLocalDraft" data-draft-id="${esc(d.id)}">Descartar rascunho</button></div></div>`;
}
function refreshDraftPanel(){const el=document.getElementById('local-draft-panel');if(el)el.innerHTML=draftPanelHtml();}
function captureDiaryDraft(form){
 const f=new FormData(form),fields=Object.fromEntries(Object.keys(DRAFT_FIELDS).map(k=>[k,String(f.get(k)??'')]));
 const pending=Object.fromEntries(Object.keys(DRAFT_PENDING).map(k=>[k,String(document.getElementById(k)?.value??'')]));
 return {fields,pending,chips:JSON.parse(JSON.stringify(diaryDraft)),trouble:f.getAll('trouble').map(String)};
}
function restoreDiaryDraftFields(data){
 const form=document.getElementById('bjj-form');if(!form)return;
 for(const [k,v] of Object.entries(data.fields)){const el=form.elements.namedItem(k);if(el&&('value' in el))el.value=v;}
 // Rascunho anterior à cobertura explícita nunca confirma zero nem parcial por inferência.
 if(!Object.hasOwn(data.fields,'submissionsRecorded'))form.elements.namedItem('submissionsRecorded').value='';
 for(const el of form.querySelectorAll('input[name="trouble"]'))el.checked=data.trouble.includes(el.value);
 for(const [k,v] of Object.entries(data.pending)){const el=document.getElementById(k);if(el&&('value' in el))el.value=v;}
}
async function saveLocalDiaryDraft(){
 const form=document.getElementById('bjj-form');if(!form)return;const sourceId=editingId,content=captureDiaryDraft(form),prior=readDiaryDraft();
 if(prior.status==='unavailable'){notify('Não foi possível acessar o rascunho local. Nenhum treino foi registrado.');return;}
 if(prior.status==='invalid'||(prior.status==='valid'&&prior.draft.id!==activeDraftId)){if(!confirm('Já existe uma cópia de rascunho. Trocar apenas essa cópia pelo formulário atual? Nenhum treino será registrado.'))return;}
 try{
  const record=sourceId===null?null:state.history.find(s=>s.id===sourceId&&s.type==='bjj');
  const sourceHash=sourceId===null?null:await draftSourceHash(record);
  const draft={schema:1,id:newId(),savedAt:new Date().toISOString(),editingId:sourceId,sourceHash,content};
  writeDiaryDraft(draft,prior.raw);
  if(tab==='diario'&&document.getElementById('bjj-form')===form&&editingId===sourceId)activeDraftId=draft.id;
  refreshDraftPanel();notify('Rascunho guardado neste aparelho. Nenhum treino ou XP registrado.');
 }catch{notify('Rascunho não guardado. A cópia anterior não foi substituída.');refreshDraftPanel();}
}
async function resumeLocalDiaryDraft(expectedId){
 const prior=readDiaryDraft(),form=document.getElementById('bjj-form');if(prior.status!=='valid'||prior.draft.id!==expectedId||!form){notify('O rascunho mudou. Confira a cópia mostrada.');refreshDraftPanel();return;}
 const d=prior.draft;
 try{
  if(storageConflict||localStorage.getItem(STORAGE_KEY)!==lastRaw){notify('Outra aba alterou os registros. Reabra uma única aba antes de retomar; rascunho preservado.');return;}
  if(d.editingId!==null){const record=state.history.find(s=>s.id===d.editingId&&s.type==='bjj');if(!record||await draftSourceHash(record)!==d.sourceHash){notify('O treino original foi alterado ou apagado. Rascunho preservado; não será aplicado automaticamente.');return;}}
  if(document.getElementById('bjj-form')!==form||readDiaryDraft().raw!==prior.raw||localStorage.getItem(STORAGE_KEY)!==lastRaw){notify('O formulário ou a cópia mudou. Retome pelo Diário novamente.');refreshDraftPanel();return;}
  if(!confirm('Retomar o rascunho guardado no lugar do formulário visível? Isso não registra treino.'))return;
  if(readDiaryDraft().raw!==prior.raw||localStorage.getItem(STORAGE_KEY)!==lastRaw){notify('Os dados mudaram; rascunho preservado.');refreshDraftPanel();return;}
  editingId=d.editingId;editReturn='diario';diaryDraft=JSON.parse(JSON.stringify(d.content.chips));activeDraftId=d.id;tab='diario';render();restoreDiaryDraftFields(d.content);document.getElementById('bjj-note')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});notify('Rascunho retomado. Ainda não é um treino registrado.');
 }catch{notify('Não foi possível conferir o treino original. Rascunho preservado.');}
}
function discardLocalDiaryDraft(expectedId){
 const prior=readDiaryDraft();if(expectedId?prior.status!=='valid'||prior.draft.id!==expectedId:prior.status!=='invalid'){notify('O rascunho mudou; confira a cópia mostrada.');refreshDraftPanel();return;}
 if(!confirm('Descartar somente a cópia local do rascunho? O formulário visível e os treinos salvos não serão apagados.'))return;
 try{if(!removeDiaryDraft(prior.raw)){notify('A cópia mudou em outra aba; não foi apagada.');refreshDraftPanel();return;}activeDraftId=null;refreshDraftPanel();notify('Cópia de rascunho descartada.');}catch{notify('Não foi possível descartar a cópia.');}
}
function finishLocalDraft(saved,id,sourceId,content){
 activeDraftId=null;if(!saved||!id)return '';
 try{const current=readDiaryDraft();if(current.status!=='valid'||current.draft.id!==id||current.draft.editingId!==sourceId)return current.status==='none'?'':' · Outra cópia de rascunho permanece guardada.';
 if(!sameDraftContent(current.draft.content,content)||content.pending['pt-name'].trim())return ' · Rascunho anterior mantido porque o formulário mudou ou contém parceiro ainda não adicionado. Descarte se não precisar.';
 if(!removeDiaryDraft(current.raw))return ' · Rascunho alterado em outra aba permanece guardado.';
 return ' · Rascunho correspondente encerrado.';
 }catch{return ' · Confira se o rascunho anterior ainda está guardado.';}
}

function renderDiary(){const ed=editingId?state.history.find(s=>s.id===editingId&&s.type==='bjj'):null;const v=(k,d)=>ed&&ed[k]!==undefined&&ed[k]!==null?ed[k]:d;const FOCI=['Guarda e raspagens','Passagem de guarda','Quedas','Defesas e fugas','Finalizações','Treino livre'];const foc=v('title','Guarda e raspagens');return `${header('Jiu-jitsu no cotidiano','Seu <span>diário de tatame.</span>','Registre aulas, rolas, temas e esforço. Depois o app conecta esse volume aos treinos físicos.')}
 <div class="grid"><div class="span-6"><section class="card">${ed?`<div class="note warn" style="margin-bottom:12px">Editando o treino de ${fmtDate(ed.date)}. <button type="button" class="linklike" data-action="cancelEdit">Cancelar edição</button></div>`:''}<div class="row between wrap diary-title"><h2 class="section-title">${ed?'Editar treino de BJJ':'Registrar treino de BJJ'}</h2><button class="btn ghost small-btn" data-action="jumpHistory">Histórico ↓</button></div><div id="local-draft-panel" style="margin-bottom:12px">${draftPanelHtml()}</div>${active(injs()).length?`<div class="note warn" style="margin-bottom:12px">Lesão ativa: ${active(injs()).map(i=>esc(injuryLabel(i))+' (dor '+currentPain(i)+'/10)').join(', ')}. Avise o professor e os parceiros; não faça rolas ou movimentos que piorem sintomas. Retorno após lesão exige orientação individual.</div>`:''}<form id="bjj-form" class="stack"><div class="form-grid"><div class="field"><label for="bjj-date">Data</label><input id="bjj-date" name="date" type="date" value="${esc(v('date',isoLocalDate()))}" max="${isoLocalDate()}" required></div><div class="field"><label for="bjj-duration">Duração em minutos</label><input id="bjj-duration" name="duration" type="number" min="1" max="300" value="${Number(v('duration',60))}" required></div><div class="field"><label for="bjj-rounds">Quantidade de rolas (opcional)</label><input id="bjj-rounds" name="rounds" type="number" min="0" max="30" value="${knownCount(ed,'rounds')?ed.rounds:''}" placeholder="Não informado"></div><div class="field"><label for="bjj-rpe">Intensidade percebida (opcional)</label><select id="bjj-rpe" name="rpe"><option value="" ${Number.isInteger(ed?.rpe)?'':'selected'}>Não informado</option>${Array.from({length:10},(_,i)=>`<option value="${i+1}" ${i+1===ed?.rpe?'selected':''}>${i+1}/10</option>`).join('')}</select></div></div><div class="field"><label for="bjj-focus">Tema principal</label><select id="bjj-focus" name="focus">${(FOCI.includes(foc)?FOCI:[foc,...FOCI]).map(o=>`<option ${o===foc?'selected':''}>${esc(o)}</option>`).join('')}</select></div>${diaryTechFields(ed)}<div class="field"><label for="bjj-note">Anotações técnicas</label><textarea id="bjj-note" name="note" maxlength="1000" placeholder="O que funcionou? O que gostaria de melhorar?">${esc(v('note',''))}</textarea></div><button class="btn" type="submit">${ed?'Salvar alterações':'Salvar treino de jiu-jitsu'}</button><button class="btn secondary" type="button" data-action="saveLocalDraft">Guardar rascunho neste aparelho</button>${ed?'<button type="button" class="btn ghost" data-action="cancelEdit">Cancelar</button>':''}</form></section></div>
 <div class="span-6" id="timer-box">${timerBox()}</div><div class="span-12 jump-target" id="diary-history-section" tabindex="-1">${section('Histórico de jiu-jitsu',diaryHistoryCard())}</div></div>`;}
function diaryMatches(){return findHistory(state.history,{query:diaryQuery,type:'bjj',kind:diaryKind});}
function diaryHistoryResults(){const matches=diaryMatches(),invalid=parseQuery(diaryQuery).invalid;return `${invalid?'<p class="note warn" role="status">Confira a data informada na busca.</p>':''}${diaryQuery||diaryKind!=='todos'?'<button class="linklike" data-action="diaryClearFilters">Limpar filtros</button>':''}<p class="small muted" role="status">${matches.length} ${matches.length===1?'treino encontrado':'treinos encontrados'} · exibindo ${Math.min(diaryLimit,matches.length)}</p>${matches.length?latestHistory(diaryLimit,true,matches):'<div class="empty">Nenhum treino de BJJ corresponde ao filtro.</div>'}${matches.length>diaryLimit?'<button class="btn secondary small-btn" type="button" data-action="diaryMore" style="margin-top:12px">Mostrar mais 12</button>':''}`;}
function diaryHistoryCard(){return `<div class="form-grid"><div class="field"><label for="diary-search">Buscar no histórico</label><input id="diary-search" type="search" maxlength="180" value="${esc(diaryQuery)}" placeholder="Data, técnica aplicada/sofrida, parceiro, nota"></div><div class="field"><label for="diary-kind">Tipo de aula</label><select id="diary-kind">${options({todos:'Todos',...SESSION_KINDS},diaryKind)}</select></div></div><div id="diary-history-results">${diaryHistoryResults()}</div>`;}
function refreshDiaryHistory(){const list=document.getElementById('diary-history-results');if(list)list.innerHTML=diaryHistoryResults();}
function fullHistoryMatches(){return findHistory(state.history,{query:historyQuery,type:historyType,from:historyFrom,to:historyTo});}
function fullHistoryResults(){const rows=fullHistoryMatches(),invalid=historyFrom&&historyTo&&historyFrom>historyTo||parseQuery(historyQuery).invalid;return `${invalid?'<p class="note warn" role="status">Confira as datas do filtro (início não pode ser depois do fim).</p>':''}${historyQuery||historyType!=='todos'||historyFrom||historyTo?'<button class="linklike" data-action="historyClearFilters">Limpar filtros</button>':''}<p class="small muted" role="status">${rows.length} ${rows.length===1?'registro encontrado':'registros encontrados'} · exibindo ${Math.min(historyLimit,rows.length)}</p>${rows.length?latestHistory(historyLimit,true,rows):'<div class="empty">Nenhum registro neste filtro.</div>'}${rows.length>historyLimit?'<button class="btn secondary small-btn" data-action="historyMore" style="margin-top:12px">Mostrar mais 24</button>':''}<button class="btn ghost small-btn" data-action="historyCsv" style="margin-top:12px" ${rows.length?'':'disabled'}>Exportar seleção CSV</button>`;}
function fullHistoryCard(){return `<div class="form-grid"><div class="field"><label for="history-search">Buscar</label><input type="search" id="history-search" maxlength="180" value="${esc(historyQuery)}" placeholder="Treino, técnica, parceiro, exercício, nota"></div><div class="field"><label for="history-type">Modalidade</label><select id="history-type">${options({todos:'Todos',bjj:'Jiu-jitsu',fisico:'Preparação física'},historyType)}</select></div><div class="field"><label for="history-from">De</label><input id="history-from" type="date" value="${esc(historyFrom)}"></div><div class="field"><label for="history-to">Até</label><input id="history-to" type="date" value="${esc(historyTo)}"></div></div><div id="full-history-results">${fullHistoryResults()}</div>`;}
function refreshFullHistory(){const node=document.getElementById('full-history-results');if(node)node.innerHTML=fullHistoryResults();}
function weeksChart(){
 const now=new Date();now.setHours(12,0,0,0);const day=now.getDay();now.setDate(now.getDate()-(day===0?6:day-1));const weeks=[];
 for(let i=5;i>=0;i--){const start=new Date(now);start.setDate(start.getDate()-i*7);const end=new Date(start);end.setDate(end.getDate()+7);const total=state.history.filter(s=>{const d=new Date(s.date+'T12:00:00');return d>=start && d<end;}).reduce((a,s)=>a+(Number(s.duration)||0),0);weeks.push({label:fmtDate(isoLocalDate(start)),total});}
 const max=Math.max(30,...weeks.map(x=>x.total));return `<div class="bar-plot">${weeks.map(w=>`<div class="bar-col"><span class="tiny muted">${w.total?`${w.total}m`:''}</span><div class="bar" style="height:${Math.max(3,(w.total/max)*117)}px" title="${w.total} minutos"></div><small>${w.label}</small></div>`).join('')}</div>`;
}
function monthComparisonCard(){const c=monthlyComparison(state.history,reportMonth),rows=comparisonRows(c),open=document.getElementById('monthly-comparison')?.open;return `<details class="more monthly-compare" id="monthly-comparison" ${open?'open':''}><summary>Comparar com mês anterior · ${esc(c.status)}</summary><p class="small muted">${esc(comparisonDescription(c))}</p>${c.futureExcluded?`<p class="note warn">${c.futureExcluded} registro(s) com data futura ficaram fora dos totais.</p>`:''}${rows.length?`<div class="monthly-compare-wrap"><table class="mini-table monthly-compare-table"><thead><tr><th scope="col">Indicador</th><th scope="col">Selecionado<br><small>${esc(comparisonPeriodLabel(c.selected))}</small></th><th scope="col">Anterior<br><small>${esc(comparisonPeriodLabel(c.previous))}</small></th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r.label)}</th><td>${esc(r.selected)}</td><td>${esc(r.previous)}</td></tr>`).join('')}</tbody></table></div>`:''}<p class="tiny muted">${esc(COMPARISON_NOTE)}</p><button class="btn ghost small-btn" data-action="downloadMonthComparison" ${rows.length?'':'disabled'}>Baixar comparação HTML privada</button></details>`;}
function monthlyPreview(){const r=monthReport(state.history,reportMonth),effort=x=>x.mean===null?'sem medida ('+x.n+'/'+x.population+')':x.mean.toLocaleString('pt-BR')+'/10 ('+x.n+'/'+x.population+' informados)';return `<p class="small muted" role="status">${r.total} registros em ${r.days} dias · ${r.minutes} min · ${r.bjj} BJJ / ${r.physical} físicos.</p><p class="small muted">Esforço BJJ: ${effort(r.effortByType.bjj)} · Físico: ${effort(r.effortByType.physical)}. Valores legados mantidos; sem preencher a nota não entra na média.</p>${r.futureExcluded?`<p class="tiny muted">${r.futureExcluded} registro(s) com data futura ficaram fora dos totais.</p>`:''}<button class="btn secondary small-btn" data-action="downloadMonthReport">Baixar resumo HTML (imprimível)</button>${monthComparisonCard()}`;}
function monthlyReportCard(){return section('Resumo mensal privado',`<p class="small muted">Crie um resumo dos registros, sem nomes de parceiros ou anotações. O arquivo fica no aparelho e pode ser impresso pelo navegador.</p><div class="field"><label for="report-month">Mês</label><input id="report-month" type="month" value="${esc(reportMonth)}"></div><div id="report-preview">${monthlyPreview()}</div>`);}
function renderProgress(){const stats=summarize(state.history),week=recent(7),start=new Date();start.setDate(start.getDate()-29);const rollCoverage=countCoverage(state.history.filter(s=>s.date>=isoLocalDate(start)&&s.date<=isoLocalDate()),'rounds');const p=state.profile,future=state.history.filter(s=>s.date>isoLocalDate()).length;const physical=state.history.filter(s=>s.type==='fisico'&&s.date<=isoLocalDate());const completed=physical.reduce((n,s)=>n+(s.items||[]).reduce((k,item)=>k+(Number(item.done)||0),0),0);
 return `${header('Acompanhe sua jornada','Evolução <span>sem achismo.</span>','Gráficos do que você registrou. Toque numa barra para ver os treinos do período.')}
 ${future?`<div class="note warn">${future} registro(s) com data futura ficaram fora dos indicadores até hoje. Eles continuam no histórico para você conferir e corrigir.</div>`:''}<div class="grid"><div class="span-12"><section class="card"><div class="shortcut-row"><button class="btn secondary small-btn" data-action="openMap">Mapa de jogo</button><button class="btn secondary small-btn" data-action="navigate" data-to="plano">Plano de treinos</button><button class="btn secondary small-btn" data-action="navigate" data-to="lesoes">Lesões${active(injs()).length?' · '+active(injs()).length+' ativa'+(active(injs()).length>1?'s':''):''}</button><button class="btn secondary small-btn" data-action="navigate" data-to="fotos">📷 Minhas fotos · ${photoCount().done}/${photoCount().total}</button><button class="btn secondary small-btn" data-action="navigate" data-to="faixa">Faixa e graus</button><button class="btn secondary small-btn" data-action="navigate" data-to="habilidades">Progressões físicas · ${skillCompleted(state.skills)} ${skillCompleted(state.skills)===1?'etapa':'etapas'}</button><button class="btn secondary small-btn" data-action="navigate" data-to="rotina">Lembretes</button><button class="btn secondary small-btn" data-action="navigate" data-to="ajustes">Perfil: ${esc(LABELS.style[p.style])} · ${esc(LABELS.level[p.level])}</button></div></section></div>
 ${chartsSection()}
 <div class="span-12">${monthlyReportCard()}</div>
 <div class="span-12">${section('Treinos recentes',latestHistory(6,true))}</div>
 <div class="span-12"><details class="more" id="progress-more" ${progressMoreOpen?'open':''}><summary>Mais números: pontos, técnica, parceiros e histórico completo</summary><div class="grid" style="margin-top:12px"><div class="span-12">${gamificationCard()}</div><div class="span-3"><div class="stat"><div class="kpi">${stats.bjj}</div><div class="kpi-label">Treinos BJJ · 30 dias</div></div></div><div class="span-3"><div class="stat"><div class="kpi">${stats.physical}</div><div class="kpi-label">Treinos físicos · 30 dias</div></div></div><div class="span-3"><div class="stat"><div class="kpi">${stats.minutes}</div><div class="kpi-label">Minutos · 30 dias</div></div></div><div class="span-3"><div class="stat"><div class="kpi">${rollCoverage.total??'—'}</div><div class="kpi-label">Rolas anotados · ${rollCoverage.n}/${rollCoverage.population} aulas</div></div></div>
 <div class="span-12">${section('Resumo da prática',`<div class="row" style="gap:24px"><div><div class="muted small">Séries físicas registradas</div><strong style="font-size:24px">${completed}</strong></div><div><div class="muted small">Dias com treino nos últimos 7 dias</div><strong style="font-size:24px">${new Set(week.map(s=>s.date)).size}</strong></div></div>`)}</div>
 ${bjjTechSection()}${partnerSection()}<div class="span-12">${section('Histórico completo',fullHistoryCard())}</div></div></details></div></div>`;}

function renderSkills(){
 const done=skillCompleted(state.skills),total=TRACKS.reduce((a,t)=>a+t.stages.length,0),profile=state.profile;
 if(selectedTrack){
  const track=TRACKS.find(t=>t.id===selectedTrack);if(!track){selectedTrack=null;return renderSkills();}
  const ix=skillIndex(state.skills,track),stage=track.stages[ix],ex=stage?BY_ID[stage.id]:null;
  const allowed=ex&&stageAllowed(ex,profile)&&!avoidedIds(injs()).has(ex.id)&&profile.readiness>2;
  return `<button class="back" data-action="skillsBack">← Todas as trilhas</button>${header('Habilidades para o tatame',esc(track.title),esc(track.subtitle))}
  <div class="grid"><div class="span-7"><section class="card"><h2 class="section-title">Sua sequência</h2><div class="skill-steps">${track.stages.map((s,i)=>`<div class="skill-step ${i<ix?'done':i===ix?'current':''}"><span class="skill-count">${i<ix?'✓':i+1}</span><div><strong>${esc(BY_ID[s.id].name)}</strong><p class="small muted">${i<ix?'Etapa registrada':i===ix?'Etapa atual':'Próxima etapa'} · ${esc(LABELS.gear[BY_ID[s.id].gear])}</p></div>${i===ix?'<span class="badge">AGORA</span>':''}</div>`).join('')}</div></section></div>
  <div class="span-5"><section class="card"><h2 class="section-title">${ix>=track.stages.length?'Trilha concluída':'Etapa atual'}</h2>${stage?`<p><strong>${esc(ex.name)}</strong></p><p class="small muted">Meta orientativa: ${esc(stage.criterion)}</p><p class="small muted">Séries registradas deste exercício: ${recordedSets(state.history,ex.id)}</p>${allowed?`<div class="stack"><label class="toggle-line"><input type="checkbox" id="skill-check1"> <span>Completei a meta com técnica controlada.</span></label><label class="toggle-line"><input type="checkbox" id="skill-check2"> <span>Não tive dor nem perda de controle.</span></label><button class="btn" data-action="skillNext" data-id="${track.id}">Registrar domínio desta etapa</button></div>`:`<div class="note warn">Esta etapa não está disponível com seu nível, equipamentos, energia, cautela ou lesão registrada. Ajuste o perfil e priorize segurança.</div>`}<button class="btn ghost small-btn" data-action="exercise" data-id="${ex.id}">Ver execução →</button>`:`<p>Você registrou todas as etapas desta trilha. Continue treinando com qualidade, sem obrigação de aumentar dificuldade.</p>`}${ix>0?`<div class="divider"></div><button class="btn ghost small-btn" data-action="skillBackStep" data-id="${track.id}">Corrigir etapa anterior</button>`:''}</section></div></div>
  <p class="small muted" style="margin-top:18px">Estas metas são referências educativas, não avaliação de capacidade, técnica de luta ou diagnóstico. Progredir requer domínio, ausência de sintomas e recuperação suficiente.</p>`;
 }
 return `${header('Seu mapa de habilidades','Progrida com <span>critério.</span>','Evolução por qualidade de movimento. Avançar é uma decisão consciente, nunca automática.')}
 <section class="card"><div class="row between"><div><div class="eyebrow">Seu progresso</div><strong>${done} de ${total} etapas registradas</strong></div><span class="badge gray">v0.2</span></div><div class="progress-track" style="margin-top:12px"><div class="progress-fill" style="width:${Math.round(100*done/total)}%"></div></div><p class="tiny muted">Metas não são obrigatórias nem representam graduação no jiu-jitsu.</p></section><div class="grid" style="margin-top:14px">${TRACKS.map(t=>{const ix=skillIndex(state.skills,t),stage=t.stages[ix],ex=stage?BY_ID[stage.id]:null;return `<div class="span-6"><section class="card skill-card"><span class="badge gray">${ix}/${t.stages.length} etapas</span><h2 class="card-title" style="margin-top:10px">${esc(t.title)}</h2><p class="small muted">${esc(t.subtitle)}</p><p><strong>Agora:</strong> ${ex?esc(ex.name):'Trilha registrada'}</p><button class="btn secondary small-btn" data-action="skillView" data-id="${t.id}">Abrir trilha →</button></section></div>`;}).join('')}</div>`;
}

 
function offlinePacketHtml(){
 if(offlinePacketBusy)return '<p class="small muted">Conferindo arquivos do pacote offline sem baixar ou reparar…</p>';
 if(!offlinePacketResult)return '<p class="tiny muted">Confere somente a geração do aplicativo nesta sessão. Não limpa, não baixa e não verifica fotos ou registros.</p>';
 const d=offlinePacketResult,at=esc(offlinePacketAt||'');
 if(d.status==='unknown')return '<div class="note warn">Não foi possível confirmar o pacote offline neste navegador ou na versão atual. Abra com internet e confira novamente, sem limpar dados. <span class="tiny muted">Consulta às '+at+'.</span></div>';
 const status=d.status==='verified'?'Pacote conferido':'Pacote não comprovado';
 return '<div class="note'+(d.status==='verified'?'':' warn')+'"><strong>'+status+':</strong> '+d.verified+'/'+d.total+' arquivos do conjunto verificados na consulta às '+at+'. '+(d.status==='verified'?'Isso não garante que o navegador manterá o cache depois.':'Abra com internet para recuperar os arquivos e confira novamente; não limpe dados.')+' Não é backup e não inclui fotos ou registros.</div>';
}
function updateOfflinePacket(){const el=document.getElementById('offline-packet-result'),button=document.getElementById('offline-packet-button');if(el){el.innerHTML=offlinePacketHtml();el.setAttribute('aria-busy',String(offlinePacketBusy));}if(button)button.disabled=offlinePacketBusy;}
async function checkOfflinePacket(){if(offlinePacketBusy)return;offlinePacketBusy=true;updateOfflinePacket();offlinePacketResult=await offlinePacketStatus(APP_BUILD.split(' ')[0]);offlinePacketAt=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});offlinePacketBusy=false;updateOfflinePacket();}

function backupCheckHtml(){
 if(backupCheckBusy)return '<p class="small muted" role="status">Verificando o arquivo local…</p>';
 if(!backupCheck)return '<p class="tiny muted">Confere o arquivo escolhido sem restaurar nem alterar seus dados.</p>';
 if(backupCheck.error)return '<div class="note warn"><strong>Arquivo não validado.</strong> '+esc(backupCheck.error)+' Seus registros não foram alterados; conserve outra cópia.</div>';
 const c=backupCheck;
 const photo=c.photoCount===null?'O arquivo não informa fotos (cópia somente registros ou legado). Isso não significa zero; em outro aparelho, este arquivo não recupera fotos.':c.photoCount===0?'O arquivo informa zero fotos.':c.photoCount+' foto(s) informada(s). '+(c.photoDecode?'Imagens decodificadas pela validação.':'Formato e tamanho conferidos; decodificação indisponível neste navegador.');
 return '<div class="note"><strong>Estrutura do arquivo validada:</strong> '+c.trainingCount+' treino(s); '+esc(photo)+' Tamanho '+esc(formatStorageBytes(c.bytes))+'. Verificar não restaura, não grava nada nem garante que todos os registros que você esperava estejam presentes ou que haja espaço para restaurar.</div>';
}
function updateBackupCheck(){const el=document.getElementById('backup-check-result');if(el){el.innerHTML=backupCheckHtml();el.setAttribute('aria-busy',String(backupCheckBusy));}}
async function checkBackupSelection(file){
 const request=++backupCheckSerial;backupCheck=null;backupCheckBusy=true;updateBackupCheck();
 let result;try{result=await inspectBackupFile(file);}catch(err){result={error:err?.message||'Não foi possível validar este arquivo.'};}
 if(request!==backupCheckSerial)return;
 backupCheck=result;backupCheckBusy=false;updateBackupCheck();
}

function storageDiagnosticHtml(){
 if(localDiagnosticBusy)return '<p class="small muted">Conferindo tamanhos e metadados locais, sem abrir imagens…</p>';
 const d=localDiagnostic;if(!d)return '<p class="tiny muted">Confira os tamanhos do app e a estimativa compartilhada do navegador. A leitura não limpa, não cria backup nem solicita permissão.</p>';
 const bytes=formatStorageBytes,persist=d.origin.persisted===true?'O navegador informa persistente.':d.origin.persisted===false?'O navegador informa não persistente.':'Persistência não informada.';
 return `<div class="storage-diagnostic small"><p class="tiny muted">Leitura às ${esc(localDiagnosticAt||'—')} nesta aba. Os valores podem mudar entre as leituras.</p>
 <dl><dt>Chave local do BJJ (JSON UTF-8)</dt><dd>${d.storedPresent===false?'Nenhum JSON salvo (0 B)':bytes(d.storedBytes)}</dd><dt>JSON atual para backup, sem treino ativo e sem fotos</dt><dd>${bytes(d.jsonBytes)}</dd>
 <dt>Fotos armazenadas (metadados dos blobs)</dt><dd>${d.photos===null?'Não foi possível confirmar as fotos.':d.photos+' arquivo(s) · '+bytes(d.photoBytes)}</dd><dt>Parte de fotos codificada em base64</dt><dd>${bytes(d.base64Bytes)}</dd><dt>Piso aproximado das partes do backup, sem overhead</dt><dd>${bytes(d.backupMinimum)}</dd></dl>
 <p class="tiny muted">O tamanho UTF-8 não é o espaço real em disco. Formulários não salvos e rascunho não entram no backup. Metadados não garantem integridade de imagem nem que o backup possa ser gerado.</p>
 ${d.overEstimate?'<p class="note warn">As partes estimadas já alcançam 80 MB, limite atual do backup completo. O exportador pode falhar. Não apague nada sem conferir outra cópia. Em Minhas fotos, é possível baixar cada foto própria; isso não substitui backup completo.</p>':d.nearLimit?'<p class="note warn">As partes estimadas estão perto do limite de 80 MB; o backup completo pode não caber. Não apague nada sem outra cópia. Em Minhas fotos, é possível baixar cada foto própria; isso não substitui backup completo.</p>':''}
 ${d.mediaStatus==='pending'?'<p class="note warn">Há restauração pendente; não foi calculado o total de fotos.</p>':''}
 <div class="divider"></div><strong>Origem compartilhada do navegador</strong><p>Uso estimado: ${bytes(d.origin.usage)} · quota estimada: ${bytes(d.origin.quota)}.</p><p class="tiny muted">Pode incluir outros aplicativos no mesmo domínio. Não é espaço reservado ao BJJ nem garantia de espaço livre. ${esc(persist)} Backup particular continua necessário.</p>
 ${d.memoryOnly||d.conflict?'<p class="note warn">A cópia em memória pode divergir do JSON salvo. O diagnóstico não reconcilia nem grava; preserve os backups anteriores.</p>':''}</div>`;
}
async function checkLocalStorageDiagnostic(){
 if(localDiagnosticBusy)return;localDiagnosticBusy=true;
 const update=()=>{const out=document.getElementById('storage-diagnostic-result'),button=document.getElementById('storage-diagnostic-button');if(out){out.innerHTML=storageDiagnosticHtml();out.setAttribute('aria-busy',String(localDiagnosticBusy));}if(button)button.disabled=localDiagnosticBusy;};update();
 let raw,backupJson,api;
 try{raw=localStorage.getItem(STORAGE_KEY);}catch{}
 try{if(!storageReadOnly&&!restoreLock&&!pendingRestore())backupJson=JSON.stringify({...state,workout:null});}catch{}
 try{api=navigator.storage;}catch{}
 const memory=memoryOnly,conflict=storageConflict||raw!==undefined&&raw!==lastRaw;
 const bounded=(promise,fallback)=>new Promise(resolve=>{const timer=setTimeout(()=>resolve(fallback),3000);Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value);},()=>{clearTimeout(timer);resolve(fallback);});});
 const [media,origin]=await Promise.all([bounded(inspectLocalMediaFootprint(),{status:'unknown'}),bounded(originStorageInfo(api),{usage:null,quota:null,persisted:null})]);
 localDiagnostic=storageDiagnostic({raw,backupJson,media,origin,memoryOnly:memory,conflict});localDiagnosticAt=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});localDiagnosticBusy=false;update();
}
function renderSettings(){const p=state.profile;return `${header('Personalização','Seu perfil, <span>suas regras.</span>','Altere o objetivo a qualquer momento. Seus registros não dependem de conta ou servidor.')}
 <div class="settings-jump"><button class="btn secondary" data-action="jumpBackup">Dados e backup ↓</button></div><div class="grid"><div class="span-7"><section class="card"><h2 class="section-title">Perfil do atleta</h2><form id="profile-form" class="stack"><div class="form-grid"><div class="field"><label for="p-name">Como quer ser chamado?</label><input id="p-name" name="name" value="${esc(p.name)}" maxlength="48" placeholder="Ex.: Atleta"></div><div class="field"><label for="p-belt">Faixa no jiu-jitsu</label><select id="p-belt" name="belt">${options({branca:'Branca',azul:'Azul',roxa:'Roxa',marrom:'Marrom',preta:'Preta',outro:'Outra / não pratico'},p.belt)}</select></div><div class="field"><label for="p-style">Meu estilo de jogo</label><select id="p-style" name="style">${options(LABELS.style,p.style)}</select></div><div class="field"><label for="p-goal">Meu objetivo principal</label><select id="p-goal" name="goal">${options(LABELS.goal,p.goal)}</select></div><div class="field"><label for="p-level">Nível físico atual</label><select id="p-level" name="level">${options(LABELS.level,p.level)}</select></div><div class="field"><label for="p-days">Treinos físicos sugeridos/semana</label><select id="p-days" name="days"><option value="2" ${p.days===2?'selected':''}>2 dias</option><option value="3" ${p.days===3?'selected':''}>3 dias</option></select></div><div class="field"><label for="p-readiness">Energia de hoje (1 a 5)</label><select id="p-readiness" name="readiness">${[1,2,3,4,5].map(v=>`<option value="${v}" ${p.readiness===v?'selected':''}>${v} / 5</option>`).join('')}</select></div></div>${equipmentFieldset(p)}<label class="toggle-line"><input type="checkbox" name="caution" ${p.caution?'checked':''}> <span>Aplicar cautela extra para movimentos que podem sobrecarregar lombar ou quadril. Essa opção não substitui avaliação de saúde.</span></label><button class="btn" type="submit">Salvar meu perfil</button></form></section></div>
 <div class="span-5"><section class="card jump-target" id="settings-data" tabindex="-1" aria-label="Dados e instalação"><h2 class="section-title">Dados e instalação</h2><p class="small muted">Tudo fica neste dispositivo, no armazenamento do navegador. Apagar os dados do navegador pode apagar o histórico.</p><p class="tiny muted">Versão ${APP_BUILD}. O backup JSON não é criptografado e pode conter anotações, nomes e fotos. Guarde uma cópia particular e confira o arquivo após baixar. Sessão física em andamento e rascunho do Diário não entram no backup. Conclua e salve o treino antes de atualizar se quiser incluí-lo.</p>${memoryOnly?'<div class="note alert">Armazenamento indisponível: seus dados podem não persistir. Exporte agora um backup.</div>':''}<div class="stack" style="margin:17px 0"><button class="btn" data-action="export">Baixar backup JSON</button><button class="btn secondary" data-action="shareBackup">Enviar backup (WhatsApp, Drive…)</button>${!storageReadOnly?'<button class="btn ghost" data-action="exportRecordsOnly">Baixar cópia somente dos registros (sem fotos)</button><p class="tiny muted">Opção de emergência ou traslado dos registros: JSON privado, sem fotos, sessão em andamento ou rascunho. Não substitui backup completo nem recupera fotos em outro aparelho.</p>':''}<button class="btn secondary" data-action="navigate" data-to="rotina">Configurar lembretes e pontos</button>${backupInfo()?`<p class="tiny muted" style="margin:0">Último backup gerado: ${fmtDate(backupInfo())} de ${backupInfo().slice(0,4)}.${backupSummary()?` ${backupSummaryText(backupSummary())}.`:''}</p>`:''}<button class="btn secondary" data-action="csv">Exportar histórico CSV</button><button class="btn secondary" id="storage-diagnostic-button" data-action="storageDiagnostic" ${localDiagnosticBusy?'disabled':''}>Ver diagnóstico de armazenamento</button><div id="storage-diagnostic-result" aria-live="polite" aria-busy="${localDiagnosticBusy}">${storageDiagnosticHtml()}</div><button class="btn secondary" id="offline-packet-button" data-action="offlinePacket" ${offlinePacketBusy?'disabled':''}>Conferir pacote offline</button><div id="offline-packet-result" aria-live="polite" aria-busy="${offlinePacketBusy}">${offlinePacketHtml()}</div><button class="btn ghost" data-action="verifyBackup">Verificar arquivo de backup</button><input id="file-verify" type="file" accept="application/json,.json" class="hide"/><div id="backup-check-result" aria-live="polite" aria-busy="${backupCheckBusy}">${backupCheckHtml()}</div><button type="button" class="btn ghost" id="restore-picker" data-action="pickRestore">Restaurar backup</button><input id="file-import" type="file" accept="application/json,.json" class="hide"/><button class="btn ghost" data-action="install">Instalar no celular</button></div><div class="divider"></div><p class="tiny muted"><a href="https://repdb.co" target="_blank" rel="noopener noreferrer">Exercise data by RepDB (repdb.co)</a> — ilustrações licenciadas para uso no aplicativo.</p><button class="btn danger small-btn" data-action="clear" >Apagar perfil e registros (manter fotos e rascunho)</button></section><div class="note warn" style="margin-top:14px"><strong>Privacidade:</strong> não há login, anúncios nem envio de registros. Ilustrações externas são carregadas somente por sua escolha. <a href="./privacidade.html">Privacidade e ajuda</a>. O arquivo de backup contém suas informações e deve ser guardado em local seguro.</div></div></div>`;}

function gamificationCard(){const g=gamification(state.history,state.skills,state.profile.days);return `<section class="card game-card"><div class="row between"><div><div class="eyebrow">Seu progresso de consistência</div><h2 class="card-title" style="margin-top:8px">🏅 ${esc(g.level)}</h2></div><div class="game-xp">${g.xp} <span>XP</span></div></div><div class="progress-track" style="margin-top:12px"><div class="progress-fill" style="width:${Math.round(g.progress*100)}%"></div></div><p class="small muted">${g.next?`Faltam ${g.next.xp-g.xp} XP para ${esc(g.next.name)}.`:'Você alcançou o nível mais alto atual.'} Meta da semana: ${g.currentWeekDays}/${g.weeklyGoal} dias registrados. Sem sequência obrigatória diária.</p><div class="row wrap"><span class="chip">🔥 ${g.streak} semanas consistentes</span><span class="chip">🏆 ${g.badges.length}/${AWARDS.length} medalhas</span><button class="btn secondary small-btn" data-action="navigate" data-to="rotina">Ver conquistas →</button></div></section>`;}
function renderRoutine(){const r=state.reminders||DEFAULT_REMINDERS,g=gamification(state.history,state.skills,state.profile.days),upcoming=calendarUrl(r);
 const days=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];return `${header('Consistência sem pressão','Seu <span>ritmo de evolução.</span>','Conquistas e lembretes são incentivos. Descanso e técnica sempre têm prioridade.')}
 <div class="grid"><div class="span-12">${gamificationCard()}</div><div class="span-7"><section class="card"><h2 class="section-title">Planejar lembretes</h2><p class="small muted">No app aberto, podemos avisar no horário escolhido. Para alertas com o app fechado, use o Google Agenda.</p>
 <form id="routine-form" class="stack"><label class="toggle-line"><input type="checkbox" name="enabled" ${r.enabled?'checked':''}><span>Ativar lembrete de treino no aplicativo aberto</span></label><div class="form-grid"><div class="field"><label for="r-time">Horário de treino</label><input id="r-time" name="time" type="time" required value="${esc(r.time)}"></div><div class="field"><label for="r-duration">Duração prevista</label><select name="duration">${[20,30,35,45,60,90].map(v=>`<option value="${v}" ${r.duration===v?'selected':''}>${v} minutos</option>`).join('')}</select></div></div><div><label class="small bold">Dias da semana</label><div class="weekday-row">${days.map((t,i)=>`<label class="weekday"><input type="checkbox" name="day" value="${i}" ${(r.days||[]).includes(i)?'checked':''}><span>${t}</span></label>`).join('')}</div></div>
 <div class="divider"></div><label class="toggle-line"><input type="checkbox" name="water" ${r.water?'checked':''}><span>Lembrar de fazer uma pausa para beber água, quando o aplicativo estiver aberto (opcional)</span></label><div class="field"><label for="r-water">Intervalo do lembrete de pausa</label><select name="waterInterval" id="r-water">${[120,180,240].map(v=>`<option value="${v}" ${r.waterInterval===v?'selected':''}>A cada ${v/60} horas, entre 8h e 22h</option>`).join('')}</select></div>
 <button class="btn" type="submit">Salvar lembretes</button></form><div class="divider"></div>
 <div class="row wrap"><button class="btn secondary small-btn" data-action="calendar">Criar no Google Agenda</button><button class="btn ghost small-btn" data-action="calendarIcs">Baixar agenda semanal (.ics)</button><button class="btn ghost small-btn" data-action="notifications">Permitir avisos com app aberto</button></div>
 <p class="tiny muted">O link do Google Agenda cria um evento. Para repetir, selecione “repetir semanalmente” no Google Agenda; o arquivo ICS inclui repetição nos dias escolhidos e aviso sugerido de 15 minutos, sujeito ao calendário usado.</p>
 ${calendarZoneNote()}${!upcoming?'<div class="note warn">Escolha ao menos um dia da semana e salve os lembretes.</div>':''}
 </section></div>
 <div class="span-5"><section class="card"><h2 class="section-title">Medalhas</h2><div class="award-grid">${AWARDS.map(b=>{const ok=g.badges.some(a=>a.id===b.id);return `<div class="award ${ok?'unlocked':'locked'}"><div class="award-icon">${b.icon}</div><div><strong>${esc(b.name)}</strong><p class="tiny muted">${esc(b.desc)}</p></div><span class="badge ${ok?'':'gray'}">${ok?'Feita':'Pendente'}</span></div>`;}).join('')}</div></section></div></div>
 <p class="small muted" style="margin-top:16px">Os XP são calculados a partir das sessões físicas, treinos de BJJ e etapas registradas. Não há perda de XP por dias de descanso. Não associe metas a beber quantidades excessivas de água.</p>`;}
const formatClock=ms=>{const secs=Math.floor(Math.max(0,ms)/1000);return String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');};
function ensureWorkoutRuntime(fresh=false){
 const w=state.workout;if(!w){seriesDraft={};finishDraft=emptyFinish();if(physicalIntervals)keepAwake(false);physicalIntervals=null;intervalBaseline=null;intervalApplied=false;workoutClockOwner=null;workoutClock=null;physicalRest=null;restInterrupted=false;return null;}
 if(workoutClockOwner!==w||fresh){const d=fresh?null:w.draftV1;physicalIntervals=d?.timer||null;intervalBaseline=d?.baseline||null;intervalApplied=!!d?.applied;intervalConfig.physical=d?.config?{...d.config}:intervalDefaults('physical');finishDraft=d?.finish?{...d.finish}:emptyFinish();seriesDraft=d?.series?structuredClone(d.series):{};if(!d&&Number.isInteger(w.rest)&&w.rest>=0&&w.rest<=300)intervalConfig.physical.rest=String(w.rest);workoutClockOwner=w;workoutClock=loadWorkoutClock(w,observedClock(),fresh);physicalRest=null;restInterrupted=!!w.restUntil;lastWorkCheckpoint=performance.now();}
 return workoutClock;
}
function sampleWorkout(){const s=ensureWorkoutRuntime();if(s)workoutClock=observeWorkoutClock(s,observedClock());return workoutClock;}
function activeMs(){return ensureWorkoutRuntime()?.elapsedMs||0;}
function syncWorkoutFields(){
 const w=state.workout,s=sampleWorkout();if(!w||!s)return;
 Object.assign(w,workoutClockFields(s));w.draftV1={version:1,finish:{...finishDraft},config:{...intervalConfig.physical},timer:timerSnapshot(physicalIntervals),baseline:intervalBaseline?{...intervalBaseline}:null,applied:intervalApplied,series:structuredClone(seriesDraft)};if(physicalRest&&physicalRest.remainingMs>0)w.restUntil=Date.now()+physicalRest.remainingMs;else if(!restInterrupted)w.restUntil=0;
 lastWorkCheckpoint=performance.now();
}
function startPhysicalRest(seconds){
 const s=ensureWorkoutRuntime();if(!s||s.pending){notify('Confira o intervalo do treino antes de iniciar o descanso.');return false;}
 const sec=Math.max(10,Math.min(300,Math.round(Number(seconds)||60)));physicalRest=beginRest(makeRest(sec),observedClock());restInterrupted=false;unlockTimerAudio();return true;
}
function stopPhysicalRest(){physicalRest=null;restInterrupted=false;if(state.workout)state.workout.restUntil=0;}
function clockReviewMessage(s){if(!s?.pending)return '';const p=s.pending;
 if(p.kind==='total')return 'A duração conhecida ultrapassaria o limite de 300 minutos. Informe o total real em segundos, sem somar automaticamente.';
 const prefix=p.reason==='reabertura'?'Sessão encontrada de uma abertura anterior.':p.reason==='oculto'?'O app ficou oculto.':'Houve intervalo ou mudança do relógio não acompanhados.';
 return prefix+' Estimativa não incluída: '+(p.estimate===null?'indisponível':Math.round(p.estimate/1000)+' s')+'. Confirme apenas o intervalo realmente conhecido.';
}
function sessionTick(){
 const w=state.workout;if(!w){ensureWorkoutRuntime();return;}const old=ensureWorkoutRuntime(),wasRunning=old.running;let s=sampleWorkout(),now=observedClock();
 let checkpoint=wasRunning&&!s.running&&!!s.pending;
 if(s.pending&&physicalRest?.running)physicalRest=pauseRest(physicalRest,now,'intervalo');
 if(checkpoint)keepAwake(false);
 physicalIntervalTick(s,now);s=workoutClock;
 if(physicalRest?.running){const out=observeRest(physicalRest,now);physicalRest=out.timer;if(out.signal){stopPhysicalRest();checkpoint=true;if(!document.hidden){alarm();notify('Descanso encerrado. Próxima série!');}}}
 if(checkpoint||(s.running&&now.mono-lastWorkCheckpoint>=15000&&!memoryOnly&&!storageReadOnly&&!storageConflict&&!restoreLock)){lastWorkCheckpoint=now.mono;if(!storageConflict&&!storageReadOnly&&!restoreLock)save();}
 const face=document.getElementById('work-clock');if(face){
  face.textContent=formatClock(s.elapsedMs);const label=document.getElementById('work-clock-label');if(label)label.textContent=s.pending?'Intervalo para conferir':s.running?'Tempo observado em andamento':'Cronômetro pausado';
  const auto=physicalAutoActive();document.getElementById('work-pause').disabled=!s.running||auto;document.getElementById('work-resume').disabled=s.running||!!s.pending||auto;document.getElementById('work-finish').disabled=!!s.pending||auto;document.getElementById('work-rest-start').disabled=!!s.pending||auto;for(const b of document.querySelectorAll('[data-action="setPlus"],[data-action="setMinus"],[data-action="restSet"]'))b.disabled=auto;
  const review=document.getElementById('work-clock-review'),msg=clockReviewMessage(s),estimateEl=document.getElementById('work-clock-estimate');review.hidden=!s.pending;if(estimateEl.textContent!==msg)estimateEl.textContent=msg;document.getElementById('work-gap-label').textContent=s.pending?.kind==='total'?'Total real em segundos':'Segundos do intervalo que realmente devem contar';
  const actualDuration=document.getElementById('work-duration');if(actualDuration&&!actualDuration.dataset.userEdited)actualDuration.value=String(Math.max(1,Math.min(300,Math.ceil(s.elapsedMs/60000))));
 }
 const rest=document.getElementById('rest-countdown');if(rest){const left=physicalRest?.remainingMs||0,paused=!!left&&!physicalRest.running;
 rest.textContent=physicalAutoActive()?'Use Pausar/Retomar no timer por tempo.':restInterrupted?'Descanso anterior não foi retomado. Inicie outro ou pule.':left?((paused?'Descanso pausado: ':'Descanso restante: ')+formatClock(left)):'Marque a série feita: o descanso começa sozinho.';
 const panel=document.getElementById('rest-panel'),big=document.getElementById('rest-big'),resume=document.getElementById('work-rest-resume'),add=document.getElementById('work-rest-add');panel.hidden=!left&&!restInterrupted;if(big)big.textContent=left?formatClock(left):'—';resume.hidden=!paused;resume.disabled=!!s.pending;add.disabled=!left||!!s.pending;}
 syncIntervalUI('physical');
}
function interruptPhysicalForHidden(){
 const s=ensureWorkoutRuntime();if(!s)return;let checkpoint=false;const now=observedClock();
 if(s.running){workoutClock=interruptWorkoutClock(s,now);checkpoint=true;keepAwake(false);}
 if(physicalIntervals?.status==='running'){physicalIntervals=interruptIntervals(physicalIntervals,'oculto');checkpoint=true;}
 if(physicalRest?.running){physicalRest=pauseRest(physicalRest,now,'oculto');checkpoint=true;}
 if(checkpoint&&!storageConflict&&!storageReadOnly&&!restoreLock)save();
}
function reminderCheck(){const r=state.reminders;if(!r||!r.enabled&&!r.water)return;const now=new Date(),hr=now.getHours(),today=isoLocalDate(now);if(inQuietTime(hr))return;
 if(r.enabled&&(r.days||[]).includes(now.getDay())&&r.lastWorkout!==today){const [hh,mm]=String(r.time).split(':').map(Number);const m=hr*60+now.getMinutes()-(hh*60+mm);if(m>=0&&m<15){r.lastWorkout=today;save();notify('Seu horário de treino chegou. Confira como está sua energia hoje.');showRemind('Hora de treinar','Abra seu plano, respeitando a recuperação.');}}
 if(r.water){const step=Number(r.waterInterval)||180;const min=hr*60+now.getMinutes();const slot=Math.floor((min-8*60)/step);const key=today+'/'+slot;if(min>=8*60&&slot>=0&&Math.floor((min-8*60)%step)<3&&r.lastWater!==key){r.lastWater=key;save();notify('Pausa para hidratação, se precisar.');showRemind('Pausa para água','Faça uma pausa e hidrate-se conforme sua sede e atividade.');}}
}
async function showRemind(title,body){if(!state.reminders?.notify||typeof Notification==='undefined'||Notification.permission!=='granted')return;try{const reg=await navigator.serviceWorker?.ready;if(reg?.showNotification)await reg.showNotification(title,{body,icon:'./assets/icon-192.png',tag:'calistenia-bjj-reminder'});}catch{}}


// ── Jiu-jitsu: faixa, técnicas e diário técnico (v0.4) ─────────────────
const TECH_ICON={guarda:'◐',raspagem:'↻',passagem:'➜',controle:'▣',finalizacao:'✦',fuga:'↩',queda:'⤓'};
// Finalização sofrida → defesa a estudar.
const DEFENSE={'f-armlock-guarda':'d-armlock','f-armlock-montada':'d-armlock','f-triangulo':'d-triangulo','f-guilhotina':'d-guilhotina','f-mata-leao':'d-mata-leao','f-gola-costas':'d-costas','f-ezequiel':'d-cotovelo-joelho','f-arm-triangle':'d-lateral','f-americana':'d-lateral','f-kimura':'d-lateral'};
const SUB_OPTIONS=TECHNIQUES.filter(t=>t.cat==='finalizacao').map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')+'<option value="outra">Outra finalização</option>';
const ALL_TECH_OPTIONS=Object.entries(TECH_CATEGORIES).map(([c,label])=>`<optgroup label="${esc(label)}">${TECHNIQUES.filter(t=>t.cat===c).map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</optgroup>`).join('');
function degreeLabel(n){return n===null?'graus não informados':`${n} ${n===1?'grau':'graus'}`;}
function beltBar(belt,degrees,big=false){const b=BELTS[belt]||BELTS.branca;return `<div class="belt ${big?'big':''}" style="--belt:${b.color};--bar:${b.bar}" role="img" aria-label="Faixa ${esc(b.label)}, ${esc(degreeLabel(degrees))}"><span class="belt-bar">${Array.from({length:b.maxDegrees},(_,i)=>`<i class="${i<degrees?'on':''}"></i>`).join('')}</span></div>`;}
function syncProfileBelt(){if(state.belt.promotions.length){const c=currentBelt(state.belt,state.profile.belt);if(c.degreeSince&&Object.hasOwn(BELTS,c.belt))state.profile.belt=c.belt;}}
function monthGoalHtml(){const goal=state.belt.monthlyGoal,ms=monthSessions(state.history);return goal?`<div class="row between" style="margin-top:12px"><span class="small muted">Meta do mês</span><strong class="small">${ms}/${goal} treinos</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100,Math.round(100*ms/goal))}%"></div></div>`:'';}
function beltCard(){const b=beltStats(state.belt,state.history,state.profile.belt);return section('Sua faixa',`${beltBar(b.belt,b.degrees)}<div class="row between wrap" style="margin-top:12px;align-items:flex-start"><div><strong>${esc(b.info.label)} · ${esc(degreeLabel(b.degrees))}</strong><p class="small muted" style="margin:3px 0 0">${b.degreeSince?`${formatDuration(b.daysSinceDegree)} desde a última graduação · ${b.sessionsSinceDegree} ${b.sessionsSinceDegree===1?'treino':'treinos'}`:'Registre sua última graduação para acompanhar o tempo de faixa.'}</p></div><button class="btn secondary small-btn" data-action="navigate" data-to="faixa">Abrir →</button></div>${monthGoalHtml()}`);}
function techRow(t){const st=techniqueStatus(state.techniques,t.id),focus=state.techniques[t.id]?.focus;return `<div class="exercise"><div class="exicon tech-icon">${TECH_ICON[t.cat]||'◈'}</div><div class="exbody"><h3>${esc(t.name)}</h3><p>${esc(TECH_CATEGORIES[t.cat])} · ${esc(t.from)}${t.gi==='kimono'?' · Kimono':''}</p><div class="row wrap" style="gap:7px"><span class="badge st-${st}">${esc(TECH_STATUS[st])}</span>${focus?'<span class="badge orange">Foco</span>':''}<button class="linklike" data-action="techView" data-id="${t.id}">Abrir →</button></div></div></div>`;}
function focusCard(){const s=techniqueSummary(state.techniques);return section('Técnicas em foco',s.focus.length?s.focus.map(techRow).join(''):`<p class="small muted">Escolha até 5 técnicas para focar nas próximas aulas. Abra uma técnica na Biblioteca e toque em “Colocar em foco”.</p><p class="small"><strong>${s.counts[3]}</strong> funcionam no rola · <strong>${s.counts[2]}</strong> drilando · <strong>${s.counts[1]}</strong> vistas em aula</p><button class="btn secondary small-btn" data-action="openLib">Abrir biblioteca de técnicas →</button>`);}
function libToggle(){return `<button class="btn ghost small-btn" style="margin:-6px 0 12px" data-action="navigate" data-to="fotos">📷 Lista de fotos para tirar · ${photoCount().done}/${photoCount().total} →</button><div class="seg" role="group" aria-label="Tipo de biblioteca"><button aria-pressed="${libMode==='tecnicas'}" class="seg-btn ${libMode==='tecnicas'?'on':''}" data-action="libMode" data-mode="tecnicas">Técnicas</button><button aria-pressed="${libMode==='mapa'}" class="seg-btn ${libMode==='mapa'?'on':''}" data-action="libMode" data-mode="mapa">Mapa de jogo</button><button aria-pressed="${libMode==='exercicios'}" class="seg-btn ${libMode==='exercicios'?'on':''}" data-action="libMode" data-mode="exercicios">Exercícios</button></div>`;}
function renderTechList(){const found=filterTechniques({q:techQuery,cat:techCat,status:techStatusFilter,level:techLevel,gi:techGi},state.techniques);return `<div class="row between"><span class="small muted">${found.length} ${found.length===1?'técnica':'técnicas'}</span><span class="badge gray">Catálogo próprio</span></div>${found.map(techRow).join('')||'<div class="empty">Nenhuma técnica corresponde ao filtro.</div>'}`;}
function techniqueReviewCard(queue=techniqueReviewQueue(state.techniques,state.history,isoLocalDate())){if(!queue.length)return section('Revisão de técnicas', '<p class="small muted">Sem revisão atrasada nas técnicas que você marcou ou registrou. Use o diário e o mapa de jogo para orientar seu estudo.</p>');return section('Revisão de técnicas',`<p class="small muted">${queue.length} ${queue.length===1?'técnica sem revisão recente':'técnicas sem revisão recente'}. Sugestão organizacional: 7 dias; não é avaliação de domínio. Estude com orientação do professor.</p>${queue.slice(0,5).map(q=>`<div class="rank"><div><button class="linklike" data-action="techView" data-id="${q.technique.id}">${esc(q.technique.name)} →</button>${q.focus?' <span class="badge">Em foco</span>':''}<div class="tiny muted">${q.last?'Último registro de prática/estudo: '+fmtDate(q.last):'Sem prática ou estudo datado no app'}</div></div><button class="btn secondary small-btn" aria-label="Estudei hoje: ${esc(q.technique.name)}" data-action="techReviewed" data-id="${q.technique.id}">Estudei hoje</button></div>`).join('')}${queue.length>5?`<p class="tiny muted">Mostrando 5 prioridades. As demais entram conforme você registra estudos.</p>`:''}`);}

function studyPathsCard(){return `<details class="more" id="tech-paths" ${studyPathsOpen?'open':''}><summary>Roteiros de estudo · ${STUDY_PATHS.length}</summary><p class="small muted">Sugestões de leitura e conversa com o professor. Não são treino prescrito, avaliação de domínio, graduação ou sequência obrigatória. Nenhuma ficha aberta altera o diário ou XP.</p>${STUDY_PATHS.map(path=>`<details class="more study-path" data-study-path-id="${esc(path.id)}" ${openedStudyPaths.has(path.id)?'open':''}><summary>${esc(path.title)} · ${path.ids.length} fichas</summary><p class="small">${esc(path.intro)}</p><ol class="study-path-list">${studyPathTechniques(path).map(t=>`<li><button class="linklike" data-action="techView" data-id="${esc(t.id)}" data-study-path="${esc(path.id)}">Abrir ficha: ${esc(t.name)} →</button></li>`).join('')}</ol><p class="small"><strong>Perguntas para levar à aula</strong></p><ul class="study-path-questions">${path.questions.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></details>`).join('')}</details>`;}

function glossaryCard(){const aliases=TECHNIQUES.filter(t=>aliasesFor(t.id).length);return `<details class="more" style="margin:0 0 15px" id="tech-glossary"><summary>Vocabulário de busca · português e inglês (${aliases.length} fichas)</summary><p class="small muted">Termos de pesquisa e variantes de nomes, agrupados por categoria. Não garantem equivalência de execução nem legalidade. As fichas também têm fontes externas de consulta.</p>${Object.entries(TECH_CATEGORIES).map(([cat,label])=>{const list=aliases.filter(t=>t.cat===cat);return list.length?`<details class="more" data-glossary-category="${cat}"><summary>${esc(label)} (${list.length})</summary>${list.map(t=>`<div class="rank"><button class="linklike" data-action="techView" data-id="${t.id}">${esc(t.name)} →</button><span class="tiny muted">${aliasesFor(t.id).map(esc).join(' · ')}</span></div>`).join('')}</details>`:'';}).join('')}</details>`;}
function studySourcesHtml(t){const refs=techniqueSources(t.id);const note=t.id==='f-chave-pe'?'A partir de 1º de janeiro de 2027, a CBJJ/IBJJF proíbe a chave de pé reta em juvenis (16–17, qualquer faixa) e na branca (Adulto a Master 8). Consulte o regulamento para as demais categorias.':t.id==='q-puxada'?'Puxar sentado não é saltar na guarda. A partir de 1º de janeiro de 2027, saltar para a guarda fechada passa a desclassificar nas categorias até 15 anos e nas faixas brancas. Consulte o regulamento.':'';return `${note?`<div class="note warn" id="tech-rule-note"><strong>Regras de 2027:</strong> ${esc(note)} <a href="https://cbjj.com.br/mudancas-de-regras-2027" target="_blank" rel="noopener noreferrer">Consultar mudanças em português ↗</a></div>`:''}<details class="more" id="tech-references" style="margin-top:12px"><summary>Fontes para estudo (${refs.length})</summary><p class="small muted">Referências de nomenclatura, contextos e variações; não certificam os pontos-chave desta ficha. Links precisam de internet, e alguns catálogos podem exigir pagamento. Valide a prática com o professor.</p>${refs.map(r=>`<div class="rank"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)} ↗</a><span class="tiny muted">${esc(r.kind)}</span></div>`).join('')}</details>`;}

function techExtraLabel(){const labels=[];if(techLevel!=='todos')labels.push(TECH_LEVELS[techLevel]);if(techGi!=='todos')labels.push(techGi==='kimono'?'Depende do kimono':'Kimono e sem kimono');return 'Filtros de estudo'+(labels.length?' · '+labels.join(' · '):'');}
function techExtraFiltersHtml(){return `<details class="more" id="tech-extra-filters" ${techExtraOpen?'open':''}><summary id="tech-extra-summary">${esc(techExtraLabel())}</summary><div class="form-grid"><div class="field"><label for="tech-level">Nível sugerido da ficha</label><select id="tech-level"><option value="todos" ${techLevel==='todos'?'selected':''}>Todos</option>${options(TECH_LEVELS,String(techLevel))}</select></div><div class="field"><label for="tech-gi">Indicação de modalidade/pegada</label><select id="tech-gi">${options({todos:'Todas',ambos:'Kimono e sem kimono',kimono:'Depende do kimono'},techGi)}</select></div></div><p class="small muted">São metadados das fichas, não avaliação de domínio, indicação de movimento permitido ou garantia de que a mesma pegada funcione sem kimono. Confirme com o professor e regulamento. Filtra somente a lista de fichas abaixo, não roteiros, revisão ou vocabulário.</p></details><button type="button" class="linklike" data-action="techClearFilters">Limpar busca e filtros</button>`;}
function refreshTechFilters(){const l=document.getElementById('tech-list');if(l)l.innerHTML=renderTechList();const summary=document.getElementById('tech-extra-summary');if(summary)summary.textContent=techExtraLabel();}

function renderTechniques(){const s=techniqueSummary(state.techniques),queue=techniqueReviewQueue(state.techniques,state.history,isoLocalDate()),studyOpen=document.getElementById('tech-study')?.open;return `${header('Biblioteca de técnicas','Seu <span>mapa do tatame.</span>','Busque em português ou inglês e acompanhe seu domínio. Aprenda e revise as técnicas com o professor.')}${libToggle()}
 <section class="card"><div class="form-grid"><div class="field"><label for="tech-search">Buscar técnica</label><input id="tech-search" type="search" placeholder="Ex.: meia-guarda, armbar" value="${esc(techQuery)}" autocomplete="off"></div><div class="field"><label for="tech-cat">Categoria</label><select id="tech-cat"><option value="todas">Todas</option>${options(TECH_CATEGORIES,techCat)}</select></div><div class="field"><label for="tech-status">Mostrar</label><select id="tech-status">${options({todos:'Todas',foco:'Só em foco',3:TECH_STATUS[3],2:TECH_STATUS[2],1:TECH_STATUS[1],0:TECH_STATUS[0]},String(techStatusFilter))}</select></div></div>
 ${techExtraFiltersHtml()}<div class="row wrap" style="gap:8px;margin:12px 0"><a class="btn secondary small-btn" href="./flashcards.html">Cartões de vocabulário · 115 →</a><a class="btn secondary small-btn" href="./regras.html">Regras e placar de treino →</a></div><details class="more tech-study" id="tech-study" ${studyOpen?'open':''}><summary>Revisão e domínio · ${queue.length} ${queue.length===1?'pendência':'pendências'}</summary><div class="tech-study-grid">${[3,2,1,0].map(k=>`<div class="stat"><div class="kpi">${s.counts[k]}</div><div class="kpi-label">${esc(TECH_STATUS[k])}</div></div>`).join('')}</div><div class="tech-study-review">${techniqueReviewCard(queue)}</div></details>
 ${studyPathsCard()}${glossaryCard()}<div class="divider"></div><div id="tech-list">${renderTechList()}</div></section>`;}
function renderTechDetail(t){const st=techniqueStatus(state.techniques,t.id),cur=state.techniques[t.id]||{},h=techniqueHistory(state.history,t.id),def=DEFENSE[t.id]?TECH_BY_ID[DEFENSE[t.id]]:null;
 return `<button class="back" data-action="techBack">← Voltar</button>${header(TECH_CATEGORIES[t.cat],esc(t.name),`${esc(t.from)} · ${esc(TECH_LEVELS[t.level])} · ${esc(TECH_GI[t.gi])}`)}${aliasesFor(t.id).length?`<p class="small muted">Termos de busca (podem variar por academia): ${aliasesFor(t.id).map(esc).join(' · ')}</p>`:''}
 <div class="grid"><div class="span-7">${section('Pontos-chave',`${techTopMedia(t)||techniqueDiagram(t.id)}<ol style="padding-left:22px;margin-top:4px">${t.points.map(x=>`<li style="margin:10px 0">${esc(x)}</li>`).join('')}</ol>${t.cat==='finalizacao'?'<div class="note warn"><strong>Segurança:</strong> aplique devagar e solte no primeiro tapinha. Treine com parceiro e com o professor por perto.</div>':''}${def?`<div class="note" style="margin-top:12px">Se você sofre muito esta finalização, estude também: <button class="linklike" data-action="techView" data-id="${def.id}">${esc(def.name)} →</button></div>`:''}${mapInfo(t)}${studySourcesHtml(t)}<div class="row wrap" style="margin-top:15px"><a class="btn secondary" href="${videoSearchUrl(t)}" target="_blank" rel="noopener noreferrer">Ver vídeos no YouTube ↗</a></div><p class="tiny muted" style="margin-top:8px">Abre uma busca no YouTube. Prefira vídeos de professores reconhecidos e confira com a sua academia. O rótulo kimono/sem kimono não garante que a mesma pegada seja aplicável; adapte apenas com o professor. Nível de estudo não significa que um movimento seja permitido em competição; consulte <a href="https://ibjjf.com/books-videos" target="_blank" rel="noopener noreferrer">regras oficiais e movimentos proibidos da IBJJF</a> para idade, faixa e modalidade. Em português: <a href="https://cbjj.com.br/books-videos" target="_blank" rel="noopener noreferrer">Livros e vídeos CBJJ</a>.</p>`)}</div>
 <div class="span-5">${techPhotoCard(t)}<div style="height:15px"></div>${section('Seu domínio',`<div class="status-list">${[0,1,2,3].map(k=>`<button class="status-btn ${st===k?'on':''}" data-action="techSetStatus" data-id="${t.id}" data-status="${k}" aria-pressed="${st===k}"><span class="badge st-${k}">${k}</span> ${esc(TECH_STATUS[k])}</button>`).join('')}</div><button class="btn ${cur.focus?'ghost':'secondary'}" style="width:100%;margin-top:12px" data-action="techFocus" data-id="${t.id}">${cur.focus?'Tirar do foco':'Colocar em foco'}</button>${cur.updated?`<p class="tiny muted" style="margin-top:8px">Atualizado em ${fmtDate(cur.updated)}</p>`:''}<div class="divider"></div><div class="stack small"><div class="row between"><span class="muted">Treinada em aula (diário)</span><strong>${h.worked}×</strong></div>${t.cat==='finalizacao'?`<div class="row between"><span class="muted">Você aplicou</span><strong>${h.given}×</strong></div><div class="row between"><span class="muted">Você sofreu</span><strong>${h.taken}×</strong></div>`:''}</div>`)}
 <section class="card" style="margin-top:15px"><h2 class="section-title">Suas anotações</h2><form id="tech-note-form" data-id="${t.id}" class="stack"><div class="field"><label for="tech-note">Detalhes que o professor corrigiu, ajustes que funcionaram</label><textarea id="tech-note" name="note" maxlength="500" placeholder="Ex.: manter o joelho colado; pegada na manga antes de girar.">${esc(cur.note||'')}</textarea></div><button class="btn" type="submit">Salvar anotação</button></form></section></div></div>`;}
function chipsHtml(k){return diaryDraft[k].map((id,i)=>`<button type="button" class="chip removable" data-action="pickRemove" data-picker="${k}" data-index="${i}" aria-label="Remover ${esc(techName(id))}">${esc(techName(id))} ✕</button>`).join('')||'<span class="tiny muted">Nenhuma adicionada.</span>';}
function refreshChips(k){const el=document.getElementById('chips-'+k);if(el)el.innerHTML=chipsHtml(k);}
function pickerHtml(k,label,opts){return `<div class="field"><label for="pick-${k}">${label}</label><div class="row" style="gap:8px"><select id="pick-${k}" style="flex:1;min-width:0">${opts}</select><button type="button" class="btn secondary small-btn" data-action="pickAdd" data-picker="${k}">+ Adicionar</button></div><div class="pill-row" id="chips-${k}" style="margin-top:8px">${chipsHtml(k)}</div></div>`;}
function diaryTechFields(ed=null){const n=k=>knownCount(ed,k)?ed[k]:'',tr=ed?.trouble||[];return `<div class="field"><label for="bjj-kind">Tipo de aula (opcional)</label><select id="bjj-kind" name="kind">${options({'':'Não informado',...SESSION_KINDS},ed?.kind||'')}</select></div>
 <div class="form-grid three"><div class="field"><label for="bjj-sweeps">Raspagens (opcional)</label><input id="bjj-sweeps" name="sweeps" type="number" min="0" max="50" value="${n('sweeps')}"></div><div class="field"><label for="bjj-passes">Passagens (opcional)</label><input id="bjj-passes" name="passes" type="number" min="0" max="50" value="${n('passes')}"></div><div class="field"><label for="bjj-takedowns">Quedas (opcional)</label><input id="bjj-takedowns" name="takedowns" type="number" min="0" max="50" value="${n('takedowns')}"></div></div><p class="tiny muted">Deixe em branco o que não anotou; 0 significa que você realmente registrou zero.</p>
 ${pickerHtml('given','Finalizações que você aplicou nos rolas',SUB_OPTIONS)}${pickerHtml('taken','Finalizações que você sofreu',SUB_OPTIONS)}<div class="field"><label for="bjj-submissions">Você registrou todas as finalizações destas rolas?</label><select id="bjj-submissions" name="submissionsRecorded"><option value="" ${ed&&ed.submissionsRecorded===undefined?'selected':''}>Não informado (registro anterior)</option><option value="0" ${!ed||ed.submissionsRecorded===false?'selected':''}>Não registrei tudo / parcial</option><option value="1" ${ed?.submissionsRecorded===true?'selected':''}>Registrei todas, inclusive zero</option></select><p class="tiny muted">Só esta última opção entra na média por rola, se houver rolas. Os registros anteriores não são reclassificados.</p></div>${pickerHtml('worked','Técnicas ensinadas ou drilladas na aula',ALL_TECH_OPTIONS)}
 ${partnerFields()}<fieldset class="field plain"><legend>Onde você mais sofreu hoje?</legend><div class="pill-row">${Object.entries(TROUBLE_SPOTS).map(([k,v])=>`<label class="check-chip"><input type="checkbox" name="trouble" value="${k}" ${tr.includes(k)?'checked':''}><span>${esc(v.label)}</span></label>`).join('')}</div></fieldset>`;}
function bjjTechSection(){const st=bjjStats(state.history,30),ts=techniqueSummary(state.techniques);
 const list=(arr,empty,fn)=>arr.length?arr.map(fn).join(''):`<div class="empty small">${empty}</div>`;
 return `<div class="span-12">${section('Jiu-jitsu técnico · 30 dias',`<div class="grid"><div class="span-3"><div class="stat"><div class="kpi">${st.given}</div><div class="kpi-label">Finalizações aplicadas anotadas</div></div></div><div class="span-3"><div class="stat"><div class="kpi">${st.taken}</div><div class="kpi-label">Finalizações sofridas anotadas</div></div></div><div class="span-3"><div class="stat"><div class="kpi">${st.measurements.sweeps.total??'—'}</div><div class="kpi-label">Raspagens · ${st.measurements.sweeps.n}/${st.measurements.sweeps.population} aulas</div></div></div><div class="span-3"><div class="stat"><div class="kpi">${st.measurements.passes.total??'—'}</div><div class="kpi-label">Passagens · ${st.measurements.passes.n}/${st.measurements.passes.population} aulas</div></div></div></div>${st.roundsTracked?`<p class="small muted" style="margin-top:12px">Média de ${(st.trackedGiven/st.roundsTracked).toFixed(1).replace('.',',')} finalizações aplicadas e ${(st.trackedTaken/st.roundsTracked).toFixed(1).replace('.',',')} sofridas por rola · amostra: ${st.roundsTracked} rolas em ${st.sessionsTracked} aula(s) explicitamente registradas por inteiro.</p>`:'<p class="small muted" style="margin-top:12px">Sem média: nenhuma aula com rolas foi explicitamente registrada por inteiro.</p>'}<p class="tiny muted">Os números acima usam campos preenchidos; — indica ausência de medida, e valores antigos não foram reclassificados. ${st.legacyUnknown} aula(s) legadas sem indicação e ${st.incompleteSessions} parciais/não informadas não entram na amostra.</p>`)}</div>
 <div class="span-4">${section('O que funciona para você',list(st.topGiven,'Registre as finalizações no diário.',x=>`<div class="row between rank"><span>${esc(techName(x.id))}</span><strong>${x.n}×</strong></div>`))}</div>
 <div class="span-4">${section('O que mais te pega',list(st.topTaken,'Nenhuma finalização sofrida registrada.',x=>{const d=Object.hasOwn(DEFENSE,x.id)?DEFENSE[x.id]:null;return `<div class="rank"><div class="row between"><span>${esc(techName(x.id))}</span><strong>${x.n}×</strong></div>${d?`<button class="linklike" data-action="techView" data-id="${d}">Estudar: ${esc(TECH_BY_ID[d].name)} →</button>`:''}</div>`;}))}</div>
 <div class="span-4">${section('Onde você mais sofre',list(st.trouble,'Marque no diário onde você sofreu.',x=>{const t=TROUBLE_SPOTS[x.id];return `<div class="rank"><div class="row between"><span>${esc(t?.label||x.id)}</span><strong>${x.n}×</strong></div>${t?.study?`<button class="linklike" data-action="techView" data-id="${t.study}">Estudar: ${esc(TECH_BY_ID[t.study].name)} →</button>`:t?`<button class="linklike" data-action="navigate" data-to="plano">Ver plano físico →</button>`:''}</div>`;}))}</div>
 <div class="span-6">${section('Domínio técnico',`<p><strong>${ts.counts[3]}</strong> de ${ts.total} técnicas funcionam no rola · <strong>${ts.counts[2]}</strong> drilando</p><div class="progress-track"><div class="progress-fill" style="width:${Math.round(100*ts.counts[3]/ts.total)}%"></div></div><button class="btn secondary small-btn" style="margin-top:12px" data-action="openLib">Abrir biblioteca →</button>`)}</div>
 <div class="span-6">${beltCard()}</div>`;}
function renderBelt(){const b=beltStats(state.belt,state.history,state.profile.belt),promos=sortedPromotions(state.belt).reverse(),next=b.nextBelt?BELTS[b.nextBelt]:null,goals=state.belt.goals;
 const ibjjf=b.belt==='branca'?'<p class="small muted">A IBJJF não exige tempo mínimo na faixa branca. A graduação depende do seu professor.</p>':b.minMonths&&next?(b.beltSince?`<div class="row between" style="margin-top:6px"><span class="small muted">Referência geral até a ${esc(next.label.toLowerCase())}: ${b.minMonths>=12&&b.minMonths%12===0?b.minMonths/12+' '+(b.minMonths===12?'ano':'anos'):b.minMonths+' meses'}</span><strong class="small">${Math.round(b.minProgress*100)}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.round(b.minProgress*100)}%"></div></div><p class="tiny muted">Comparação pela data pessoal informada; não é cálculo de elegibilidade IBJJF. O prazo oficial conta do registro da faixa na federação, com exceções. Quem decide a graduação é o professor.</p>`:'<p class="small muted">Registre a data em que recebeu esta faixa para acompanhar seu tempo pessoal. A data de registro na IBJJF pode ser diferente.</p>'):'';
 return `${header('Graduação','Sua <span>jornada de faixa.</span>','Faixa, graus, tempo e treinos desde a última graduação. Quem gradua é o seu professor; aqui você acompanha.')}
 <div class="grid"><div class="span-7"><section class="card">${beltBar(b.belt,b.degrees,true)}<h2 class="card-title" style="margin-top:14px">${esc(b.info.label)} · ${esc(degreeLabel(b.degrees))}</h2><div class="stack small" style="margin-top:10px"><div class="row between"><span class="muted">Nesta faixa há</span><strong>${formatDuration(b.daysInBelt)}</strong></div><div class="row between"><span class="muted">Desde a última graduação</span><strong>${formatDuration(b.daysSinceDegree)}</strong></div><div class="row between"><span class="muted">Treinos desde a última graduação</span><strong>${b.sessionsSinceDegree??'—'}</strong></div><div class="row between"><span class="muted">Horas de tatame desde a última graduação</span><strong>${b.hoursSinceDegree===null?'—':b.hoursSinceDegree+' h'}</strong></div><div class="row between"><span class="muted">Treinos nesta faixa</span><strong>${b.sessionsInBelt??'—'}</strong></div>${b.beltSince===null?`<div class="row between"><span class="muted">Total BJJ registrado até hoje</span><strong>${b.sessionsAll}</strong></div>`:''}</div><div class="divider"></div>${ibjjf}${b.futurePromotions?`<p class="note warn">${b.futurePromotions} graduação(ões) com data futura não entram no cálculo de hoje. Confira o histórico abaixo.</p>`:''}</section></div>
 <div class="span-5"><section class="card"><h2 class="section-title">Registrar graduação</h2><p class="small muted">Registre cada grau e cada faixa nova. Comece pela sua graduação atual, com a data aproximada.</p><form id="promo-form" class="stack"><div class="form-grid"><div class="field"><label for="promo-date">Data</label><input id="promo-date" name="date" type="date" value="${isoLocalDate()}" max="${isoLocalDate()}" required></div><div class="field"><label for="promo-belt">Faixa</label><select id="promo-belt" name="belt">${options(Object.fromEntries(Object.entries(BELTS).map(([k,v])=>[k,v.label])),b.belt)}</select></div><div class="field"><label for="promo-degrees">Graus</label><select id="promo-degrees" name="degrees">${[0,1,2,3,4,5,6].map(n=>`<option value="${n}" ${n===(b.degrees===null?0:Math.min(b.degrees+1,BELTS[b.belt].maxDegrees))?'selected':''}>${n}</option>`).join('')}</select></div><div class="field"><label for="promo-note">Observação</label><input id="promo-note" name="note" maxlength="200" placeholder="Ex.: graduado pelo prof. ..."></div></div><button class="btn" type="submit">Salvar graduação</button></form></section></div>
 <div class="span-12">${section('Histórico de graduações',promos.length?promos.map(p=>`<div class="history-item"><div style="width:72px;flex:none">${beltBar(p.belt,p.degrees)}</div><div class="meta"><h4>${esc(BELTS[p.belt].label)} · ${p.degrees} ${p.degrees===1?'grau':'graus'}</h4><p>${fmtDate(p.date)} de ${p.date.slice(0,4)}${p.date>isoLocalDate()?' · Data futura (fora do cálculo atual)':''}${p.note?' · '+esc(p.note):''}</p></div><button class="linklike" data-action="promoDelete" data-id="${esc(p.id)}" aria-label="Apagar registro">Apagar</button></div>`).join(''):'<div class="empty">Nenhuma graduação registrada ainda.</div>')}</div>
 <div class="span-7">${section('Metas técnicas',`<p class="small muted">Metas que você combinou com o professor ou definiu para a próxima graduação.</p>${goals.length?goals.map(g=>`<div class="goal ${g.done?'done':''}"><label class="toggle-line" style="margin:0;flex:1"><input type="checkbox" data-action="goalToggle" data-id="${esc(g.id)}" ${g.done?'checked':''}> <span>${esc(g.text)}</span></label><button class="linklike" data-action="goalDelete" data-id="${esc(g.id)}" aria-label="Apagar meta">✕</button></div>`).join(''):'<div class="empty small">Nenhuma meta ainda.</div>'}<form id="goal-form" class="row" style="margin-top:12px;gap:8px"><input class="inline-input" name="text" maxlength="120" placeholder="Ex.: fugir da montada contra faixas azuis" required><button class="btn small-btn" type="submit">Adicionar</button></form>`)}</div>
 <div class="span-5">${section('Frequência mensal',`<form id="monthly-form" class="stack"><div class="field"><label for="monthly-goal">Meta de treinos de BJJ por mês</label><select id="monthly-goal" name="goal">${[0,4,8,12,16,20,24].map(n=>`<option value="${n}" ${n===state.belt.monthlyGoal?'selected':''}>${n?n+' treinos':'Sem meta'}</option>`).join('')}</select></div><button class="btn secondary small-btn" type="submit">Salvar meta</button></form>${monthGoalHtml()}`)}</div></div>
 <p class="small muted" style="margin-top:16px">Fonte: <a href="https://ibjjf.com/graduation-system" target="_blank" rel="noopener noreferrer">Sistema Geral de Graduação da IBJJF</a>, versão nov/2026, arts. 3.1.3 e 3.2. Referências gerais para adultos e masters; há exceções por histórico juvenil e títulos mundiais adultos. O app não verifica registro federativo nem determina promoção. Cada academia e federação pode ter critérios próprios. <a href="https://cbjj.com.br/graduation-system" target="_blank" rel="noopener noreferrer">Fonte em português (CBJJ)</a>.</p>`;}

function renderEditPhysical(){const s=state.history.find(x=>x.id===editingId&&x.type!=='bjj');if(!s){editingId=null;return renderProgress();}
 return `<button class="back" data-action="cancelEdit">← Voltar</button>${header('Editar registro','Treino <span>físico.</span>',esc(s.title||'Treino'))}<section class="card" style="max-width:560px"><form id="phys-edit-form" class="stack"><div class="form-grid"><div class="field"><label for="pe-date">Data</label><input id="pe-date" name="date" type="date" value="${esc(s.date)}" max="${isoLocalDate()}" required></div><div class="field"><label for="pe-duration">Duração em minutos</label><input id="pe-duration" name="duration" type="number" min="1" max="300" value="${Number(s.duration)||30}" required></div><div class="field"><label for="pe-rpe">Esforço (opcional)</label><select id="pe-rpe" name="rpe">${effortOptions(s.rpe)}</select></div></div><div class="field"><label for="pe-note">Anotações</label><textarea id="pe-note" name="note" maxlength="1000">${esc(s.note||'')}</textarea></div><p class="tiny muted">Os exercícios e séries registrados na sessão são mantidos.</p><button class="btn" type="submit">Salvar alterações</button><button type="button" class="btn ghost" data-action="cancelEdit">Cancelar</button></form></section>`;}
function backupInfo(){try{return localStorage.getItem(BACKUP_KEY);}catch{return null;}}
function markBackup(summary,sourceRaw,emergency){if(emergency||storageConflict||memoryOnly)return;try{if(localStorage.getItem(STORAGE_KEY)!==sourceRaw||pendingRestore())return;localStorage.setItem(BACKUP_KEY,isoLocalDate());localStorage.setItem(BACKUP_SUMMARY_KEY,JSON.stringify({...summary,date:isoLocalDate()}));}catch{}}
function backupSummary(){try{const s=JSON.parse(localStorage.getItem(BACKUP_SUMMARY_KEY));return s&&s.date===backupInfo()&&Number.isInteger(s.treinos)&&s.treinos>=0&&Number.isInteger(s.fotos)&&s.fotos>=0?s:null;}catch{return null;}}
function backupSummaryText(s){return `${s.treinos} ${s.treinos===1?'treino':'treinos'} · ${s.fotos} ${s.fotos===1?'foto':'fotos'}`;}
function backupDue(){if(!state.history.length&&!state.plan&&!Object.keys(userMedia).length&&!Object.keys(state.techniques||{}).length)return false;const last=backupInfo();if(!last)return true;return (new Date(isoLocalDate()+'T12:00:00')-new Date(last+'T12:00:00'))/864e5>=7;}
function backupNote(){if(storageReadOnly)return '<div class="span-12"><div class="note alert"><strong>Proteção ativada:</strong> os registros locais anteriores não puderam ser validados. Nenhum dado será sobrescrito. Abra Ajustes e restaure seu backup JSON.</div></div>';if(!backupDue())return '';const last=backupInfo();return `<div class="span-12"><div class="note warn backup-note"><div><strong>${last?`Último backup em ${fmtDate(last)}.`:'Você ainda não fez backup.'}</strong> Seus treinos ficam só neste celular: se limpar os dados do navegador ou trocar de aparelho, perde tudo.</div><button class="btn small-btn" data-action="shareBackup">Fazer backup agora</button></div></div>`;}
function canEditPhoto(){if(restoreLock||pendingRestore()){notify('Restauração pendente: não altere fotos.');return false;}try{if(storageConflict||localStorage.getItem(STORAGE_KEY)!==lastRaw){storageConflict=true;notify('Outra aba alterou os dados. Reabra uma única aba antes de alterar fotos.');return false;}}catch{notify('Não foi possível conferir o armazenamento. Foto não alterada.');return false;}return true;}
function inspectBackupState(){if(restoreLock||pendingRestore())throw Error('Restauração pendente');try{if(localStorage.getItem(STORAGE_KEY)!==lastRaw)storageConflict=true;}catch{memoryOnly=true;}}
async function backupJson(){if(storageReadOnly)throw new Error('Dados locais inválidos: não substitua seu backup anterior.');inspectBackupState();const sourceRaw=lastRaw,snapshot=JSON.parse(JSON.stringify({...state,workout:null}));if(!validateImport(snapshot))throw new Error('Dados incompatíveis com restauração.');const media=await exportMedia();inspectBackupState();if(!validMedia(media))throw new Error('Fotos incompatíveis: backup não gerado.');const json=JSON.stringify({...snapshot,media});if(new Blob([json]).size>80_000_000)throw new Error('Backup excede 80 MB e não poderia ser restaurado.');return {json,sourceRaw,emergency:storageConflict||memoryOnly||sourceRaw!==lastRaw,summary:{treinos:snapshot.history.length,fotos:Object.values(media).flat().filter(Boolean).length}};}
function downloadRawRecovery(){
 if(!storageReadOnly||typeof recoveryRaw!=='string')return;
 if(!confirm('Baixar o texto bruto de recuperação capturado ao abrir? Contém dados privados, não inclui fotos e não é backup validado ou restaurável automaticamente. Nenhum dado será alterado.'))return;
 try{const bytes=rawRecoveryBytes(recoveryRaw);download('bjj-evolucao-recuperacao-bruta-nao-restaurar-'+isoLocalDate()+'.txt',bytes,'text/plain;charset=utf-8');notify('Cópia bruta solicitada. Confira Downloads; não é backup completo nem arquivo validado.');}
 catch{notify('Não foi possível baixar o texto bruto sem perda. Dados originais preservados; não limpe o navegador.');}
}


function exportRecordsOnly(){
 try{
  if(storageReadOnly)throw Error('Registros locais anteriores inválidos; não substitua a cópia anterior.');
  inspectBackupState();
  const copy=recordsOnlyCopy(state),emergency=storageConflict||memoryOnly;
  const caution=emergency?' Esta cópia vem da memória desta aba e pode não refletir outra aba ou o armazenamento indisponível.':'';
  if(!confirm('Baixar cópia somente dos registros (sem fotos)? '+copy.trainingCount+' treino(s). Não inclui fotos, sessão física em andamento nem rascunho; não é backup completo. Ao restaurar, as fotos atuais ficam no aparelho, mas em outro dispositivo este arquivo não recupera fotos.'+caution))return;
  const name='bjj-evolucao-registros-sem-fotos'+(emergency?'-emergencia':'')+'-'+isoLocalDate()+'.json';
  download(name,copy.json,'application/json');notify('Cópia somente registros solicitada · '+copy.trainingCount+' treino(s). Confira Downloads; não é backup completo.');
 }catch{notify('Não foi possível gerar a cópia somente registros. Preserve as cópias anteriores.');}
}

function backupFailed(){notify('Backup completo não gerado. Preserve a cópia anterior. Se necessário, use a cópia somente registros, sem fotos.');}
function backupName(emergency){return `bjj-evolucao-${emergency?'emergencia':'backup'}-${isoLocalDate()}.json`;}
async function shareBackup(){let result;try{result=await backupJson();}catch{backupFailed();return;}const {json,summary,sourceRaw,emergency}=result,name=backupName(emergency);
 try{const file=new File([json],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Backup BJJ Evolução',text:'Backup do app BJJ Evolução. Para restaurar: Ajustes → Restaurar backup.'});markBackup(summary,sourceRaw,emergency);notify(`${emergency?'Cópia de emergência compartilhada':'Compartilhamento concluído'} · ${backupSummaryText(summary)}. Confira o destino.`);render();return;}}catch(err){if(err&&err.name==='AbortError'){notify('Envio cancelado. O backup não foi feito.');return;}}
 try{download(name,json,'application/json');markBackup(summary,sourceRaw,emergency);notify(`${emergency?'Backup de emergência':'Backup'} gerado · ${backupSummaryText(summary)}. Confira Downloads.`);render();}catch{backupFailed();}}

function restoredState(data){customDraft=null;const copy={...data};delete copy.media;const restored={...freshState(),...copy,profile:{...DEFAULT_PROFILE,...copy.profile},reminders:normalizeReminders(copy.reminders),belt:normalizeBelt(copy.belt),techniques:copy.techniques||{},gameplan:copy.gameplan||{},injuries:copy.injuries||[],plan:copy.plan||null,planHistory:copy.planHistory||[],workout:null,history:withIds(copy.history)};return restored;}
function clearRestoreFlag(id){if(pendingRestore()===id)localStorage.removeItem(RESTORE_KEY);}
async function recoverRestore(){
 const id=pendingRestore();if(!id||restoreBusy)return;
 restoreLock=true;restoreBusy=true;restoreConflict=false;render();
 try{
   const j=await stagedRestore(id);
   if(!j){clearRestoreFlag(id);restoreLock=false;notify('Nenhuma restauração pendente.');}
   else {
     const raw=localStorage.getItem(STORAGE_KEY);
     if(raw!==j.targetRaw&&raw!==j.previousRaw){restoreConflict=true;throw Error('Registros mudaram em outra aba');}
     if(raw===j.targetRaw){const n=await settleRestore(id,true);clearRestoreFlag(id);restoreLock=false;storageReadOnly=false;memoryOnly=false;lastSaveError='';state=load();notify(`Backup restaurado, com ${n} itens de fotos.`);}
     else {await settleRestore(id,false);clearRestoreFlag(id);restoreLock=false;notify('Restauração interrompida antes de gravar. Registros e fotos anteriores preservados.');}
   }
 }catch{notify(restoreConflict?'Os registros atuais mudaram. Nenhuma foto foi substituída. Escolha como prosseguir.':'Restauração pendente. Feche outras abas e tente retomar; não apague dados.');}
 finally{restoreBusy=false;render();if(!restoreLock)refreshMedia();}
}
async function cancelConflictedRestore(){
 const id=pendingRestore();if(!id||restoreBusy||!restoreConflict)return;
 if(!confirm('Manter o histórico e as fotos atuais e cancelar somente a restauração pendente? Guarde o arquivo de backup original.'))return;
 restoreBusy=true;render();
 try{const j=await stagedRestore(id),raw=localStorage.getItem(STORAGE_KEY);if(!j||raw===j.targetRaw||raw===j.previousRaw)throw Error('Dados mudaram; retome a restauração.');await settleRestore(id,false);clearRestoreFlag(id);restoreLock=false;restoreConflict=false;storageReadOnly=false;memoryOnly=false;state=load();notify('Restauração cancelada. Histórico e fotos atuais preservados.');}catch{notify('Não foi possível cancelar. Retome a restauração.');}finally{restoreBusy=false;render();if(!restoreLock)refreshMedia();}
}
async function restoreBackup(data){
 if(restoreLock||pendingRestore()){notify('Já existe uma restauração pendente.');return;}
 const next=restoredState(data),previousState=state,previousReadOnly=storageReadOnly,previousMemoryOnly=memoryOnly;
 if(data.media===undefined){storageReadOnly=false;state=next;if(!save()){state=previousState;storageReadOnly=previousReadOnly;memoryOnly=previousMemoryOnly;notify('Restauração não gravada. Registros e fotos anteriores preservados.');render();return;}go('inicio');notify('Arquivo sem fotos restaurado. Fotos locais preservadas.');return;}
 const id=newId();let previousRaw,targetRaw,staged=false,committed=false;
 try{
   previousRaw=localStorage.getItem(STORAGE_KEY);if(storageConflict||previousRaw!==lastRaw)throw Error('Outra aba alterou os dados');targetRaw=JSON.stringify(next);localStorage.setItem(RESTORE_KEY,id);
   restoreLock=true;restoreBusy=true;render();notify('Preparando restauração completa…');
   await stageRestore(id,data.media,isoLocalDate(),previousRaw,targetRaw);staged=true;
   if(localStorage.getItem(STORAGE_KEY)!==previousRaw)throw Error('Registros mudaram durante a restauração');
   localStorage.setItem(STORAGE_KEY,targetRaw);lastRaw=targetRaw;committed=true;state=next;storageReadOnly=false;memoryOnly=false;lastSaveError='';
 }catch{
   if(!committed){try{if(staged)await settleRestore(id,false);clearRestoreFlag(id);restoreLock=false;state=previousState;storageReadOnly=previousReadOnly;memoryOnly=previousMemoryOnly;notify('Restauração não gravada. Registros e fotos anteriores preservados.');}catch{restoreLock=true;notify('Restauração pendente; retome sem apagar dados.');}}
   restoreBusy=false;render();return;
 }
 restoreBusy=false;tab='inicio';await recoverRestore();
}

function quickCard(){const p=state.profile,q=quickDraft;
 const form=`<form id="quick-form" class="quick-form"><div class="field"><label for="quick-min">Tempo disponível</label><select id="quick-min" name="minutes">${[15,20,30,45,60].map(m=>`<option value="${m}" ${m===(q?.minutes||30)?'selected':''}>${m} minutos</option>`).join('')}</select></div><div class="field"><label for="quick-rest">Descanso entre séries</label><select id="quick-rest" name="rest">${REST_OPTIONS.map(r=>`<option value="${r}" ${r===(q?.rest||60)?'selected':''}>${r} s</option>`).join('')}</select></div><button class="btn" type="submit">${q?'Montar de novo':'Montar treino'}</button></form>`;
 if(!q)return section('Treino por tempo',`<p class="small muted">Diga quanto tempo você tem. O app monta a sessão com o seu plano e você troca ou remove o que quiser. O descanso entre séries começa sozinho.</p>${form}`);
 const est=totalMinutes(q.ids,q.rest),over=est>q.minutes+3,opts=eligible(p,injs()).filter(e=>!q.ids.includes(e.id));
 return section('Treino por tempo',`${form}<div class="divider"></div><div class="row between"><strong>${q.ids.length} exercícios</strong><span class="badge ${over?'orange':''}">~${est} de ${q.minutes} min</span></div>
 ${q.ids.map((id,i)=>{const ex=BY_ID[id];if(!ex)return '';const media=exMedia(ex);return `<div class="quick-item">${media?animatedPhoto(media,'mini'):`<div class="exicon">${exIcon(ex)}</div>`}<div class="exbody"><h3>${esc(ex.name)}</h3><p>${ex.sets}× ${esc(ex.dose)} · ~${Math.max(1,Math.round(estimateSeconds(ex,q.rest)/60))} min</p>${injBadge(ex)}<div class="row wrap" style="gap:14px"><button class="linklike" data-action="quickSwap" data-index="${i}">Trocar</button><button class="linklike danger-link" data-action="quickRemove" data-index="${i}">Remover</button><button class="linklike" data-action="exercise" data-id="${ex.id}">Ver como fazer</button></div></div></div>`;}).join('')}
 ${over?'<div class="note warn">Passou do tempo escolhido. Remova um exercício ou aceite um treino mais longo.</div>':''}
 <div class="row" style="gap:8px;margin-top:12px"><select id="quick-add" style="flex:1;min-width:0"><option value="">Adicionar exercício…</option>${opts.map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select><button class="btn secondary small-btn" data-action="quickAdd">+ Adicionar</button></div>
 <button class="btn" style="width:100%;margin-top:14px" data-action="quickStart" ${q.ids.length?'':'disabled'}>Iniciar treino de ${q.minutes} min →</button>`);}

function calTimerHtml(){return `<section class="card"><div class="row between"><div><div class="eyebrow">Cronômetro de calistenia</div><h2 class="card-title" style="margin-top:7px">Séries e descanso</h2></div><span class="badge gray" id="cal-stage">PRONTO</span></div><div class="rest-pick" style="margin:12px 0"><span class="small muted">Descanso:</span>${REST_OPTIONS.map(r=>`<button class="chip ${r===calTimer.rest?'on':''}" data-action="calRest" data-sec="${r}">${r} s</button>`).join('')}</div><div class="timer-face" id="cal-face">${formatClock(calTimer.rest*1000)}</div><div class="timer-caption" id="cal-caption">Séries feitas: ${calTimer.sets}</div><div class="timer-controls" style="margin-top:18px"><button class="btn" data-action="calSet" id="cal-set">Terminei a série ✓</button><button class="btn secondary" data-action="calResume" id="cal-resume" hidden>Retomar descanso</button><button class="btn secondary" data-action="calAdd" id="cal-add">+15 s</button><button class="btn ghost" data-action="calSkip">Pular descanso</button><button class="btn ghost" data-action="calReset">Zerar</button></div><p id="cal-warning" class="small muted" role="status" hidden></p><p class="tiny muted" style="margin-top:10px">Ao tocar em “Terminei a série”, o descanso começa; som e vibração dependem do navegador. Página oculta, troca de modo ou intervalo incerto pausam a contagem. As séries aqui ficam apenas na página; para registrar treino, use “Meu plano”.</p></section>`;}
function timerBox(){return `<div class="seg" role="group" aria-label="Tipo de cronômetro"><button class="seg-btn ${timerMode==='bjj'?'on':''}" aria-pressed="${timerMode==='bjj'}" data-action="timerMode" data-mode="bjj">Jiu-jitsu (rounds)</button><button class="seg-btn ${timerMode==='cal'?'on':''}" aria-pressed="${timerMode==='cal'}" data-action="timerMode" data-mode="cal">Calistenia (manual)</button><button class="seg-btn ${timerMode==='interval'?'on':''}" aria-pressed="${timerMode==='interval'}" data-action="timerMode" data-mode="interval">Séries por tempo</button></div>${timerMode==='cal'?calTimerHtml():timerMode==='interval'?intervalCard('free'):timerHtml()}`;}
function calTick(){const out=observeRest(calTimer,observedClock());calTimer=out.timer;const face=document.getElementById('cal-face'),left=calTimer.remainingMs;
 if(out.signal){alarm();if(face)notify('Descanso encerrado. Próxima série!');}
 if(!face)return;face.textContent=formatClock(left||calTimer.rest*1000);face.classList.toggle('rest',!!left);
 const st=document.getElementById('cal-stage');if(st)st.textContent=left?(calTimer.running?'DESCANSO':'PAUSADO'):'PRONTO';const cap=document.getElementById('cal-caption');if(cap)cap.textContent=`Séries feitas: ${calTimer.sets}${left?(calTimer.running?' · descansando':' · pausado'):''}`;
 const resume=document.getElementById('cal-resume'),set=document.getElementById('cal-set'),add=document.getElementById('cal-add');resume.hidden=!(left&&!calTimer.running);set.disabled=!!left;add.disabled=!left;const warning=document.getElementById('cal-warning'),message=clockWarning(calTimer.reason);if(warning.textContent!==message)warning.textContent=message;warning.hidden=!message;
}
setInterval(calTick,250);setInterval(freeIntervalTick,250);
setTimeout(refreshMedia,0);
try{if(globalThis.location){const u=new URL(location.href);if(u.searchParams.has('confirmar')){u.searchParams.delete('confirmar');history.replaceState(null,'',u.pathname+u.search+u.hash);setTimeout(()=>{if(tab==='inicio'&&!restoreLock)document.getElementById('pending')?.scrollIntoView({block:'start'});},50);}}}catch{}
content.addEventListener('keydown',e=>{if(e.target.matches?.('svg [data-action="chartPick"]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const id=e.target.dataset.chart,i=Number(e.target.dataset.index);setChartBucket(id,chartSel[id]===i?-1:i,{index:i});return;}if(e.target.id==='pt-name'&&e.key==='Enter'){e.preventDefault();content.querySelector('[data-action="partnerAdd"]')?.click();}});
// Referências externas são carregadas apenas pelo botão explícito do usuário.

// ── Fotos do próprio usuário (só no celular) ─────────────────────────
function renderAfterMedia(){
 // Carregamento assíncrono de fotos não deve substituir os controles vivos da tela de início/treino.
 // As fotos da sessão aparecerão na próxima abertura; o timer/checklist e campos atuais permanecem.
 if(!restoreLock&&(tab==='ajustes'||tab==='plano'&&(state.workout||customDraft)))return;
 if(!restoreLock&&tab==='inicio'){
  const holder=document.getElementById('home-tech-focus');if(holder&&techniqueSummary(state.techniques).focus.length)holder.innerHTML=focusCard();
  return;
 }
 // Atualizar as miniaturas não pode apagar um formulário já em edição.
 const key=e=>e.id?'id:'+e.id:e.name?'name:'+e.name+':'+(e.type==='checkbox'||e.type==='radio'?e.value:''):'';
 const old=new Map();let focused=null;
 const openPhotos=new Set([...content.querySelectorAll('details.photo-item[open]')].map(e=>e.dataset.photoItemKey));
 const active=document.activeElement,photoFocus=active?.matches?.('button[data-action="mediaPick"],button[data-action="mediaDownload"],button[data-action="mediaRemove"]')?{action:active.dataset.action,key:active.dataset.key,frame:active.dataset.frame}:null;
 for(const e of content.querySelectorAll('input:not([type="file"]),textarea,select')){
  const k=key(e);if(!k)continue;old.set(k,{value:e.value,checked:e.checked,selectionStart:e.selectionStart,selectionEnd:e.selectionEnd});if(e===document.activeElement)focused=k;
 }
 const y=window.scrollY||0;render();
 for(const e of content.querySelectorAll('details.photo-item[data-photo-item-key]'))if(openPhotos.has(e.dataset.photoItemKey))e.open=true;
 for(const e of content.querySelectorAll('input:not([type="file"]),textarea,select')){
  const k=key(e),v=old.get(k);if(!v)continue;
  if(e.type==='checkbox'||e.type==='radio')e.checked=v.checked;
  else if(e.tagName!=='SELECT'||[...e.options].some(o=>o.value===v.value))e.value=v.value;
  if(k===focused){e.focus?.({preventScroll:true});if(v.selectionStart!==null&&v.selectionStart!==undefined)try{e.setSelectionRange(v.selectionStart,v.selectionEnd);}catch{}}
 }
 if(photoFocus){const same=[...content.querySelectorAll('button[data-key][data-frame]')].filter(e=>e.dataset.key===photoFocus.key&&e.dataset.frame===photoFocus.frame);(same.find(e=>e.dataset.action===photoFocus.action)||same.find(e=>e.dataset.action==='mediaPick'))?.focus({preventScroll:true});}
 if(y)window.scrollTo(0,y);
}
function refreshMedia(){if(!('indexedDB' in globalThis))return Promise.resolve();return loadAllMedia().then(m=>{Object.values(userMedia).forEach(v=>v.urls.forEach(u=>u&&URL.revokeObjectURL(u)));userMedia=m;mediaReady=true;renderAfterMedia();}).catch(()=>{mediaReady=true;});}
function userRef(key,caption){const m=userMedia[key];if(!m)return null;const urls=m.urls.filter(Boolean);return urls.length?{photos:urls,caption,offline:true,user:true}:null;}
/** Imagem principal do exercício: sua foto > foto do app > desenho. */
function exMedia(ex){return userRef('ex:'+ex.id,`Sua foto: ${ex.name}`)||remoteImages(ex);}
const EX_VIDEO_QUERIES={"marcha":"aquecimento articular marcha no lugar mobilidade","gato-vaca":"exercício gato vaca mobilidade coluna execução","quadril90":"mobilidade quadril 90 90 como fazer","toracica":"rotação torácica em quatro apoios execução","respirar":"respiração diafragmática exercício como fazer","prancha":"prancha abdominal isométrica execução correta","lateral":"prancha lateral com joelhos apoiados execução","deadbug":"dead bug exercício abdominal como fazer","bird-dog":"bird dog exercício coluna execução","flexao-parede":"flexão de braços na parede iniciantes","flexao":"flexão de braço técnica correta","flexao-tempo":"flexão de braço descida lenta excêntrica","agachamento-caixa":"sentar e levantar de banco exercício sem pesos","agachamento":"agachamento livre peso do corpo técnica","afundo":"afundo com apoio exercício iniciantes","ponte-gluteo":"ponte de glúteos no chão execução","ponte-uni":"ponte de glúteos unilateral execução","toalha":"exercício fortalecimento pegada apertar toalha","remada-isom":"remada isométrica com toalha sob os pés","escapula":"retração escapular em pé sem elástico","shrimp":"jiu jitsu fuga de quadril shrimp movimento tutorial","technical-stand":"jiu jitsu levantada técnica technical stand up","base-shift":"jiu jitsu troca de base no solo drill","sprawl":"jiu jitsu sprawl controlado defesa queda técnica","stepup":"subida em degrau baixo exercício sem peso execução","caminhada":"técnica caminhada exercício postura","intervalo-marcha":"marcha intervalada treino cardio leve","saltitos":"polichinelo sem salto baixo impacto","barra":"barra fixa assistida com elástico como fazer","suspensao":"suspensão passiva ativa na barra pegada","remada-elastico":"remada com elástico resistência exercício","pallof":"pallof press com elástico execução","remada-maquina":"remada sentada na polia máquina execução","puxada":"puxada alta polia execução correta","supino":"supino com halteres banco execução correta","legpress":"leg press amplitude confortável execução","terra-romeno":"levantamento terra romeno técnica leve","farmer":"caminhada do fazendeiro com halteres execução","bike":"bicicleta ergométrica regulagem postura"};
const EX_VIDEO_CURATED={"flexao":{"url":"https://www.youtube.com/watch?v=WDIpL0pjun0","title":"Flexão — NASM (em inglês)"},"agachamento":{"url":"https://www.youtube.com/watch?v=8Kls95w2jFA","title":"Agachamento — Squat University (em inglês)"}};
function exVideoUrl(ex){return 'https://www.youtube.com/results?search_query='+encodeURIComponent(EX_VIDEO_QUERIES[ex.id]||ex.name+' execução correta');}
function exVideoCard(ex){
 const hasNet=typeof navigator!=='undefined'&&navigator.onLine!==false;
 const found=EX_VIDEO_CURATED[ex.id];
 const status=hasNet?'<p class="small muted">O vídeo abre no YouTube; as imagens abaixo continuam disponíveis offline.</p>':'<p class="small muted">Sem conexão: continue pelas imagens e pelo passo a passo. O vídeo precisa de internet.</p>';
 const recommended=found&&hasNet?'<a class="btn secondary" href="'+found.url+'" target="_blank" rel="noopener noreferrer">▶ '+esc(found.title)+' ↗</a> ':'';
 return '<div class="note" style="margin:14px 0"><strong>🎬 Como fazer — vídeo e imagem</strong>'+status+(hasNet?recommended+'<a class="btn ghost" href="'+exVideoUrl(ex)+'" target="_blank" rel="noopener noreferrer">Pesquisar no YouTube ↗</a>':'')+'<p class="tiny muted">Dica: resultados de pesquisa não são vídeos previamente aprovados; confira a variação e os cuidados antes de executar.</p></div>';
}
async function downloadOwnPhoto(key,index){
 try{
  const file=await copySelectedPhoto(key,index,()=>Object.hasOwn(userMedia,key)?userMedia[key]?.urls?.[index]:null);
  if(restoreLock||pendingRestore()){notify('Restauração pendente. Reabra a foto após concluir.');return;}
  download(file.name,file.blob,file.blob.type);
  notify('Cópia individual solicitada ao navegador. Confira Downloads. Não é backup completo.');
 }catch(e){notify(e?.message==='Foto mudou durante a leitura'?'A foto mudou durante a leitura. Reabra a ficha e tente novamente.':'Não foi possível ler esta foto exibida. Reabra a ficha e tente novamente; nenhum outro arquivo foi baixado.');}
}

function focusRestorePicker(){document.getElementById('restore-picker')?.focus({preventScroll:true});}
function openRestorePicker(){const input=document.getElementById('file-import');if(!input)return;input.value='';focusRestorePicker();input.click();}
function focusMediaPicker(input){
 const button=input?.closest('.slot')?.querySelector('[data-action="mediaPick"]');
 if(button?.isConnected)button.focus({preventScroll:true});
}
function openMediaPicker(button){
 if(!('indexedDB' in globalThis)){notify('Armazenamento de fotos indisponível neste navegador.');return;}
 if(!mediaReady){notify('Aguarde a leitura das fotos locais e tente novamente.');return;}
 if(!canEditPhoto())return;
 const input=button.closest('.slot')?.querySelector('input[type="file"][data-media-key]');
 if(!input||input.dataset.mediaKey!==button.dataset.key||input.dataset.frame!==button.dataset.frame)return;
 input.value='';button.focus({preventScroll:true});input.click();
}

function photoSlots(key,hint=''){const m=userMedia[key];const slot=i=>{const u=m?.urls?.[i];return `<div class="slot">${u?`<img src="${u}" alt="Sua foto ${i?'do fim':'do início'}">`:`<div class="slot-empty">${i?'Fim do movimento':'Início do movimento'}</div>`}<div class="row wrap" style="gap:6px;justify-content:center;margin-top:6px"><button type="button" class="btn ${u?'ghost':'secondary'} small-btn" data-action="mediaPick" data-key="${key}" data-frame="${i}" data-media-ready="${mediaReady}" aria-label="${u?'Trocar':'Escolher'} foto ${i?'do fim':'do início'}"><span aria-hidden="true">📷</span> ${u?'Trocar':(i?'Foto do fim':'Foto do início')}</button><input class="hide" type="file" accept="image/*" data-media-key="${key}" data-frame="${i}" />${u?`<button class="btn ghost small-btn" data-action="mediaDownload" data-key="${key}" data-frame="${i}" aria-label="Baixar foto ${i?'do fim':'do início'}">Baixar</button><button class="linklike danger-link" data-action="mediaRemove" data-key="${key}" data-frame="${i}">Apagar</button>`:''}</div></div>`;};
 return `<div class="slots">${slot(0)}${slot(1)}</div>${hint?`<p class="tiny muted" style="margin-top:8px">${hint}</p>`:''}`;}
const PHOTO_TIP='Celular na horizontal, de lado para você, corpo inteiro na foto e fundo sem bagunça. Foto 1 no início do movimento e foto 2 no fim. Se tirar só uma, ela já aparece.';
const POS_TIP='Peça a alguém para fotografar de lado, com os dois corpos inteiros na foto. Você por cima ou por baixo, como na técnica.';
function exPhotoCard(ex){const has=!!userMedia['ex:'+ex.id];return section('Sua foto',`${has?animatedPhoto(userRef('ex:'+ex.id,'Sua foto'),'big'):''}<p class="small muted">Fica guardada só neste celular e entra no backup.</p>${photoSlots('ex:'+ex.id,PHOTO_TIP)}<div class="divider"></div><p class="tiny muted" style="margin-top:8px">Vídeo e pesquisa online aparecem na demonstração principal do exercício.</p>`);}
function techPhotoCard(t){const pos=positionFor(t.id);return section('Suas fotos',`<p class="small"><strong>Desta técnica</strong></p>${photoSlots('tec:'+t.id,'Foto 1 no início da técnica e foto 2 na finalização ou no fim.')}${pos?`<div class="divider"></div><p class="small"><strong>Da posição: ${esc(pos.label)}</strong> <span class="muted">(vale para todas as técnicas que começam nela)</span></p>${photoSlots('pos:'+pos.key,POS_TIP)}`:''}`);}
function techTopMedia(t){const pos=positionFor(t.id);const ref=userRef('tec:'+t.id,`Sua foto: ${t.name}`)||(pos&&userRef('pos:'+pos.key,`Sua foto da posição: ${pos.label}`));return ref?`<div class="real-demo" style="margin-bottom:12px"><div class="eyebrow">Sua foto</div>${animatedPhoto(ref,'big')}</div>`:'';}

// Lista de fotos a tirar, em ordem de prioridade.
function photoPlan(){
 const drawn=EXERCISES.filter(ex=>{const m=remoteImages(ex);return (m&&m.drawn)||(!m&&bjjDiagram(ex));});
 const variant=EXERCISES.filter(ex=>{const m=remoteImages(ex);return m&&!m.drawn&&/na foto/i.test(m.caption);});
 const rest=EXERCISES.filter(ex=>!drawn.includes(ex)&&!variant.includes(ex));
 return [
  {title:'1. Posições de jiu-jitsu',sub:'Hoje são bonecos. Precisa de um parceiro e de alguém para fotografar.',items:Object.entries(POSITION_LABELS).map(([k,l])=>({key:'pos:'+k,name:l,tip:POS_TIP}))},
  {title:'2. Exercícios que hoje são desenho',sub:'Não existe foto livre parecida.',items:drawn.map(ex=>({key:'ex:'+ex.id,name:ex.name,ex}))},
  {title:'3. Fotos com equipamento diferente do seu',sub:'A foto atual mostra uma variação (halter, polia, esteira...).',items:variant.map(ex=>({key:'ex:'+ex.id,name:ex.name,ex}))},
  {title:'4. Os demais (opcional)',sub:'Já têm foto boa. Tire só se quiser se ver fazendo.',items:rest.map(ex=>({key:'ex:'+ex.id,name:ex.name,ex}))}
 ];}
function photoCount(){const all=photoPlan().slice(0,3).flatMap(g=>g.items);return {done:all.filter(i=>userMedia[i.key]).length,total:all.length};}
function renderPhotos(){const groups=photoPlan(),c=photoCount();
 return `${header('Minhas fotos','Suas fotos, <span>seu jeito.</span>','Lista do que fotografar para o app mostrar você fazendo. As fotos ficam só neste celular, funcionam sem internet e entram no backup. Baixar uma foto solicita apenas uma cópia individual, sem marcar backup completo.')}
 <section class="card"><div class="row between"><strong>${c.done} de ${c.total} itens já fotografados</strong><span class="badge">${Math.round(100*c.done/Math.max(1,c.total))}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${Math.round(100*c.done/Math.max(1,c.total))}%"></div></div><div class="note" style="margin-top:12px"><strong>Como tirar:</strong> ${PHOTO_TIP}</div></section>
 ${groups.map((g,gi)=>`<section class="card" style="margin-top:15px"><h2 class="section-title">${g.title}</h2><p class="small muted">${g.sub}</p>${g.items.map(it=>{const done=!!userMedia[it.key];return `<details class="photo-item ${done?'done':''}" data-photo-item-key="${esc(it.key)}"><summary aria-label="${esc(it.name)} · ${done?'com foto própria':'sem foto própria'}"><span class="check" aria-hidden="true">${done?'✓':'○'}</span><span class="pname">${esc(it.name)}</span></summary>${it.ex?`<div class="row photo-reference" style="gap:10px;margin:8px 0"><button class="btn secondary small-btn" data-action="exercise" data-id="${it.ex.id}" aria-label="Ver ficha do exercício: ${esc(it.name)}">Ver ficha do exercício</button>${remoteImages(it.ex)?animatedPhoto(remoteImages(it.ex),'mini'):''}<a class="linklike" href="${exVideoUrl(it.ex)}" target="_blank" rel="noopener noreferrer">Vídeos no YouTube ↗</a></div>`:''}${photoSlots(it.key,it.tip||'')}</details>`;}).join('')}</section>`).join('')}`;}

// ── Mapa de jogo ─────────────────────────────────────────────
const gp=()=>state.gameplan||(state.gameplan={});
function techLink(id){const t=TECH_BY_ID[id];return t?`<button class="linklike" data-action="techView" data-id="${id}">${esc(t.name)}</button>`:'';}
function nodeBtn(node){const [p]=node.split(':');return `<button class="chip node-chip" data-action="mapGo" data-pos="${p}">${esc(nodeLabel(node))}</button>`;}
function flowHtml(start,title){const line=gameLine(gp(),start);return `<div class="flow">${line.map((st,i)=>`<div class="flow-node ${i===0?'first':''}">${esc(nodeLabel(st.node))}</div>${st.tech?`<div class="flow-step"><span class="flow-arrow">↓</span>${techLink(st.tech)} <span class="badge st-${techniqueStatus(state.techniques,st.tech)}">${esc(TECH_STATUS[techniqueStatus(state.techniques,st.tech)])}</span></div>${st.finish?'<div class="flow-end">🏁 Finalização</div>':''}`:''}${st.missing?`<div class="flow-step"><button class="btn secondary small-btn" data-action="mapGo" data-pos="${st.node.split(':')[0]}">Escolher plano A aqui →</button></div>`:''}${st.loop?'<div class="flow-end">↺ Volta para uma posição anterior</div>':''}`).join('')}</div>`;}
function mapRow(node,id){const t=TECH_BY_ID[id];if(!t)return '';const plan=planFor(gp(),node),idx=plan.indexOf(id),st=techniqueStatus(state.techniques,id),next=LEADS_TO[id],chain=CHAINS[id]||[];
 return `<div class="map-item ${idx>=0?'plan':''}"><div class="row between" style="gap:8px;align-items:flex-start"><div>${techLink(id)}<div style="margin-top:4px"><span class="badge st-${st}">${esc(TECH_STATUS[st])}</span></div></div><button class="star ${idx>=0?'on':''}" data-action="mapPlan" data-node="${node}" data-id="${id}" aria-pressed="${idx>=0}">${idx>=0?'★ Plano '+'ABC'[idx]:'☆ No plano'}</button></div>
 <div class="small muted" style="margin-top:6px">${next?`Leva para: ${nodeBtn(next)}`:t.cat==='finalizacao'?'🏁 Finaliza':''}</div>${chain.length?`<div class="small" style="margin-top:6px"><span class="muted">Se ele defender:</span> ${chain.map(techLink).join(' · ')}</div>`:''}</div>`;}
function renderMap(){const pos=mapPos,photo=userRef('pos:'+pos,`Sua foto: ${POSITION_LABELS[pos]}`);
 return `${header('Mapa de jogo','Seu <span>jogo no tatame.</span>','Escolha até 3 técnicas por posição (plano A, B e C). O app monta a linha do seu jogo, mostra para onde cada técnica leva e o que emendar se o parceiro defender.')}${libToggle()}
 <div class="grid"><div class="span-6">${section('Seu jogo começando em pé',flowHtml(START))}</div><div class="span-6">${section('Seu plano de fuga',['montada:b','lateral:b','costas:b'].map(n=>{const pl=planFor(gp(),n);return `<div class="rank"><div class="row between"><span>${esc(nodeLabel(n))}</span><button class="linklike" data-action="mapGo" data-pos="${n.split(':')[0]}">Editar</button></div><div class="small">${pl.length?pl.map(techLink).join(' → '):'<span class="muted">Sem plano ainda</span>'}</div></div>`;}).join(''))}</div></div>
 <section class="card" style="margin-top:15px" id="map-pos"><div class="eyebrow">Escolha a posição</div><div class="pill-row" style="margin:10px 0 14px">${Object.entries(POSITION_LABELS).map(([k,l])=>`<button class="chip ${k===pos?'on':''}" data-action="mapGo" data-pos="${k}">${esc(l)}</button>`).join('')}</div>
 ${photo?animatedPhoto(photo,'big'):''}
 ${['a','b'].map(r=>{const node=pos+':'+r;if(!ATTACKS[node])return '';return `<h3 class="map-role">${esc(roleLabel(pos,r))}</h3>${ATTACKS[node].map(id=>mapRow(node,id)).join('')}`;}).join('')}</section>`;}
function mapInfo(t){const nodes=nodesWithTech(t.id),next=LEADS_TO[t.id],chain=CHAINS[t.id]||[];if(!nodes.length)return '';
 return `<div class="map-info"><div class="eyebrow">No mapa de jogo</div><div class="small" style="margin-top:6px">Usada em: ${nodes.map(nodeBtn).join(' ')}</div>${next?`<div class="small" style="margin-top:6px">Leva para: ${nodeBtn(next)}</div>`:''}${chain.length?`<div class="small" style="margin-top:6px">Se ele defender: ${chain.map(techLink).join(' · ')}</div>`:''}</div>`;}

// ── Lesões ───────────────────────────────────────────────────
const injs=()=>state.injuries||(state.injuries=[]);
const agoTxt=d=>{const n=daysSince(d);return n===0?'desde hoje':`há ${n} ${n===1?'dia':'dias'}`;};
function injBadge(ex){const r=injuryFor(ex.id,injs());return r?`<span class="badge ${r.level==='evitar'?'red':'orange'}">⚠ ${r.level==='evitar'?'Evite':'Cuidado'}: ${esc(r.label.toLowerCase())}</span>`:'';}
function injuryHome(){const a=active(injs());if(!a.length)return '';const n=avoidedIds(injs()).size;
 return `<div class="span-12"><div class="note warn backup-note"><div><strong>Lesão ativa:</strong> ${a.map(i=>`${esc(injuryLabel(i))} · dor ${currentPain(i)}/10 · ${agoTxt(i.start)}`).join('<br>')}${n?`<br><span class="small">As sugestões excluem ${n} ${n===1?'exercício':'exercícios'}.</span>`:''}</div><button class="btn small-btn" data-action="navigate" data-to="lesoes">Atualizar dor</button></div></div>`;}
function renderInjuries(){if(storageReadOnly)return section('Lesões anteriores protegidas','<p>As informações de lesão não foram carregadas nesta cópia protegida. Isso não significa ausência de lesão. O texto original está preservado, sem interpretação ou exclusão.</p>');const a=active(injs()),healed=injs().filter(i=>i.healed);
 const painSel=(name,val)=>`<select name="${name}">${Array.from({length:11},(_,i)=>`<option value="${i}" ${i===val?'selected':''}>${i}/10${i===0?' (sem dor)':i>=7?' (forte)':''}</option>`).join('')}</select>`;
 return `${header('Lesões e dores','Cuide do <span>corpo.</span>','Registre dores e lesões. Enquanto uma lesão estiver ativa com dor 3 ou mais, o treino por tempo deixa de fora os exercícios que forçam a região. Com dor 1 ou 2, eles aparecem com aviso de cuidado.')}
 <div class="note warn" style="margin-bottom:15px">${esc(RED_FLAGS)}</div>
 <div class="grid"><div class="span-7">${section('Lesões ativas',a.length?a.map(i=>{const first=i.painLog?.[0]?.pain??i.pain,now=currentPain(i);const ex=EXERCISES.filter(e=>injuryFor(e.id,[i]));return `<div class="inj"><div class="row between"><strong>${esc(injuryLabel(i))}</strong><span class="badge ${now>=7?'red':now>=3?'orange':''}">dor ${now}/10</span></div><p class="small muted" style="margin:4px 0">Desde ${fmtDate(i.start)} · ${agoTxt(i.start)}${first!==now?` · começou com dor ${first}`:''}${i.note?' · '+esc(i.note):''}</p>${ex.length?`<p class="tiny muted">${now>=3?'Fora do treino':'Com cuidado'}: ${ex.map(e=>esc(e.name)).join(', ')}.</p>`:''}<form class="inj-pain row" data-id="${esc(i.id)}" style="gap:8px;margin-top:8px"><label class="small" style="margin:0">Dor hoje</label>${painSel('pain',now)}<button class="btn secondary small-btn" type="submit">Atualizar</button></form><div class="row" style="gap:14px;margin-top:8px"><button class="linklike" data-action="injHeal" data-id="${esc(i.id)}">Curada ✓</button><button class="linklike danger-link" data-action="injDelete" data-id="${esc(i.id)}">Apagar</button></div></div>`;}).join(''):'<div class="empty">Nenhuma lesão ativa. Bom treino!</div>')}
 ${healed.length?section('Já curadas',healed.slice(-10).reverse().map(i=>`<div class="row between rank"><span>${esc(injuryLabel(i))}</span><span class="small muted">${fmtDate(i.start)} → ${fmtDate(i.healed)}</span></div>`).join('')):''}</div>
 <div class="span-5"><section class="card"><h2 class="section-title">Registrar lesão ou dor</h2><form id="inj-form" class="stack"><div class="form-grid"><div class="field"><label for="inj-area">Região</label><select id="inj-area" name="area">${options(AREAS,'joelho')}</select></div><div class="field"><label for="inj-side">Lado</label><select id="inj-side" name="side"><option value="direito">Direito</option><option value="esquerdo">Esquerdo</option><option value="ambos">Os dois</option><option value="centro">Não se aplica</option></select></div><div class="field"><label for="inj-pain">Dor agora</label>${painSel('pain',4).replace('<select ','<select id="inj-pain" ')}</div><div class="field"><label for="inj-date">Desde</label><input id="inj-date" name="date" type="date" value="${isoLocalDate()}" max="${isoLocalDate()}" required></div></div><div class="field"><label for="inj-note">Como aconteceu (opcional)</label><input id="inj-note" name="note" maxlength="300" placeholder="Ex.: torceu na queda, raspagem de gancho"></div><button class="btn" type="submit">Registrar</button></form></section></div></div>`;}

// ── Parceiros de rola ────────────────────────────────────────
const BELT_OPTS=()=>Object.fromEntries([...Object.entries(BELTS).map(([k,v])=>[k,v.label]),['nao_sei','Não sei']]);
function partnerChips(){return diaryDraft.partners.map((p,i)=>`<button type="button" class="chip removable" data-action="partnerRemove" data-index="${i}">${esc(p.name)} · ${esc(BELT_OPTS()[p.belt])} · ${esc(PARTNER_OUT[p.out])} ✕</button>`).join('')||'<span class="tiny muted">Nenhum parceiro adicionado.</span>';}
function partnerFields(){const known=knownPartners(state.history);return `<div class="field"><label for="pt-name">Parceiros de rola (um por rola)</label><div class="partner-row"><input id="pt-name" class="inline-input" list="pt-list" maxlength="40" placeholder="Nome do parceiro" autocomplete="off"><select id="pt-belt" aria-label="Faixa do parceiro">${options(BELT_OPTS(),'branca')}</select><select id="pt-out" aria-label="Resultado da rola">${options(PARTNER_OUT,'emp')}</select><button type="button" class="btn secondary small-btn" data-action="partnerAdd">+ Rola</button></div><datalist id="pt-list">${known.map(p=>`<option value="${esc(p.name)}">`).join('')}</datalist><div class="pill-row" id="chips-partners" style="margin-top:8px">${partnerChips()}</div></div>`;}
function partnerSection(){const st=partnerStats(state.history,90);if(!st.total)return `<div class="span-12">${section('Rolas por faixa · 90 dias','<p class="small muted">Adicione os parceiros de cada rola no Diário (nome, faixa e resultado) para ver como você vai contra cada faixa.</p>')}</div>`;
 const rows=Object.entries(st.byBelt).sort((a,b)=>Object.keys(BELT_OPTS()).indexOf(a[0])-Object.keys(BELT_OPTS()).indexOf(b[0]));
 return `<div class="span-7">${section('Rolas por faixa · 90 dias',`<div class="table-scroll" role="region" tabindex="0" aria-label="Tabela de rolas por faixa, rolagem horizontal quando necessária"><table class="mini-table"><thead><tr><th>Faixa</th><th>Rolas</th><th>Finalizei</th><th>Fui finalizado</th></tr></thead><tbody>${rows.map(([b,v])=>`<tr><td>${b in BELTS?beltBar(b,0):''}<span class="small">${esc(BELT_OPTS()[b])}</span></td><td>${v.rolls}</td><td>${v.fin}</td><td>${v.tap}</td></tr>`).join('')}</tbody></table></div>`)}</div>
 <div class="span-5">${section('Parceiros mais frequentes',st.partners.map(p=>`<div class="row between rank"><span>${esc(p.name)} <span class="tiny muted">${esc(BELT_OPTS()[p.belt])}</span></span><span class="small">${p.rolls} ${p.rolls===1?'rola':'rolas'} · ✓${p.fin} ✗${p.tap}</span></div>`).join(''))}</div>`;}

// ── Plano de treinos com horários e cobrança ─────────────────────
const fmtDay=d=>{const x=new Date(d+'T12:00:00');return `${WEEKDAYS[x.getDay()].toLowerCase()} ${x.getDate()}/${x.getMonth()+1}`;};
const slotTxt=sl=>`${SLOT_KINDS[sl.kind]}${sl.label?' ('+esc(sl.label)+')':''} · ${sl.start}–${sl.end}`;
const daysTxt=sl=>sl.days.length===7?'todos os dias':[1,2,3,4,5,6,0].filter(d=>sl.days.includes(d)).map(d=>WEEKDAYS[d]).join(' ');
function syncPlanDraft(){if(!planDraft)return;const n=document.getElementById('plan-name'),st=document.getElementById('plan-start');if(n)planDraft.name=n.value.slice(0,60);if(st&&/^\d{4}-\d{2}-\d{2}$/.test(st.value))planDraft.start=st.value;}
function planEditor(){const d=planDraft,wd=new Date(d.start+'T12:00:00').getDay();
 return section(d.editing?'Editar plano':'Criar plano de treinos',`<div class="form-grid"><div class="field"><label for="plan-name">Nome do plano</label><input id="plan-name" maxlength="60" value="${esc(d.name)}" placeholder="Ex.: Preparação dezembro"></div><div class="field"><label for="plan-start">Começa em</label><input id="plan-start" type="date" value="${d.start}"></div></div>
 <div class="field" style="margin-top:12px"><label>Duração</label><div class="seg" role="group" aria-label="Duração do plano" style="margin:6px 0 0">${Object.entries(PLAN_LENGTHS).map(([k,l])=>`<button class="seg-btn ${d.length===k?'on':''}" aria-pressed="${d.length===k}" data-action="planLen" data-len="${k}">${l}</button>`).join('')}</div><p class="tiny muted" style="margin-top:6px">Termina em ${fmtDate(planEnd(d.start,d.length))}.</p></div>
 <div class="divider"></div><h3 class="map-role" style="margin-top:0">Seus horários</h3>${d.slots.length?d.slots.map((sl,i)=>`<div class="row between rank"><span class="small"><strong>${slotTxt(sl)}</strong><br><span class="muted">${d.length==='dia'?'no dia do plano':daysTxt(sl)}</span></span><button class="linklike danger-link" data-action="planSlotRemove" data-index="${i}">Remover</button></div>`).join(''):'<p class="small muted">Nenhum horário ainda. Adicione abaixo, por exemplo: jiu-jitsu de segunda a sexta, das 07:00 às 08:00.</p>'}
 <div class="slot-form"><div class="form-grid"><div class="field"><label for="slot-kind">Treino</label><select id="slot-kind">${options(SLOT_KINDS,d.newKind||'bjj')}</select></div><div class="field"><label for="slot-label">Nome (opcional)</label><input id="slot-label" maxlength="40" placeholder="Ex.: aula da manhã, calistenia"></div><div class="field"><label for="slot-start">Das</label><input id="slot-start" type="time" value="${d.newStart||'07:00'}"></div><div class="field"><label for="slot-end">Até</label><input id="slot-end" type="time" value="${d.newEnd||'08:00'}"></div></div>
 ${d.length==='dia'?`<p class="tiny muted">Plano de 1 dia: o horário vale para ${fmtDay(d.start)}.</p>`:`<div class="field"><label>Dias da semana</label><div class="pill-row">${[1,2,3,4,5,6,0].map(x=>`<button class="chip ${(d.newDays||[]).includes(x)?'on':''}" data-action="planDay" data-d="${x}">${WEEKDAYS[x]}</button>`).join('')}</div></div>`}
 <button class="btn secondary" style="width:100%;margin-top:10px" data-action="planSlotAdd">+ Adicionar horário</button></div>
 <div class="row" style="gap:8px;margin-top:16px"><button class="btn" data-action="planSave" ${d.slots.length?'':'disabled'}>Salvar plano</button><button class="btn ghost" data-action="planCancel">Cancelar</button></div>`);}
function planAuditCard(pl,now){
 const a=auditPlan(pl,state.history,now),h=new Map(state.history.map(s=>[s.id,s]));
 const rows=[...a.rows.filter(r=>r.review||(r.status==='pendente'&&r.candidateIds?.length)),...a.orphans.map(r=>({...r,review:true,hasLink:true,linkIssue:'horário não existe no plano atual'}))];
 return `<div class="divider"></div><div id="plan-audit"><h3 class="card-title">Confirmações verificadas</h3><div class="row between" style="gap:12px;flex-wrap:wrap"><div><div class="kpi">${a.pct===null?'—':a.pct+'%'}</div><div class="kpi-label">${a.confirmed} de ${a.eligible} horários</div></div><div class="small">${a.registered} registros no diário · ${a.unlinked} sem vínculo<br>${a.missed} não feitos · ${a.pending} a confirmar</div></div><p class="small muted">Um treino no mesmo dia não prova qual horário foi cumprido. Vincule um registro existente sem criar outro treino. Treinos fora do plano continuam válidos.</p>
 ${a.review||a.ambiguousIds?`<p class="small"><strong>Revisão necessária:</strong> ${a.review} respostas/horários; ${a.ambiguousIds} IDs ambíguos no diário.</p>`:''}
 ${rows.slice(0,auditLimit).map((r,i)=>`<div class="audit-row rank stack"><strong class="small">${r.slot?esc(fmtDay(r.date))+' · '+slotTxt(r.slot):esc(r.key)}</strong>${r.review?`<span class="small muted">${esc(r.linkIssue)}</span>${r.hasLink?`<button class="btn ghost small-btn" data-action="unlinkPlanInvalid" data-key="${esc(r.key)}">Remover somente o vínculo/resposta</button>`:'<span class="small muted">Revise os horários no plano.</span>'}`:`<label class="small" for="audit-candidate-${i}">Qual registro corresponde?</label><select id="audit-candidate-${i}"><option value="">Escolher registro</option>${r.candidateIds.map(id=>{const s=h.get(id);return `<option value="${esc(id)}">${esc((s.title||'Treino')+(Number.isFinite(s.duration)?' · '+s.duration+' min':'')+' · '+id.slice(0,8))}</option>`}).join('')}</select><button class="btn secondary small-btn" data-action="linkPlanExisting" data-key="${esc(r.key)}">Vincular registro</button>`}</div>`).join('')}
 ${rows.length>auditLimit?`<button class="btn secondary small-btn" data-action="planAuditMore">Mostrar mais (${rows.length-auditLimit})</button>`:''}</div>`;}
function calendarZoneNote(){const zone=localCalendarZone();return `<p class="tiny muted calendar-zone-note">${zone?'Fuso do navegador para o link Google Agenda: '+esc(zone)+'.':'Fuso do navegador não identificado; o link não inclui um fuso presumido.'} Confira horário e fuso antes de salvar no calendário. O arquivo ICS mantém os horários locais do plano ou lembrete.</p>`;}
function scheduleCard(){if(planDraft)return planEditor();const pl=state.plan,now=new Date();
 if(!pl)return section('Plano de treinos com horários',`<p class="small muted">Monte o seu plano (1 dia, 1 semana, 1 mês ou 3 meses) com os horários de jiu-jitsu e de treino físico. O app coloca na agenda do celular e cobra a confirmação de cada treino.</p><button class="btn" data-action="planNew">Criar meu plano</button>${pastPlans()}`);
 const ad=adherence(pl,state.history,now),ended=!planActive(pl,now),today=isoLocalDate(),todayList=statuses(pl,state.history,now,today,today);
 const left=Math.max(0,Math.round((new Date(pl.end+'T12:00:00')-new Date(today+'T12:00:00'))/864e5));
 const seg=(n,cls,label)=>n?`<div class="adh-seg ${cls}" style="flex:${n}" title="${label}: ${n}"></div>`:'';
 return section(`Plano: ${esc(pl.name||'Meu plano')}`,`<p class="small muted" style="margin-top:-4px">${fmtDate(pl.start)} a ${fmtDate(pl.end)} · ${PLAN_LENGTHS[pl.length]} · ${ended?'<strong>encerrado</strong>':left?`faltam ${left} ${left===1?'dia':'dias'}`:'último dia'}</p>
 <div class="row between" style="align-items:flex-end;margin-top:10px"><div><div class="kpi">${ad.pct}%</div><div class="kpi-label">associação por dia (estimativa)</div></div><div class="small" style="text-align:right">✓ ${ad.done} feitos<br>✗ ${ad.missed} não feitos${ad.pending?`<br>? ${ad.pending} a confirmar`:''}</div></div>
 <div class="adh-bar">${seg(ad.done,'ok','Feitos')}${seg(ad.missed,'no','Não feitos')}${seg(ad.pending,'pend','A confirmar')}${ad.past?'':'<div class="adh-seg pend" style="flex:1"></div>'}</div>
 ${Object.keys(ad.reasons).length?`<p class="tiny muted" style="margin-top:6px">Motivos: ${Object.entries(ad.reasons).map(([k,n])=>`${knownPlanReason(k)?REASONS[k]:'Motivo desconhecido'} ${n}×`).join(' · ')}</p>`:''}
 ${!ended&&todayList.length?`<div class="divider"></div><div class="eyebrow">Hoje</div>${todayList.map(o=>`<div class="row between rank"><span class="small">${slotTxt(o.slot)}</span><span class="badge ${o.status==='feito'?'':o.status==='nao'?'red':'gray'}">${{feito:'✓ feito',nao:'✗ não feito',pendente:'confirmar',agora:'agora',futuro:'às '+o.slot.start}[o.status]}</span></div>`).join('')}`:''}
 ${planAuditCard(pl,now)}
 <div class="divider"></div><div class="eyebrow">Horários da semana</div>${pl.slots.map(sl=>{const g=googleCalendarUrl(pl,sl,APP_URL);return `<div class="rank"><div class="small"><strong>${slotTxt(sl)}</strong> · ${pl.length==='dia'?fmtDay(pl.start):daysTxt(sl)}</div>${g&&!ended?`<a class="linklike" href="${g}" target="_blank" rel="noopener noreferrer">+ Google Agenda ↗</a>`:''}</div>`;}).join('')}
 ${!ended?calendarZoneNote():''}${ended?`<button class="btn" style="width:100%;margin-top:14px" data-action="planNew">Criar novo plano</button>`:`<button class="btn" style="width:100%;margin-top:14px" data-action="planIcs">📅 Colocar o plano na agenda do celular</button><p class="tiny muted" style="margin-top:6px">Baixa um arquivo de agenda: cada treino avisa 15 minutos antes e, no fim, lembra de confirmar no app. Se a sua agenda não abrir o arquivo, use “+ Google Agenda” em cada horário. Importações não sincronizam edições: ajuste ou cancele eventos existentes na agenda antes de importar novamente.</p><div class="row" style="gap:14px;margin-top:8px"><button class="linklike" data-action="planEdit">Editar plano</button><button class="linklike danger-link" data-action="planFinish">Encerrar plano</button></div>`}${pastPlans()}`);}
function pastPlans(){const h=state.planHistory||[];return h.length?`<div class="divider"></div><div class="eyebrow">Planos anteriores</div>${h.slice(-5).reverse().map(x=>`<div class="row between rank small"><span>${esc(x.name)} · ${fmtDate(x.start)}–${fmtDate(x.end)}</span><strong>${x.past?Math.round(100*x.done/x.past):0}%</strong></div>`).join('')}`:'';}
function archivePlan(){const pl=state.plan;if(!pl)return;const ad=adherence(pl,state.history);state.planHistory=[...(state.planHistory||[]),{name:pl.name||'Plano',start:pl.start,end:pl.end<isoLocalDate()?pl.end:isoLocalDate(),done:ad.done,past:ad.past}].slice(-50);state.plan=null;}
/** Plan and previous summaries are one localStorage write. Failed writes leave the prior plan in memory too. */
function commitPlanTransition(next,archive=false){
 const previous=state.plan,priorHistory=state.planHistory;
 if(archive)archivePlan();state.plan=next;
 if(save())return true;
 state.plan=previous;state.planHistory=priorHistory;
 notify('Não foi possível gravar o plano. Plano anterior e resumos preservados nesta aba; '+(lastSaveError||'tente novamente.'));
 return false;
}
/** Record and plan answer are one localStorage commit; failure restores both references. */
function commitPlanAnswer(next,records){
 const oldPlan=state.plan,oldRecords=state.history;
 state.plan=next;state.history=records;
 if(save())return true;
 state.plan=oldPlan;state.history=oldRecords;
 notify(storageConflict?'Outra aba alterou os dados. Nesta cópia, a pendência e o diário foram preservados. Recarregue antes de confirmar novamente.':'Não foi possível gravar. Pendência e diário preservados nesta aba; confira o espaço e tente novamente.');
 return false;
}
function pendingCard(){const pl=state.plan;if(!pl)return '';const now=new Date(),pend=pendingList(pl,state.history,now,null),today=isoLocalDate();
 const next=planActive(pl,now)?statuses(pl,state.history,now,today,today).filter(o=>o.status==='futuro'||o.status==='agora'):[];
 const candidates=new Set(auditPlan(pl,state.history,now).rows.filter(o=>o.status==='pendente'&&o.candidateIds?.length).map(o=>o.key));
 if(!pend.length&&!next.length&&!candidates.size)return '';
 const row=o=>{const sl=o.slot;if(o.review)return `<div class="pend small"><strong>${esc(fmtDay(o.date))+' · '+slotTxt(sl)}</strong><p>Vínculo ou horário precisa de revisão.</p><button class="btn secondary small-btn" data-action="openPlanAudit">Revisar plano</button></div>`;const isC=confirmKey===o.key,isM=missKey===o.key;return `<div class="pend"><div class="row between wrap" style="gap:8px"><div class="small"><strong>${SLOT_KINDS[sl.kind]}</strong>${sl.label?' · '+esc(sl.label):''}<br><span class="muted">${o.date===today?'hoje':fmtDay(o.date)} · ${sl.start}–${sl.end}</span></div><div class="row wrap" style="gap:6px;flex:0 1 auto"><button class="btn small-btn ${isC?'':'secondary'}" data-action="planDone" data-key="${esc(o.key)}">${candidates.has(o.key)?'Registrar outro':'✓ Fiz'}</button><button class="btn ghost small-btn" data-action="planMissAsk" data-key="${esc(o.key)}">✗ Não</button></div></div>
 ${isM?`<div class="pill-row" style="margin-top:10px"><span class="tiny muted" style="width:100%">Por que não deu?</span>${Object.entries(REASONS).map(([k,l])=>`<button class="chip" data-action="planMiss" data-key="${esc(o.key)}" data-reason="${k}">${l}</button>`).join('')}</div>`:''}
 ${isC?`<form id="plan-confirm-form" data-key="${esc(o.key)}" class="stack" style="margin-top:12px"><div class="form-grid"><div class="field"><label for="pc-dur">Quanto tempo (min)</label><input id="pc-dur" name="duration" type="number" min="1" max="300" value="${Math.min(300,slotMinutes(sl))}" required></div><div class="field"><label for="pc-rpe">Esforço (opcional)</label><select id="pc-rpe" name="rpe"><option value="">Não informado</option>${Array.from({length:10},(_,i)=>`<option value="${i+1}">${i+1}/10</option>`).join('')}</select></div></div>${sl.kind==='bjj'?`<div class="form-grid"><div class="field"><label for="pc-rounds">Rolas (opcional)</label><input id="pc-rounds" name="rounds" type="number" min="0" max="30" placeholder="Não informado"></div><div class="field"><label for="pc-kind">Tipo de aula (opcional)</label><select id="pc-kind" name="kind">${options({'':'Não informado',...SESSION_KINDS},'')}</select></div></div><p class="tiny muted">Parceiros anotados não determinam a quantidade de rolas. Deixe em branco o que não sabe.</p>${partnerFields()}`:''}<div class="row" style="gap:8px"><button class="btn" type="submit" name="go" value="save">Salvar</button>${sl.kind==='bjj'?'<button class="btn ghost" type="submit" name="go" value="detail">Salvar e detalhar</button>':''}</div></form>`:''}</div>`;};
 return `<div class="span-12"><section class="card pending-card" id="pending"><div class="eyebrow">Plano · ${esc(pl.name||'Meu plano')}</div>${candidates.size?`<div class="note" style="margin:8px 0"><p class="small">Há registro do diário do mesmo dia e modalidade sem vínculo explícito. Se for o mesmo treino, apenas vincule; “Registrar outro” cria uma sessão adicional.</p><button class="btn secondary small-btn" data-action="openPlanCandidates">Vincular registro existente</button></div>`:''}${pend.length?`<h2 class="section-title" style="margin-top:6px">Confirme ${pend.length===1?'seu treino':`seus ${pend.length} treinos`}</h2>${pend.slice(-pendingLimit).reverse().map(row).join('')}${pend.length>pendingLimit&&!confirmKey&&!missKey?`<button class="btn secondary small-btn" style="margin-top:8px" data-action="pendingMore">Mostrar mais ${Math.min(6,pend.length-pendingLimit)} (${pend.length-pendingLimit} anteriores)</button>`:''}`:''}
 ${next.length?`<div class="small" style="margin-top:${pend.length?12:6}px">Hoje ainda: ${next.map(o=>`<strong>${SLOT_KINDS[o.slot.kind]}</strong> às ${o.slot.start}${o.status==='agora'?' (agora)':''}`).join(' · ')}</div>`:''}</section></div>`;}

// ── Gráficos da Evolução ─────────────────────────────────────
const CH={
 treinos:{title:'Treinos por período',series:[{metric:'bjj',color:COLORS.c1},{metric:'fisico',color:COLORS.c2}],unit:''},
 tecnica:{title:'Ações no tatame',series:[{metric:'given',color:COLORS.c1},{metric:'sweeps',color:COLORS.c2},{metric:'passes',color:COLORS.c3},{metric:'takedowns',color:COLORS.c4}],unit:''},
 minutos:{title:'Minutos treinados',series:[{metric:'minBjj',color:COLORS.c1},{metric:'minFis',color:COLORS.c2}],unit:' min'}
};
function bucketDetail(k){const all=k.sessions,pageSize=24,page=Math.min(chartDetailPage,Math.max(0,Math.ceil(all.length/pageSize)-1)),S=all.slice(page*pageSize,(page+1)*pageSize);if(!S.length)return `<div class="bucket"><strong>${esc(k.long)}</strong><p class="small muted">Nenhum treino registrado.</p></div>`;
 return `<div class="bucket"><div class="row between"><strong>${esc(k.long)}</strong><button class="linklike" data-action="chartClose">Fechar</button></div>${S.map(s=>{const w=(s.worked||[]).filter(id=>Object.hasOwn(TECH_BY_ID,id)).map(id=>TECH_BY_ID[id]);const byCat={};w.forEach(t=>{(byCat[TECH_CATEGORIES[t.cat]] ||= []).push(t.name);});
 return `<div class="bucket-row"><div class="row between"><span class="small"><strong>${fmtDay(s.date)}</strong> · ${s.type==='bjj'?'Jiu-jitsu':'Físico'} · ${Number(s.duration)||0} min${s.title?' · '+esc(s.title):''}</span><button class="linklike" data-action="editSession" data-id="${esc(s.id)}">Editar</button></div>
 ${s.type==='bjj'?`<div class="tiny muted">${[['Finalizações anotadas',s.given?.length||s.submissionsRecorded===true?(s.given?.length??0):undefined],['sofridas anotadas',s.taken?.length||s.submissionsRecorded===true?(s.taken?.length??0):undefined],['raspagens',s.sweeps],['passagens',s.passes],['quedas',s.takedowns],['rolas',s.rounds]].filter(x=>Number.isInteger(x[1])).map(x=>`${x[0]} ${x[1]}`).join(' · ')||'Sem números registrados'}</div>`:''}
 ${s.given?.length?`<div class="tiny">✓ ${s.given.map(id=>esc(techName(id))).join(', ')}</div>`:''}${s.taken?.length?`<div class="tiny">✗ ${s.taken.map(id=>esc(techName(id))).join(', ')}</div>`:''}
 ${Object.entries(byCat).map(([c,n])=>`<div class="tiny"><strong>${esc(c)}:</strong> ${n.map(esc).join(', ')}</div>`).join('')}
 ${s.partners?.length?`<div class="tiny muted">Parceiros: ${s.partners.map(p=>esc(p.name)).join(', ')}</div>`:''}</div>`;}).join('')}${all.length>pageSize?`<div class="row between wrap"><button class="btn ghost small-btn" data-action="chartDetailPage" data-step="-1" ${page===0?'disabled':''}>Anterior</button><span class="small muted">${page*pageSize+1}–${Math.min(all.length,(page+1)*pageSize)} de ${all.length}</span><button class="btn ghost small-btn" data-action="chartDetailPage" data-step="1" ${(page+1)*pageSize>=all.length?'disabled':''}>Próxima</button></div>`:''}</div>`;}

function chartBucketPicker(id,c,data,sel){return `<div class="field chart-period-picker"><label for="chart-select-${id}">Ver registros · ${esc(c.title)}</label><select id="chart-select-${id}" data-chart-select="${id}"><option value="" ${sel<0?'selected':''}>Escolher período</option>${data.map((k,i)=>`<option value="${i}" ${sel===i?'selected':''}>${esc(k.long)}</option>`).join('')}</select></div>`;}
function setChartBucket(id,index,source){
 if(!Object.hasOwn(CH,id)||!Number.isInteger(index)||index< -1||index>=buckets(state.history,chartPeriod).length)return;
 chartSel=index<0?{}:{[id]:index};chartDetailPage=0;
 const y=window.scrollY;render();
 const target=source==='select'?document.getElementById('chart-select-'+id):source&&[...document.querySelectorAll('[data-action="chartPick"]')].find(e=>e.dataset.chart===id&&Number(e.dataset.index)===source.index);
 target?.focus?.({preventScroll:true});window.scrollTo({top:y,behavior:'instant'});
}

function chartsSection(){const data=buckets(state.history,chartPeriod);
 return `<div class="span-12"><div class="seg" role="group" aria-label="Período dos gráficos">${Object.entries(PERIODS).map(([k,l])=>`<button class="seg-btn ${chartPeriod===k?'on':''}" aria-pressed="${chartPeriod===k}" data-action="chartPeriod" data-period="${k}">${l}</button>`).join('')}</div><p class="tiny muted" style="margin:-8px 0 12px">Toque numa barra ou escolha o período no seletor para ver os treinos. O mês/semana em curso conta até hoje. Períodos sem registro não significam descanso.</p></div>
 ${Object.entries(CH).map(([id,c])=>{const sel=chartSel[id]??-1;return `<div class="span-${id==='tecnica'?12:6}"><section class="card"><h2 class="section-title">${c.title}</h2>${legend(c.series)}${id==='tecnica'?'<p class="tiny muted">Somas dos números anotados. Na tabela, n/total indica campos preenchidos; — não significa zero. Valores antigos foram mantidos.</p>':''}${stackedBars({id,data,series:c.series,selected:sel,unit:c.unit})}${chartBucketPicker(id,c,data,sel)}${sel>=0&&data[sel]?bucketDetail(data[sel]):''}<details class="table-view"><summary>Ver em tabela</summary>${dataTable(data,c.series,c.unit)}</details></section></div>`;}).join('')}`;}

function render(){if(restoreLock){content.innerHTML=section('Restauração em andamento',`<p class="small muted">O app preserva a operação pendente para que uma interrupção não deixe fotos e histórico desencontrados. Não limpe os dados nem importe outro arquivo.</p><button class="btn" data-action="retryRestore" ${restoreBusy?'disabled':''}>${restoreBusy?'Conferindo…':'Retomar restauração'}</button>${restoreConflict&&!restoreBusy?'<p class="note warn">Os dados atuais não correspondem à versão anterior nem à versão do backup. Você pode manter os registros e fotos atuais.</p><button class="btn secondary" data-action="cancelConflictedRestore">Manter dados atuais</button>':''}`);return;}document.querySelectorAll('[data-tab]').forEach(n=>{n.classList.toggle('selected',n.dataset.tab===(['habilidades','rotina','faixa','editar','fotos','lesoes'].includes(tab)?'evolucao':tab));n.setAttribute('aria-current',n.dataset.tab===(['habilidades','rotina','faixa','editar','fotos','lesoes'].includes(tab)?'evolucao':tab)?'page':'false');});content.innerHTML=tab==='inicio'?renderHome():tab==='plano'?renderPlan():tab==='exercicios'?renderExercises():tab==='diario'?renderDiary():tab==='evolucao'?renderProgress():tab==='habilidades'?renderSkills():tab==='rotina'?renderRoutine():tab==='faixa'?renderBelt():tab==='editar'?renderEditPhysical():tab==='fotos'?renderPhotos():tab==='lesoes'?renderInjuries():renderSettings(); if(memoryOnly||storageReadOnly||storageConflict)content.innerHTML=`<div class="note alert" role="alert" style="margin-bottom:12px"><strong>${storageConflict?'Conflito entre abas':storageReadOnly?'Proteção dos dados anteriores':'Gravação indisponível'}</strong><p>${storageConflict?'Outra aba salvou dados nesta origem. Esta aba pode estar desatualizada ou conter alterações ainda não gravadas. Exporte uma cópia de emergência antes de fechar; não substitua o arquivo anterior.':storageReadOnly?'Os registros anteriores não foram validados. Restaure um backup em Ajustes; não limpe dados.':'As alterações recentes estão apenas na memória. Exporte um backup antes de fechar.'}</p>${storageReadOnly&&(recoveryUnknownInjury||recoveryUnknownReason)?'<p>Informação local não reconhecida: '+(recoveryUnknownInjury?'área/lado de lesão. ':'')+(recoveryUnknownReason?'motivo do plano. ':'')+'Não foi interpretada como diagnóstico nem motivo válido. Não use recomendações desta cópia protegida.</p>':''}${storageReadOnly?(recoveryRaw!==null?'<button class="btn secondary small-btn" data-action="downloadRawRecovery">Baixar texto bruto de recuperação (.txt)</button><p class="tiny muted">Cópia local privada, não validada, sem fotos e sem marca de backup completo.</p>':''):'<button class="btn secondary small-btn" data-action="export">Exportar cópia agora</button>'}</div>`+content.innerHTML; if(tab==='diario'){if(timerMode==='cal')calTick();else if(timerMode==='interval')syncIntervalUI('free');else syncTimerUI();}if(tab==='plano'&&state.workout)sessionTick();}

// Temporizador resiste a atrasos de execução por meio de timestamps reais.
let timer=makeRounds();
let audioCtx;
function unlockTimerAudio(){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audioCtx=audioCtx||new Audio();audioCtx.resume?.().catch?.(()=>{});}catch{}}
function beep(){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audioCtx=audioCtx||new Audio();const oscillator=audioCtx.createOscillator(),gain=audioCtx.createGain();oscillator.type='sine';oscillator.frequency.value=740;gain.gain.value=.05;oscillator.connect(gain);gain.connect(audioCtx.destination);oscillator.start();oscillator.stop(audioCtx.currentTime+.16);if(navigator.vibrate)navigator.vibrate(100);}catch{}}
function timerSetup(){const r=Number(document.getElementById('round-min')?.value||5),rest=Number(document.getElementById('rest-sec')?.value||60),count=Number(document.getElementById('round-count')?.value||5);timer=makeRounds(r*60000,rest*1000,count);syncTimerUI();}
function timerTick(){if(!timer.running)return;const out=observeRounds(timer,observedClock());timer=out.timer;if(out.signal)beep();syncTimerUI();}
function syncTimerUI(){const face=document.getElementById('timer-face');if(!face)return;const r=timer.started?timer.remainingMs:Number(document.getElementById('round-min')?.value||5)*60000;const secs=Math.ceil(r/1000),m=String(Math.floor(secs/60)).padStart(2,'0'),s=String(secs%60).padStart(2,'0');face.textContent=`${m}:${s}`;face.classList.toggle('rest',timer.phase==='rest');document.getElementById('timer-stage').textContent=timer.done?'CONCLUÍDO':timer.started?(timer.running?(timer.phase==='round'?'ROUND':'DESCANSO'):'PAUSADO'):'PRONTO';document.getElementById('timer-caption').textContent=timer.done?'Sessão finalizada':`Round ${timer.round} de ${timer.total}`;const start=document.getElementById('timer-start');start.textContent=timer.running?'Executando...':timer.started?'Continuar':'Iniciar';start.disabled=timer.running||timer.done;document.getElementById('timer-pause').disabled=!timer.running;for(const id of ['round-min','rest-sec','round-count'])document.getElementById(id).disabled=timer.started;const warning=document.getElementById('timer-warning'),msg=clockWarning(timer.reason);if(warning.textContent!==msg)warning.textContent=msg;warning.hidden=!msg;}
setInterval(timerTick,250);
setInterval(sessionTick,350);
setInterval(reminderCheck,30000);

document.querySelector('.bottom-nav').addEventListener('click',e=>{const item=e.target.closest('[data-tab]');if(item)go(item.dataset.tab);});
document.getElementById('settings-shortcut').addEventListener('click',()=>go('ajustes'));
content.addEventListener('toggle',e=>{if(e.target.id==='progress-more')progressMoreOpen=e.target.open;if(!e.target.isConnected)return;if(e.target.id==='tech-paths')studyPathsOpen=e.target.open;if(e.target.id==='tech-extra-filters')techExtraOpen=e.target.open;const id=e.target.dataset?.studyPathId;if(id){if(e.target.open)openedStudyPaths.add(id);else openedStudyPaths.delete(id);}},true);
content.addEventListener('input',e=>{
 if(updateIntervalConfig(e.target)||captureSeries(e.target))return;
 if(e.target.id==='custom-title'&&customDraft){customDraft.title=e.target.value.slice(0,80);return;}
 if(e.target.id==='history-search'){historyQuery=e.target.value;historyLimit=24;refreshFullHistory();return;}
 if(e.target.id==='diary-search'){diaryQuery=e.target.value;diaryLimit=12;refreshDiaryHistory();return;}
 if(e.target.id==='pt-name'){const k=knownPartners(state.history).find(p=>p.name.toLocaleLowerCase('pt-BR')===e.target.value.trim().toLocaleLowerCase('pt-BR'));const b=document.getElementById('pt-belt');if(k&&b)b.value=k.belt;}
 if(e.target.id==='tech-search'){techQuery=e.target.value;refreshTechFilters();}
 if(e.target.id==='search-ex'){search=e.target.value;const list=document.getElementById('catalog-list');if(list)list.innerHTML=renderCatalogList();}
 if(e.target.id==='readiness'){document.getElementById('readiness-text').textContent=e.target.value+'/5';}
 captureFinishDraft(e.target);
});
content.addEventListener('cancel',e=>{if(e.target.id==='file-import')focusRestorePicker();else if(e.target.matches?.('input[type="file"][data-media-key]'))focusMediaPicker(e.target);},true);
content.addEventListener('change',e=>{
 if(updateIntervalConfig(e.target)||captureFinishDraft(e.target)||captureSeries(e.target))return;
 if(e.target.dataset?.customSets!==undefined&&customDraft){const i=Number(e.target.dataset.customSets),n=Number(e.target.value);if(customDraft.rows[i]&&Number.isInteger(n)&&n>=1&&n<=10)customDraft.rows[i].sets=n;return;}
 if(e.target.dataset?.chartSelect){const id=e.target.dataset.chartSelect,index=e.target.value===''?-1:Number(e.target.value);setChartBucket(id,index,'select');return;}
 if(e.target.id==='report-month'){if(validMonth(e.target.value)){reportMonth=e.target.value;document.getElementById('report-preview').innerHTML=monthlyPreview();}else{notify('Escolha um mês válido.');e.target.value=reportMonth;}return;}
 if(['history-type','history-from','history-to'].includes(e.target.id)){if(e.target.id==='history-type')historyType=e.target.value;else if(e.target.id==='history-from')historyFrom=e.target.value;else historyTo=e.target.value;historyLimit=24;refreshFullHistory();return;}
 if(e.target.id==='diary-kind'){diaryKind=e.target.value;diaryLimit=12;refreshDiaryHistory();return;}
 if(e.target.dataset?.mediaKey){focusMediaPicker(e.target);const f=e.target.files?.[0];if(!f||!canEditPhoto())return;const k=e.target.dataset.mediaKey,i=Number(e.target.dataset.frame);if(!/^image\//.test(f.type)){notify('Escolha uma imagem.');return;}notify('Salvando foto…');saveFrame(k,i,f,isoLocalDate()).then(refreshMedia).then(()=>notify('Foto salva neste celular. Lembre de fazer backup.')).catch(()=>notify('Foto não salva. Verifique espaço; se estiver em aba privada, tente fora dela. Não limpe dados.'));return;}
 if(['tech-cat','tech-status','tech-level','tech-gi'].includes(e.target.id)){const v=e.target.value;if(e.target.id==='tech-cat')techCat=v;else if(e.target.id==='tech-status')techStatusFilter=v;else if(e.target.id==='tech-level'&&(v==='todos'||Object.hasOwn(TECH_LEVELS,v)))techLevel=v;else if(e.target.id==='tech-gi'&&['todos','ambos','kimono'].includes(v))techGi=v;refreshTechFilters();return;}
 if(e.target.name==='gearInventory'){const group=e.target.closest('.gear-group');const counter=group?.querySelector('[data-inventory-count]');if(counter){const count=group.querySelectorAll('input[name="gearInventory"]:checked').length;counter.textContent=count+(count===1?' marcado':' marcados');}}
 if(e.target.id==='filter-ex'){filter=e.target.value;document.getElementById('catalog-list').innerHTML=renderCatalogList();}
 if(e.target.id==='gear-filter'){gearFilter=e.target.value;document.getElementById('catalog-list').innerHTML=renderCatalogList();}
 if(e.target.id==='readiness'){freezeLegacyWorkout();state.profile.readiness=Number(e.target.value);quickDraft=null;physicalVariations.clear();save();render();}
 if(e.target.id==='round-min'&&!timer.started){timerSetup();}
 if((e.target.id==='rest-sec'||e.target.id==='round-count')&&!timer.started){timerSetup();}
 if(e.target.id==='file-verify'&&e.target.files[0]){const f=e.target.files[0];e.target.value='';checkBackupSelection(f);return;}
 if(e.target.id==='file-import')focusRestorePicker();
 if(e.target.id==='file-import'&&e.target.files[0]){const f=e.target.files[0];readBackupFile(f).then(data=>{const frames=data.media===undefined?null:Object.values(data.media).flat().filter(Boolean).length;const msg=frames===null?'Este arquivo não informa fotos (cópia somente registros ou legado); as fotos atuais serão preservadas. Em outro aparelho, este arquivo não recupera fotos.':frames===0?'ATENÇÃO: o arquivo informa zero fotos. Restaurá-lo apagará as fotos atuais. Se esperava fotos, não prossiga.':`O arquivo substituirá as fotos atuais por ${frames} foto(s).`;if(!confirm(`Restaurar ${data.history.length} treino(s) e substituir o perfil/histórico atuais?\n${msg}${state.workout?'\nA sessão física em andamento não será preservada.':''}`))return;return restoreBackup(data);},err=>notify(err.message||'Não foi possível ler o arquivo.')).catch(()=>notify('Não foi possível iniciar a restauração.'));}
});
content.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='routine-form'){
  const f=new FormData(e.target),days=f.getAll('day').map(Number),time=String(f.get('time')||'18:00'),duration=Number(f.get('duration')),waterInterval=Number(f.get('waterInterval'));
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||days.some(n=>!Number.isInteger(n)||n<0||n>6)||!days.length){notify('Selecione ao menos um dia e um horário válido.');return;}
  state.reminders={...state.reminders,enabled:f.has('enabled'),water:f.has('water'),days,time,duration:Math.max(10,Math.min(180,duration||35)),waterInterval:[120,180,240].includes(waterInterval)?waterInterval:180,lastWorkout:'',lastWater:''};save();notifySaved('Rotina salva. Para alertas com app fechado, use o Google Agenda.');render();return;
 }
 if(e.target.id==='plan-confirm-form'){const pl=state.plan,k=e.target.dataset.key,occ=pl&&occurrences(pl,k.slice(0,10),k.slice(0,10)).find(o=>o.key===k);if(!occ||!pendingList(pl,state.history,new Date(),null).some(o=>o.key===k&&!o.review)){notify('Treino não disponível para confirmação.');confirmKey=null;render();return;}
  const f=new FormData(e.target),duration=Number(f.get('duration')),detail=e.submitter?.value==='detail',effort=optionalInteger(f.get('rpe'),10,1),rounds=optionalInteger(f.get('rounds'),30),kind=String(f.get('kind')||'');
  if(!Number.isInteger(duration)||duration<1||duration>300||!effort.ok||!rounds.ok||(kind&&!Object.hasOwn(SESSION_KINDS,kind))){notify('Confira duração e números opcionais.');return;}
  const current=auditPlan(pl,state.history).rows.find(o=>o.key===k);
  if(current?.candidateIds?.length&&!confirm('Já há registro deste dia e modalidade sem vínculo. Criar um treino adicional distinto? Se for o mesmo treino, cancele e vincule o registro no Meu plano.'))return;
  const sl=occ.slot,id=newId(),parts=sl.kind==='bjj'?diaryDraft.partners.map(x=>({...x})):[];
  const base={id,type:sl.kind,date:occ.date,title:sl.label||(sl.kind==='bjj'?'Treino do plano':'Treino físico do plano'),duration,note:'',plan:k,...(effort.value===undefined?{}:{rpe:effort.value})};
  const rec=sl.kind==='bjj'?{...base,...(rounds.value===undefined?{}:{rounds:rounds.value}),...(kind?{kind}:{}),given:[],taken:[],submissionsRecorded:false,worked:[],trouble:[],partners:parts}:base;
  if(!commitPlanAnswer({...pl,log:{...(pl.log||{}),[k]:{s:'feito',id}}},[...state.history,rec]))return;
  confirmKey=null;diaryDraft={given:[],taken:[],worked:[],partners:[]};
  if(detail){editReturn='inicio';editingId=id;diaryDraft={given:[],taken:[],worked:[],partners:parts};tab='diario';render();window.scrollTo(0,0);notifySaved('Salvo. Complete os detalhes.');return;}
  render();notifySaved('Treino confirmado. Oss!');return;}
 if(e.target.id==='inj-form'){const f=new FormData(e.target),area=String(f.get('area')),side=String(f.get('side')),pain=Number(f.get('pain')),date=String(f.get('date')),note=String(f.get('note')||'').trim().slice(0,300);
  if(!knownInjuryArea(area)||!knownInjurySide(side)||!Number.isInteger(pain)||pain<0||pain>10||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>isoLocalDate()){notify('Confira os dados da lesão.');return;}
  if(injs().length>=60){notify('Limite de registros atingido. Apague lesões antigas.');return;}
  injs().push({id:newId(),area,side,pain,start:date,painLog:[{date:isoLocalDate(),pain}],...(note?{note}:{})});save();render();notifySaved(pain>=7?'Registrado. Dor forte: procure avaliação profissional.':'Lesão registrada. O treino por tempo vai respeitar.');return;}
 if(e.target.classList?.contains('inj-pain')){const i=injs().find(x=>x.id===e.target.dataset.id),pain=Number(new FormData(e.target).get('pain'));if(!i||!Number.isInteger(pain)||pain<0||pain>10)return;i.painLog=(i.painLog||[{date:i.start,pain:i.pain}]).filter(x=>x.date!==isoLocalDate());i.painLog.push({date:isoLocalDate(),pain});i.painLog=i.painLog.slice(-120);save();render();notifySaved(pain===0?'Sem dor hoje. Se continuar assim, marque como curada.':'Dor atualizada.');return;}
 if(e.target.id==='quick-form'){const f=new FormData(e.target),m=Number(f.get('minutes')),r=Number(f.get('rest'));if(![15,20,30,45,60].includes(m)||!REST_OPTIONS.includes(r))return;quickDraft={minutes:m,rest:r,ids:buildQuick(state.profile,m,r,quickVariant++,injs()),tried:{}};render();return;}
 if(e.target.id==='phys-edit-form'){
  const f=new FormData(e.target),date=String(f.get('date')),duration=Number(f.get('duration')),effort=optionalInteger(f.get('rpe'),10,1);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>isoLocalDate()||!Number.isInteger(duration)||duration<1||duration>300||!effort.ok){notify('Confira data, duração e esforço opcional.');return;}
  const i=state.history.findIndex(x=>x.id===editingId);if(i<0){editingId=null;go('evolucao');return;}
  state.history[i]={...state.history[i],date,duration,note:String(f.get('note')||'').trim().slice(0,1000)};if(effort.value===undefined)delete state.history[i].rpe;else state.history[i].rpe=effort.value;editingId=null;save();notifySaved('Registro atualizado.');go(editReturn==='editar'?'evolucao':editReturn);return;
 }
 if(e.target.id==='promo-form'){
  const f=new FormData(e.target),date=String(f.get('date')),belt=String(f.get('belt')),degrees=Number(f.get('degrees')),note=String(f.get('note')||'').trim().slice(0,200);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>isoLocalDate()){notify('Informe uma data válida, que não seja no futuro.');return;}
  if(!BELTS[belt]){notify('Faixa inválida.');return;}
  if(!Number.isInteger(degrees)||degrees<0||degrees>BELTS[belt].maxDegrees){notify(`A faixa ${BELTS[belt].label.toLowerCase()} vai de 0 a ${BELTS[belt].maxDegrees} graus.`);return;}
  if(state.belt.promotions.length>=60){notify('Limite de registros atingido.');return;}
  state.belt.promotions.push({id:crypto.randomUUID?.()||String(Date.now()),date,belt,degrees,...(note?{note}:{})});syncProfileBelt();save();render();notifySaved('Graduação registrada. Oss!');return;
 }
 if(e.target.id==='goal-form'){
  const text=String(new FormData(e.target).get('text')||'').trim().slice(0,120);if(!text)return;
  if(state.belt.goals.length>=30){notify('Máximo de 30 metas. Apague as concluídas.');return;}
  state.belt.goals.push({id:crypto.randomUUID?.()||String(Date.now()),text,done:false});save();render();return;
 }
 if(e.target.id==='monthly-form'){
  const n=Number(new FormData(e.target).get('goal'));if(!Number.isInteger(n)||n<0||n>31)return;state.belt.monthlyGoal=n;save();render();notifySaved(n?`Meta: ${n} treinos por mês.`:'Meta mensal desativada.');return;
 }
 if(e.target.id==='tech-note-form'){
  const id=e.target.dataset.id;if(!TECH_BY_ID[id])return;const note=String(new FormData(e.target).get('note')||'').trim().slice(0,500);const cur=state.techniques[id]||{status:0};
  state.techniques[id]={...cur,status:techniqueStatus(state.techniques,id),updated:isoLocalDate(),...(note?{note}:{note:undefined})};if(!note)delete state.techniques[id].note;save();notifySaved('Anotação salva.');return;
 }
 if(e.target.id==='profile-form'){
  const f=new FormData(e.target),gearInventory=f.getAll('gearInventory').map(String);
  if(!validGearInventory(gearInventory)){notify('Confira os equipamentos selecionados.');return;}
  freezeLegacyWorkout();state.profile={name:String(f.get('name')||'').trim().slice(0,48),belt:String(f.get('belt')),style:String(f.get('style')),goal:String(f.get('goal')),level:String(f.get('level')),equipment:'corpo',gearInventory,days:Math.min(3,Math.max(2,Number(f.get('days'))||2)),readiness:Math.min(5,Math.max(1,Number(f.get('readiness'))||3)),caution:f.has('caution')};syncProfileBelt();quickDraft=null;physicalVariations.clear();save();notifySaved('Perfil salvo.');go('plano');
 }
 if(e.target.id==='bjj-form'){
  const draftId=activeDraftId,sourceId=editingId,draftContent=draftId?captureDiaryDraft(e.target):null;
  const f=new FormData(e.target),duration=Number(f.get('duration')),date=String(f.get('date')),kind=String(f.get('kind')||'');
  const metrics={rounds:optionalInteger(f.get('rounds'),30),rpe:optionalInteger(f.get('rpe'),10,1),sweeps:optionalInteger(f.get('sweeps'),50),passes:optionalInteger(f.get('passes'),50),takedowns:optionalInteger(f.get('takedowns'),50)};
  if(Object.values(metrics).some(x=>!x.ok)){notify('Confira os números opcionais. Em branco significa não informado; zero é válido para contagens.');return;}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(duration)||duration<1||duration>300||(kind&&!Object.hasOwn(SESSION_KINDS,kind))){notify('Confira os dados do treino.');return;}
  const prior=editingId?state.history.find(s=>s.id===editingId&&s.type==='bjj'):null;
  const before=gamification(state.history,state.skills,state.profile.days).xp;const entry={...(prior||{}),id:editingId||newId(),type:'bjj',date,duration,title:String(f.get('focus')).slice(0,80),note:String(f.get('note')||'').trim().slice(0,1000),given:[...diaryDraft.given],taken:[...diaryDraft.taken],worked:[...diaryDraft.worked],partners:diaryDraft.partners.map(p=>({...p})),trouble:f.getAll('trouble').map(String).filter(k=>Object.hasOwn(TROUBLE_SPOTS,k))};
  for(const [k,m] of Object.entries(metrics)){if(m.value===undefined)delete entry[k];else entry[k]=m.value;}
  if(kind)entry.kind=kind;else delete entry.kind;
  if(f.get('submissionsRecorded')==='1')entry.submissionsRecorded=true;else if(f.get('submissionsRecorded')==='0')entry.submissionsRecorded=false;else delete entry.submissionsRecorded;
  diaryDraft={given:[],taken:[],worked:[],partners:[]};
  if(editingId){const i=state.history.findIndex(x=>x.id===editingId);if(i<0){notify('Registro não encontrado.');editingId=null;render();return;}state.history[i]=entry;editingId=null;const saved=save(),draftNote=finishLocalDraft(saved,draftId,sourceId,draftContent);go(editReturn);notifySaved('Treino atualizado.'+draftNote);return;}
  state.history.push(entry);const saved=save(),draftNote=finishLocalDraft(saved,draftId,sourceId,draftContent);render();notifySaved('BJJ registrado! +'+Math.max(0,gamification(state.history,state.skills,state.profile.days).xp-before)+' XP.'+draftNote);
 }
});

function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function serializeHistoryCsv(history){const head=['Data','Tipo','Título','Minutos','Rolas','Esforço 1-10','Notas','Tipo de aula','Finalizações aplicadas','Finalizações sofridas','Cobertura de finalizações','Raspagens','Passagens','Quedas','Técnicas da aula','Parceiros','Exercícios registrados','Dificuldades'];const names=a=>(a||[]).map(techName).join(', ');const rows=history.map(s=>[s.date,s.type,s.title,s.duration,s.rounds??'',s.rpe,s.note||'',SESSION_KINDS[s.kind]||'',names(s.given),names(s.taken),s.type==='bjj'?(s.submissionsRecorded===true?'Completo':s.submissionsRecorded===false?'Parcial/não registrado':'Legado não informado'):'',s.sweeps??'',s.passes??'',s.takedowns??'',names(s.worked),(s.partners||[]).map(p=>`${p.name} (${BELT_OPTS()[p.belt]||'?'}: ${PARTNER_OUT[p.out]||''})`).join('; '),(s.items||[]).map(i=>`${exerciseName(i)} (${i.done??'—'}/${i.planned??'—'} séries${i.dose?' · dose sugerida: '+i.dose:''})`).join('; '),(s.trouble||[]).map(id=>Object.hasOwn(TROUBLE_SPOTS,id)?TROUBLE_SPOTS[id].label:id).join('; ')]);return [head,...rows].map(a=>a.map(csvCell).join(';')).join('\r\n');}
function csvCell(x){return '"'+String(x??'').replace(/^[\s]*[=+@-]/,'\'$&').replace(/"/g,'""')+'"';}
content.addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');if(!btn)return;const action=btn.dataset.action;
 if(action==='retryRestore'){recoverRestore();return;}if(action==='cancelConflictedRestore'){cancelConflictedRestore();return;}if(restoreLock)return;
  if(action==='saveLocalDraft'){saveLocalDiaryDraft();return;}
 if(action==='resumeLocalDraft'){resumeLocalDiaryDraft(btn.dataset.draftId);return;}
 if(action==='discardLocalDraft'){discardLocalDiaryDraft(btn.dataset.draftId);return;}
 if(action==='storageDiagnostic'){checkLocalStorageDiagnostic();return;}
 if(action==='offlinePacket'){checkOfflinePacket();return;}
 if(action==='pickRestore'){openRestorePicker();return;}
 if(action==='exportRecordsOnly'){exportRecordsOnly();return;}
 if(action==='downloadRawRecovery'){downloadRawRecovery();return;}
 if(action==='verifyBackup'){document.getElementById('file-verify')?.click();return;}
 if(action==='mediaPick'){openMediaPicker(btn);return;}
 if(action==='mediaDownload'){downloadOwnPhoto(btn.dataset.key,Number(btn.dataset.frame));return;}
 if(action==='sharePublicApp'){sharePublicApp();return;}
 if(action==='loadExternalImages'){const gallery=btn.parentElement.querySelector('[data-external-gallery]');if(!gallery)return;for(const img of gallery.querySelectorAll('img[data-external-src]')){const url=img.dataset.externalSrc;if(url.startsWith('https://exercise-dataset.com/images/flat/'))img.src=url;}gallery.hidden=false;btn.textContent='Ilustrações solicitadas';btn.disabled=true;return;}
 if(action==='diaryClearFilters'){diaryQuery='';diaryKind='todos';diaryLimit=12;document.getElementById('diary-search').value='';document.getElementById('diary-kind').value='todos';refreshDiaryHistory();document.getElementById('diary-search').focus();return;}
 if(action==='historyClearFilters'){historyQuery='';historyType='todos';historyFrom='';historyTo='';historyLimit=24;for(const [id,value] of [['history-search',''],['history-type','todos'],['history-from',''],['history-to','']])document.getElementById(id).value=value;refreshFullHistory();document.getElementById('history-search').focus();return;}
 if(action==='diaryMore'){diaryLimit+=12;refreshDiaryHistory();return;}
 if(action==='pendingMore'){pendingLimit+=6;render();return;}
 if(action==='planNew'){planDraft={id:newId(),name:'',start:isoLocalDate(),length:'mes',slots:[],newDays:[1,2,3,4,5],newKind:'bjj'};render();document.getElementById('plan-card')?.scrollIntoView({block:'start'});return;}
 if(action==='planEdit'){const pl=state.plan;if(!pl)return;planDraft={...JSON.parse(JSON.stringify(pl)),editing:true,newDays:[1,2,3,4,5],newKind:'bjj'};render();return;}
 if(action==='planCancel'){planDraft=null;render();return;}
 if(action==='planLen'){syncPlanDraft();if(planDraft&&Object.hasOwn(PLAN_LENGTHS,btn.dataset.len)){planDraft.length=btn.dataset.len;render();}return;}
 if(action==='planDay'){syncPlanDraft();const d=Number(btn.dataset.d),a=planDraft.newDays||[];planDraft.newDays=a.includes(d)?a.filter(x=>x!==d):[...a,d];planDraft.newKind=document.getElementById('slot-kind')?.value||planDraft.newKind;planDraft.newStart=document.getElementById('slot-start')?.value;planDraft.newEnd=document.getElementById('slot-end')?.value;render();return;}
 if(action==='planSlotAdd'){syncPlanDraft();const d=planDraft,kind=document.getElementById('slot-kind')?.value,st=document.getElementById('slot-start')?.value,en=document.getElementById('slot-end')?.value,label=(document.getElementById('slot-label')?.value||'').trim().slice(0,40);
  if(!Object.hasOwn(SLOT_KINDS,kind)||!/^\d{2}:\d{2}$/.test(st||'')||!/^\d{2}:\d{2}$/.test(en||'')||st===en){notify('Informe o horário de início e de fim.');return;}
  const days=d.length==='dia'?[new Date(d.start+'T12:00:00').getDay()]:[...(d.newDays||[])].sort();if(!days.length){notify('Escolha pelo menos um dia da semana.');return;}
  if(d.slots.length>=20){notify('Máximo de 20 horários.');return;}
  const mins=slotMinutes({start:st,end:en});if(mins>300){notify('Cada horário pode ter no máximo 5 horas.');return;}
  d.slots.push({id:newId(),kind,start:st,end:en,days,...(label?{label}:{})});d.newKind=kind;d.newStart=st;d.newEnd=en;render();notify('Horário adicionado.');return;}
 if(action==='planSlotRemove'){syncPlanDraft();planDraft.slots.splice(Number(btn.dataset.index),1);render();return;}
 if(action==='planSave'){
  syncPlanDraft();const d=planDraft;if(!d||!d.slots.length)return;
  if(d.editing&&state.plan?.id!==d.id){notify('O plano atual mudou. Cancele a edição e abra novamente.');return;}
  const keep=d.editing&&state.plan?.log?state.plan.log:{}, {editing,newDays,newKind,newStart,newEnd,...clean}=d;
  const slots=clean.slots.map(sl=>({...sl,days:clean.length==='dia'?[new Date(clean.start+'T12:00:00').getDay()]:[...sl.days]}));
  const next={...clean,slots,name:(clean.name||'').trim()||'Meu plano',end:planEnd(clean.start,clean.length),log:keep};
  if(!validPlan(next)){notify('Confira as datas, duração e horários do plano.');return;}
  const archive=!d.editing&&!!state.plan;
  if(archive){const pending=adherence(state.plan,state.history).pending;
   if(!confirm(`Salvar o novo plano e arquivar o resumo do anterior? ${pending?`O plano anterior tem ${pending} horários sem confirmação. `:''}Os registros do diário permanecem.`))return;}
  if(!commitPlanTransition(next,archive))return;
  planDraft=null;confirmKey=null;missKey=null;render();notifySaved('Plano salvo. Agora coloque na agenda do celular.');return;
 }
 if(action==='planFinish'){
  if(!state.plan)return;const n=adherence(state.plan,state.history).pending;
  if(!confirm(`Encerrar este plano? Ele vai para os planos anteriores.${n?` Há ${n} treinos sem confirmação.`:''} O diário permanece.`))return;
  if(!commitPlanTransition(null,true))return;
  confirmKey=null;missKey=null;render();notifySaved('Plano encerrado; resumo e diário preservados.');return;
 }
 if(action==='planIcs'){const pl=state.plan;if(!pl)return;download(`plano-bjj-${pl.start}.ics`,planIcs(pl,APP_URL),'text/calendar');notify('Abra o arquivo baixado para colocar na agenda.');return;}
 if(action==='openPlanAudit'||action==='openPlanCandidates'){go('plano');if(planDraft){notify('Conclua ou cancele a edição antes de revisar os vínculos.');return;}document.getElementById('plan-audit')?.scrollIntoView({block:'start'});return;}
 if(action==='planAuditMore'){auditLimit+=12;const y=window.scrollY;render();window.scrollTo(0,y);return;}
 if(action==='linkPlanExisting'||action==='unlinkPlanInvalid'){
  const pl=state.plan,k=btn.dataset.key,id=btn.closest('.audit-row')?.querySelector('select')?.value;
  const propose=()=>action==='linkPlanExisting'?linkExisting(state.plan,state.history,k,id):unlinkInvalid(state.plan,state.history,k);
  if(!propose()){notify('Escolha um registro válido ou revise o plano.');return;}
  if(!confirm(action==='linkPlanExisting'?'Vincular este registro ao horário? Nenhum treino novo será criado.':'Remover apenas esta resposta ou vínculo inválido? O diário não será apagado.'))return;
  const next=propose();if(!next)return;state.plan=next;
  if(!save()){state.plan=pl;render();return;}const y=window.scrollY;render();window.scrollTo(0,y);notifySaved('Plano atualizado. Diário preservado.');return;
 }
 if(action==='planDone'){const k=btn.dataset.key;if(!pendingList(state.plan,state.history,new Date(),null).some(o=>o.key===k&&!o.review))return;missKey=null;if(confirmKey!==k){confirmKey=k;diaryDraft={...diaryDraft,partners:[]};}else confirmKey=null;render();document.getElementById('pending')?.scrollIntoView({block:'start'});return;}
 if(action==='planMissAsk'){const k=btn.dataset.key;confirmKey=null;missKey=missKey===k?null:k;render();return;}
 if(action==='planMiss'){const pl=state.plan,k=btn.dataset.key,r=btn.dataset.reason;if(!pl||!Object.hasOwn(REASONS,r)||!pendingList(pl,state.history,new Date(),null).some(o=>o.key===k&&!o.review))return;if(!commitPlanAnswer({...pl,log:{...(pl.log||{}),[k]:{s:'nao',r}}},state.history))return;missKey=null;render();notifySaved('Anotado. Amanhã tem mais.');return;}
 if(action==='chartPeriod'){if(Object.hasOwn(PERIODS,btn.dataset.period)){const y=window.scrollY;chartPeriod=btn.dataset.period;chartSel={};chartDetailPage=0;render();[...document.querySelectorAll('[data-action="chartPeriod"]')].find(e=>e.dataset.period===chartPeriod)?.focus({preventScroll:true});window.scrollTo({top:y,behavior:'instant'});}return;}
 if(action==='chartPick'){const id=btn.dataset.chart,i=Number(btn.dataset.index);setChartBucket(id,chartSel[id]===i?-1:i,{index:i});return;}
 if(action==='chartDetailPage'){chartDetailPage=Math.max(0,chartDetailPage+Number(btn.dataset.step));const y=window.scrollY;render();window.scrollTo(0,y);return;}
 if(action==='chartClose'){const id=Object.keys(chartSel)[0];if(id)setChartBucket(id,-1,'select');return;}
 if(action==='openMap'){libMode='mapa';go('exercicios');return;}
 if(action==='mapGo'){const p=btn.dataset.pos;if(!POSITION_LABELS[p])return;mapPos=p;libMode='mapa';selectedTech=null;selectedExercise=null;tab='exercicios';render();document.getElementById('map-pos')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});return;}
 if(action==='mapPlan'){const r=togglePlan(gp(),btn.dataset.node,btn.dataset.id);if(r.error){notify(r.error);return;}state.gameplan=r.gameplan;save();const y=window.scrollY;render();window.scrollTo(0,y);return;}
 if(action==='partnerAdd'){const n=document.getElementById('pt-name'),name=(n?.value||'').trim().slice(0,40),belt=document.getElementById('pt-belt')?.value,out=document.getElementById('pt-out')?.value;if(!name){notify('Escreva o nome do parceiro.');n?.focus();return;}if(!Object.hasOwn(BELT_OPTS(),belt)||!Object.hasOwn(PARTNER_OUT,out))return;if(diaryDraft.partners.length>=30){notify('Limite de 30 rolas.');return;}diaryDraft.partners.push({name,belt,out});n.value='';const c=document.getElementById('chips-partners');if(c)c.innerHTML=partnerChips();return;}
 if(action==='partnerRemove'){diaryDraft.partners.splice(Number(btn.dataset.index),1);const c=document.getElementById('chips-partners');if(c)c.innerHTML=partnerChips();return;}
 if(action==='injHeal'){const i=injs().find(x=>x.id===btn.dataset.id);if(!i)return;if(!confirm(`Marcar ${injuryLabel(i).toLowerCase()} como curada?`))return;i.healed=isoLocalDate();save();render();notifySaved('Que bom! Volte à carga aos poucos.');return;}
 if(action==='injDelete'){if(!confirm('Apagar este registro de lesão?'))return;state.injuries=injs().filter(x=>x.id!==btn.dataset.id);save();render();return;}
 if(action==='mediaRemove'){if(!canEditPhoto())return;const k=btn.dataset.key,i=Number(btn.dataset.frame);if(!confirm('Apagar esta foto?'))return;removeFrame(k,i).then(refreshMedia).then(()=>notify('Foto apagada.')).catch(()=>notify('Não foi possível apagar.'));return;}
 if(action==='planSwap'){
  if(state.workout)return;const i=Number(btn.dataset.day),j=Number(btn.dataset.slot),plan=currentPlan(),d=plan.days[i],ex=d?.items[j],base=basePhysicalPlan().days[i]?.items[j];if(!ex||!base||plan.recovery)return;
  const key=i+':'+j,saved=physicalVariations.get(key),tried=new Set(saved?.baseId===base.id?saved.tried||[base.id]:[base.id]),alts=swapOptions(state.profile,ex.id,d.items.map(e=>e.id),injs());
  const alt=alts.find(e=>!tried.has(e.id))||alts[0];if(!alt){notify('Não há outra variação compatível com seu perfil.');return;}
  tried.add(alt.id);physicalVariations.set(key,{baseId:base.id,choice:alt.id,tried:[...tried]});render();notify('Variação ajustada.');return;
 }
 if(action==='quickSwap'){const q=quickDraft,i=Number(btn.dataset.index);if(!q||!q.ids[i])return;q.tried=q.tried||{};const tried=q.tried[i]=q.tried[i]||[q.ids[i]];let opts=swapOptions(state.profile,q.ids[i],q.ids,injs()).filter(e=>!tried.includes(e.id));if(!opts.length){q.tried[i]=[q.ids[i]];opts=swapOptions(state.profile,q.ids[i],q.ids,injs());}if(!opts.length){notify('Não há outro exercício parecido para o seu perfil.');return;}q.ids[i]=opts[0].id;q.tried[i].push(opts[0].id);render();return;}
 if(action==='quickRemove'){const q=quickDraft,i=Number(btn.dataset.index);if(!q)return;q.ids.splice(i,1);q.tried={};render();return;}
 if(action==='quickAdd'){const q=quickDraft,v=document.getElementById('quick-add')?.value;if(!q||!v||!eligible(state.profile,injs()).some(e=>e.id===v)||q.ids.includes(v))return;q.ids.splice(Math.max(1,q.ids.length-1),0,v);render();return;}
 if(action==='quickStart'){const q=quickDraft;if(!q||!q.ids.length)return;if(q.ids.some(id=>!eligible(state.profile,injs()).some(e=>e.id===id))){notify('Perfil ou equipamentos mudaram. Monte o treino de novo.');return;}if(state.workout&&!confirm('Já existe um treino em andamento. Descartar e começar este?'))return;state.workout={index:-1,day:{title:`Treino de ${q.minutes} min`,ids:[...q.ids]},rest:q.rest,startedAt:Date.now(),resumeAt:Date.now(),elapsedMs:0,paused:false,restUntil:0,completed:{}};ensureWorkoutRuntime(true);quickDraft=null;quickVariant++;save();go('plano');return;}
 if(action==='timerMode'){const next=['cal','interval'].includes(btn.dataset.mode)?btn.dataset.mode:'bjj';if(next!==timerMode){if(timerMode==='bjj'&&timer.running)timer=pauseRounds(timer,observedClock(),'modo');if(timerMode==='cal'&&calTimer.running)calTimer=pauseRest(calTimer,observedClock(),'modo');if(timerMode==='interval'){cancelIntervalAudio();pauseFreeInterval('modo');}}timerMode=next;const box=document.getElementById('timer-box');if(box)box.innerHTML=timerBox();if(timerMode==='bjj')syncTimerUI();else if(timerMode==='interval')syncIntervalUI('free');else calTick();return;}
 if(['intervalStart','intervalPause','intervalResume','intervalStop','intervalConfigure','intervalApply','intervalApplyPartial'].includes(action)){const mode=btn.closest('#interval-card')?.dataset.intervalMode;if(!['physical','free'].includes(mode))return;if(action==='intervalStart')startAutomaticInterval(mode);else if(action==='intervalResume')startAutomaticInterval(mode,true);else if(action==='intervalPause'){if(mode==='physical'){pausePhysicalInterval();sessionTick();}else pauseFreeInterval();}else if(action==='intervalStop')stopAutomaticInterval(mode);else if(action==='intervalConfigure')configureNewInterval(mode);else if(mode==='physical')confirmIntervalWork(action==='intervalApplyPartial');return;}
 if(action==='calSet'){calTimer=beginRest(calTimer,observedClock());unlockTimerAudio();calTick();return;}
 if(action==='calResume'){calTimer=resumeRest(calTimer,observedClock());unlockTimerAudio();calTick();return;}
 if(action==='calSkip'){calTimer=skipRest(calTimer);calTick();return;}
 if(action==='calAdd'){calTick();calTimer=extendRest(calTimer);calTick();return;}
 if(action==='calReset'){calTimer=makeRest(calTimer.rest);calTick();return;}
 if(action==='calRest'){const r=Number(btn.dataset.sec);if(REST_OPTIONS.includes(r)){calTimer.rest=r;const box=document.getElementById('timer-box');if(box)box.innerHTML=timerBox();calTick();}return;}
 if(action==='editSession'){const s=state.history.find(x=>x.id===btn.dataset.id);if(!s)return;activeDraftId=null;if(!editingId)editReturn=tab;editingId=s.id;if(s.type==='bjj'){diaryDraft={given:[...(s.given||[])],taken:[...(s.taken||[])],worked:[...(s.worked||[])],partners:(s.partners||[]).map(p=>({...p}))};tab='diario';}else tab='editar';selectedExercise=null;selectedTech=null;render();window.scrollTo(0,0);return;}
 if(action==='cancelEdit'){activeDraftId=null;editingId=null;diaryDraft={given:[],taken:[],worked:[],partners:[]};go(editReturn==='editar'?'evolucao':editReturn);return;}
 if(action==='deleteSession'){const s=state.history.find(x=>x.id===btn.dataset.id);if(!s)return;if(!confirm(`Apagar o treino de ${fmtDate(s.date)} (${s.type==='bjj'?'jiu-jitsu':'físico'}, ${Number(s.duration)||0} min)? Não dá para desfazer.`))return;state.history=state.history.filter(x=>x.id!==s.id);if(editingId===s.id){editingId=null;diaryDraft={given:[],taken:[],worked:[],partners:[]};}save();render();notifySaved('Treino apagado.');return;}
 if(action==='shareBackup'){shareBackup();return;}
 if(action==='libMode'){libMode=['exercicios','mapa'].includes(btn.dataset.mode)?btn.dataset.mode:'tecnicas';selectedExercise=null;selectedTech=null;render();return;}
 if(action==='openLib'){libMode='tecnicas';go('exercicios');return;}
 if(action==='techClearFilters'){techQuery='';techCat='todas';techStatusFilter='todos';techLevel='todos';techGi='todos';for(const [id,value] of [['tech-search',''],['tech-cat','todas'],['tech-status','todos'],['tech-level','todos'],['tech-gi','todos']]){const el=document.getElementById(id);if(el)el.value=value;}refreshTechFilters();document.getElementById('tech-search')?.focus();return;}
 if(action==='techView'){if(!Object.hasOwn(TECH_BY_ID,btn.dataset.id))return;if(!selectedTech){techReturn=tab;techniqueOrigin=detailOrigin(btn);if(btn.dataset.studyPath){studyPathsOpen=true;openedStudyPaths=new Set([...document.querySelectorAll('#tech-paths details.study-path[open]')].map(e=>e.dataset.studyPathId));}}selectedTech=btn.dataset.id;selectedExercise=null;tab='exercicios';render();window.scrollTo(0,0);return;}
 if(action==='techBack'){const r=techReturn,origin=techniqueOrigin;selectedTech=null;techReturn='exercicios';returnFromDetail(origin,r);return;}
 if(action==='techReviewed'){const id=btn.dataset.id;if(!techniqueReviewQueue(state.techniques,state.history,isoLocalDate()).some(q=>q.technique.id===id))return;const prev=state.techniques[id];state.techniques[id]={...(prev||{}),status:techniqueStatus(state.techniques,id),reviewed:isoLocalDate()};if(!save()){if(prev)state.techniques[id]=prev;else delete state.techniques[id];render();return;}render();document.querySelector('#tech-study > summary')?.focus();notify('Estudo registrado, sem alterar seu domínio ou diário.');return;}
 if(action==='techSetStatus'){const id=btn.dataset.id,st=Number(btn.dataset.status);if(!TECH_BY_ID[id]||![0,1,2,3].includes(st))return;state.techniques[id]={...(state.techniques[id]||{}),status:st,updated:isoLocalDate()};save();render();notifySaved(`${TECH_BY_ID[id].name}: ${TECH_STATUS[st]}.`);return;}
 if(action==='techFocus'){const id=btn.dataset.id;if(!TECH_BY_ID[id])return;const cur=state.techniques[id]||{status:0};if(!cur.focus&&techniqueSummary(state.techniques).focus.length>=5){notify('Máximo de 5 técnicas em foco. Tire uma antes.');return;}state.techniques[id]={...cur,status:techniqueStatus(state.techniques,id),focus:!cur.focus};if(!state.techniques[id].focus)delete state.techniques[id].focus;save();render();return;}
 if(action==='pickAdd'){const k=btn.dataset.picker;if(!diaryDraft[k])return;const sel=document.getElementById('pick-'+k);const v=sel?.value;if(!v)return;if(diaryDraft[k].length>=30){notify('Limite de 30 itens por lista.');return;}if(k==='worked'&&diaryDraft[k].includes(v)){notify('Técnica já adicionada.');return;}diaryDraft[k].push(v);refreshChips(k);return;}
 if(action==='pickRemove'){const k=btn.dataset.picker,i=Number(btn.dataset.index);if(!diaryDraft[k])return;diaryDraft[k].splice(i,1);refreshChips(k);return;}
 if(action==='promoDelete'){if(!confirm('Apagar este registro de graduação?'))return;state.belt.promotions=state.belt.promotions.filter(p=>p.id!==btn.dataset.id);syncProfileBelt();save();render();return;}
 if(action==='goalToggle'){const g=state.belt.goals.find(x=>x.id===btn.dataset.id);if(g){g.done=!g.done;save();render();}return;}
 if(action==='goalDelete'){state.belt.goals=state.belt.goals.filter(x=>x.id!==btn.dataset.id);save();render();return;}
 if(action==='jumpBackup'||action==='jumpHistory'){const el=document.getElementById(action==='jumpBackup'?'settings-data':'diary-history-section');if(el){el.scrollIntoView({behavior:'instant',block:'start'});el.focus({preventScroll:true});}return;}
 if(action==='navigate'){if(btn.dataset.to==='habilidades')selectedTrack=null;go(btn.dataset.to);return;}
 if(action==='calendar'){const url=calendarUrl(state.reminders);if(!url){notify('Configure os dias e o horário antes.');return;}window.open(url,'_blank','noopener,noreferrer');return;}
 if(action==='calendarIcs'){const ics=calendarIcs(state.reminders);if(!ics){notify('Configure os dias e o horário antes.');return;}download('calistenia-bjj-treinos.ics',ics,'text/calendar;charset=utf-8');notify('Arquivo de calendário gerado.');return;}
 if(action==='notifications'){if(typeof Notification==='undefined'){notify('Este navegador não oferece notificações neste contexto. Use a Agenda.');return;}Notification.requestPermission().then(p=>{state.reminders.notify=p==='granted';save();notify(p==='granted'?'Avisos permitidos com app aberto.':'Notificações não foram permitidas. Use a Agenda.');}).catch(()=>notify('Não foi possível ativar os avisos.'));return;}
 if(action==='workPause'){if(physicalAutoActive())return;const s=ensureWorkoutRuntime();if(s?.running){workoutClock=pauseWorkoutClock(s,observedClock());keepAwake(false);save();sessionTick();}return;}
 if(action==='workResume'){if(physicalAutoActive())return;const s=ensureWorkoutRuntime();if(!s||s.running)return;if(s.pending){notify('Confira o intervalo antes de retomar.');return;}workoutClock=resumeWorkoutClock(s,observedClock());save();keepAwake(true);sessionTick();return;}
 if(action==='resolveWorkClock'){const s=ensureWorkoutRuntime(),value=document.getElementById('work-gap-seconds')?.value;if(!s?.pending||value===undefined||value===''){notify('Informe segundos válidos, inclusive zero.');return;}try{workoutClock=resolveWorkoutClock(s,Number(value),true,observedClock());document.getElementById('work-gap-seconds').value='';save();sessionTick();notifySaved('Tempo confirmado. Retome quando estiver pronto.');}catch(e){notify(e.message);}return;}
 if(action==='restStart'){if(physicalAutoActive())return;const w=state.workout;if(w&&startPhysicalRest(w.rest||60)){save();sessionTick();}return;}
 if(action==='restResume'){const s=ensureWorkoutRuntime();if(s&&!s.pending&&physicalRest?.remainingMs>0){physicalRest=resumeRest(physicalRest,observedClock());unlockTimerAudio();save();sessionTick();}return;}
 if(action==='restAdd'){const s=ensureWorkoutRuntime();if(s&&!s.pending&&physicalRest?.remainingMs>0){physicalRest=observeRest(physicalRest,observedClock()).timer;physicalRest=extendRest(physicalRest);save();sessionTick();}return;}
 if(action==='restSet'){if(physicalAutoActive())return;const w=state.workout,sec=Number(btn.dataset.sec);if(w&&REST_OPTIONS.includes(sec)){w.rest=sec;if(!physicalIntervals)intervalConfig.physical.rest=String(sec);save();render();}return;}
 if(action==='restStop'){if(state.workout){stopPhysicalRest();save();sessionTick();}return;}
 if(action==='skillView'){selectedTrack=btn.dataset.id;render();window.scrollTo(0,0);return;}
 if(action==='skillsBack'){selectedTrack=null;render();window.scrollTo(0,0);return;}
 if(action==='skillNext'){
  const track=TRACKS.find(t=>t.id===btn.dataset.id);if(!track)return;const ix=skillIndex(state.skills,track),ex=BY_ID[track.stages[ix]?.id];
  if(!ex||!stageAllowed(ex,state.profile)||avoidedIds(injs()).has(ex.id)||state.profile.readiness<=2){notify('Esta etapa não está disponível neste perfil ou condição registrada.');return;}
  if(!document.getElementById('skill-check1')?.checked||!document.getElementById('skill-check2')?.checked){notify('Confirme os dois critérios antes de avançar.');return;}
  if(!confirm('Registrar domínio desta etapa? Esta marcação é manual e não equivale a avaliação profissional.'))return;
  state.skills=state.skills||{};state.skills[track.id]=ix+1;save();render();notifySaved('Etapa registrada! +40 XP.');return;
 }
 if(action==='skillBackStep'){
  const track=TRACKS.find(t=>t.id===btn.dataset.id);if(!track)return;const ix=skillIndex(state.skills,track);
  if(ix>0&&confirm('Voltar uma etapa desta trilha? Os treinos já registrados continuarão salvos.')){state.skills[track.id]=ix-1;save();render();}return;
 }

 if(action==='exercise'){if(!Object.hasOwn(BY_ID,btn.dataset.id))return;if(!selectedExercise){exerciseReturn=tab;exerciseOrigin=detailOrigin(btn);}pauseIntervalsForNavigation('exercicios');selectedExercise=btn.dataset.id;tab='exercicios';render();window.scrollTo(0,0);return;}
 if(action==='backExercise'){const origin=exerciseOrigin;selectedExercise=null;returnFromDetail(origin,exerciseReturn);return;}
 if(['editCustom','customAdd','customUp','customDown','customRemove','saveCustom','cancelCustom','startCustom'].includes(action)){
  if(state.workout)return;
  if(action==='editCustom'){customDraft=state.customRoutine?structuredClone(state.customRoutine):{title:'Meu treino',rows:[]};render();return;}
  if(action==='cancelCustom'){customDraft=null;render();return;}
  if(action==='startCustom'){const r=state.customRoutine;if(!r||r.rows.some(x=>!customEligible(BY_ID[x.id]))){notify('Confira o perfil, equipamentos e restrições antes de iniciar.');return;}state.workout={index:-1,day:{title:r.title,ids:r.rows.map(x=>x.id),sets:r.rows.map(x=>x.sets)},startedAt:Date.now(),resumeAt:Date.now(),elapsedMs:0,paused:false,restUntil:0,completed:{}};ensureWorkoutRuntime(true);save();render();window.scrollTo(0,0);return;}
  const d=customDraft;if(!d)return;
  if(action==='customAdd'){const id=document.getElementById('custom-add')?.value;if(!customEligible(BY_ID[id])||d.rows.length>=12||d.rows.some(x=>x.id===id)){notify('Escolha um exercício disponível.');return;}d.rows.push({id,sets:1});}
  if(['customUp','customDown','customRemove'].includes(action)){const i=Number(btn.dataset.i);if(!d.rows[i])return;if(action==='customRemove')d.rows.splice(i,1);else{const j=i+(action==='customUp'?-1:1);if(d.rows[j])[d.rows[i],d.rows[j]]=[d.rows[j],d.rows[i]];}}
  if(action==='saveCustom'){d.title=d.title.trim();if(!validCustomRoutine(d,BY_ID)){notify('Informe nome e ao menos um exercício.');return;}const previous=state.customRoutine;state.customRoutine=structuredClone(d);if(!save()){state.customRoutine=previous;notify('Não foi possível gravar. A edição continua nesta aba.');return;}customDraft=null;notifySaved('Treino personalizado salvo no aparelho.');}
  render();return;
 }
 if(action==='startWorkout'){const idx=Number(btn.dataset.index),day=currentPlan().days[idx];if(!day||!day.items.length)return;state.workout={index:idx,day:{title:day.title,ids:day.items.map(e=>e.id)},startedAt:Date.now(),resumeAt:Date.now(),elapsedMs:0,paused:false,restUntil:0,completed:{}};ensureWorkoutRuntime(true);save();render();window.scrollTo(0,0);return;}
 if(action==='leaveWorkout'){keepAwake(false);go('inicio');return;}
 if(action==='cancelWorkout'){if(confirm('Descartar este treino sem salvá-lo?')){syncWorkoutFields();const draft=state.workout;state.workout=null;keepAwake(false);if(!save()){state.workout=draft;ensureWorkoutRuntime();notify('Não foi possível descartar a sessão. Rascunho preservado.');return;}render();}return;}
 if(action==='setPlus'||action==='setMinus'){
  if(physicalAutoActive())return;const i=Number(btn.dataset.index),ex=activeWorkoutDay()?.items[i];if(!ex)return;
  const prior=Number(state.workout.completed[i]||0),next=Math.min(ex.sets,Math.max(0,prior+(action==='setPlus'?1:-1)));if(next<prior&&seriesDraft[i]?.some(x=>x.n>next)){if(!confirm('Retirar esta série e seus detalhes informados?'))return;seriesDraft[i]=seriesDraft[i].filter(x=>x.n<=next);if(!seriesDraft[i].length)delete seriesDraft[i];}state.workout.completed[i]=next;{const w=state.workout,d0=activeWorkoutDay(),all=Object.values(w.completed).reduce((n,v)=>n+Number(v||0),0)>=d0.items.reduce((n,e)=>n+e.sets,0),r=restFor(ex,w.rest||60);if(action==='setPlus'&&next>prior&&!all&&r>15&&!ensureWorkoutRuntime()?.pending){startPhysicalRest(r);}else if(action==='setMinus'||all){stopPhysicalRest();}}save();sessionTick();updateWorkoutChecklist();return;
 }
 if(action==='finishWorkout'){
  if(!state.workout)return;if(document.querySelector('#series-rows input:invalid')){notify('Revise os valores de séries antes de salvar.');document.querySelector('#series-rows input:invalid')?.reportValidity();return;}if(physicalAutoActive()){notify('Encerre o timer por tempo antes de salvar.');return;}const clock=sampleWorkout();if(clock?.pending){notify('Confirme o intervalo antes de salvar a sessão.');sessionTick();return;}keepAwake(false);const day=activeWorkoutDay();if(!day)return;const dur=Number(document.getElementById('work-duration')?.value),effort=optionalInteger(document.getElementById('work-rpe')?.value,10,1),note=String(document.getElementById('work-notes')?.value||'').trim().slice(0,1000);
  const items=day.items.map((ex,i)=>({id:ex.id,name:ex.name,done:Number(state.workout.completed[i]||0),planned:ex.sets,dose:ex.dose,...(seriesDraft[i]?.length?{series:structuredClone(seriesDraft[i])}:{})}));
  if(!items.some(item=>item.done>0)){notify('Marque pelo menos uma série realizada.');return;}
  const record={id:crypto.randomUUID?.()||String(Date.now()),type:'fisico',date:isoLocalDate(),title:day.title,duration:dur,...(effort.value===undefined?{}:{rpe:effort.value}),note,items,elapsedSeconds:Math.floor(activeMs()/1000)};
  if(!Number.isInteger(dur)||!validateSession(record)||!effort.ok){notify('Informe duração inteira de 1 a 300 minutos e esforço opcional válido.');return;}
  const before=gamification(state.history,state.skills,state.profile.days).xp;syncWorkoutFields();const draft=state.workout;state.history.push(record);state.workout=null;if(!save()){state.history.pop();state.workout=draft;ensureWorkoutRuntime();notify('Não foi possível gravar a sessão. Rascunho preservado nesta aba; confira o armazenamento e tente novamente.');return;}go('evolucao');notifySaved('Sessão salva! +'+Math.max(0,gamification(state.history,state.skills,state.profile.days).xp-before)+' XP.');return;
 }
 if(action==='export'){backupJson().then(({json,summary,sourceRaw,emergency})=>{download(backupName(emergency),json,'application/json');markBackup(summary,sourceRaw,emergency);notify(`${emergency?'Backup de emergência':'Backup'} gerado · ${backupSummaryText(summary)}. Confira Downloads.`);render();}).catch(backupFailed);return;}
 if(action==='csv'){download(`calistenia-bjj-historico-${isoLocalDate()}.csv`,serializeHistoryCsv(state.history),'text/csv;charset=utf-8');notify('Histórico CSV gerado.');return;}
 if(action==='downloadMonthComparison'){const c=monthlyComparison(state.history,reportMonth);if(!c.selected)return;download(`bjj-evolucao-comparacao-${reportMonth}.html`,monthlyComparisonHtml(c),'text/html;charset=utf-8');notify('Comparação privada gerada. Confira Downloads.');return;}
 if(action==='downloadMonthReport'){download(`bjj-evolucao-resumo-${reportMonth}.html`,monthReportHtml(monthReport(state.history,reportMonth)),'text/html;charset=utf-8');notify('Resumo mensal privado gerado. Confira Downloads.');return;}
 if(action==='historyMore'){historyLimit+=24;refreshFullHistory();return;}
 if(action==='historyCsv'){const rows=fullHistoryMatches();if(!rows.length)return;download(`bjj-evolucao-selecao-${isoLocalDate()}.csv`,serializeHistoryCsv(rows),'text/csv;charset=utf-8');notify(`CSV gerado com ${rows.length} registros selecionados.`);return;}
 if(action==='clear'){if(confirm('Apagar TODOS os registros e o perfil deste navegador? Fotos próprias e rascunho local serão mantidos; use os controles individuais no Diário e nas fotos para removê-los. Essa ação não pode ser desfeita sem backup.')){customDraft=null;state=freshState();save();notifySaved('Dados apagados neste navegador.');go('inicio');}return;}
 if(action==='install'){if(installPrompt){installPrompt.prompt();installPrompt.userChoice.finally(()=>installPrompt=null);}else{notify('Android: Chrome → menu ⋮ → Adicionar à tela inicial. iPhone/iPad: Safari → Compartilhar → Adicionar à Tela de Início.');}return;}
 if(action==='timerStart'){if(!timer.started)timerSetup();timer=startRounds(timer,observedClock());unlockTimerAudio();syncTimerUI();return;}
 if(action==='timerPause'){if(timer.running){timer=pauseRounds(timer,observedClock());syncTimerUI();}return;}
 if(action==='timerReset'){timerSetup();return;}
});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(reg=>{const ready=()=>notify('Atualização pronta. Salve o treino e feche todas as abas do app para atualizar.');if(reg.waiting&&navigator.serviceWorker.controller)ready();reg.addEventListener('updatefound',()=>{const worker=reg.installing;if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)ready();});});}).catch(()=>{}));}
// CSP não permite handlers de erro inline; preservar comportamento do cartão.
document.addEventListener('error',event=>{const img=event.target;if(img instanceof HTMLImageElement&&img.hasAttribute('data-hide-on-error'))img.hidden=true;},true);
render();
if(restoreLock)recoverRestore();
window.addEventListener('focus',()=>{sessionTick();reminderCheck();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelIntervalAudio();interruptPhysicalForHidden();if(physicalIntervals?.status==='running'){physicalIntervals=interruptIntervals(physicalIntervals,'oculto');keepAwake(false);}pauseFreeInterval('oculto',true);if(timer.running)timer=pauseRounds(timer,observedClock(),'oculto');if(calTimer.running)calTimer=pauseRest(calTimer,observedClock(),'oculto');syncTimerUI();calTick();}else{const s=ensureWorkoutRuntime();if(s?.pending)workoutClock=refreshWorkoutEstimate(s,observedClock());sessionTick();reminderCheck();}});
window.addEventListener('pagehide',()=>{cancelIntervalAudio();interruptPhysicalForHidden();if(physicalIntervals?.status==='running')physicalIntervals=interruptIntervals(physicalIntervals,'oculto');pauseFreeInterval('oculto',true);keepAwake(false);});

// Experimento: foco por teclado não deve ficar sob cabeçalho/nav fixa; respeita reduce.
document.addEventListener('focusin',event=>{const el=event.target;if(!(el instanceof HTMLElement)||!el.closest('#content')||!el.matches('button,a[href],input,select,textarea,summary,[tabindex="0"]')||!el.matches(':focus-visible'))return;requestAnimationFrame(()=>{if(document.activeElement!==el)return;const r=el.getBoundingClientRect(),top=(document.querySelector('.topbar')?.getBoundingClientRect().bottom||0)+8,bottom=(document.querySelector('.bottom-nav')?.getBoundingClientRect().top||innerHeight)-8;if(bottom<=top)return;const delta=r.height>bottom-top?r.top-top:r.bottom>bottom?r.bottom-bottom:r.top<top?r.top-top:0;if(delta)window.scrollBy({top:delta,behavior:'instant'});});});
