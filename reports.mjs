import {TECH_BY_ID} from './techniques.mjs';
import {submissionCoverage} from './bjj.mjs';
import {countsCoverage,formatCoverageCount} from './count-coverage.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const validMonth=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const mins=s=>Number.isFinite(Number(s.duration))?Math.max(0,Number(s.duration)):0;
/** Resumo somente de registros feitos; não inclui nome, anotação nem parceiros. */
export function monthReport(history,month,now=new Date()){
 if(!validMonth(month))throw Error('Mês inválido');
 const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`,selected=(history||[]).filter(s=>['bjj','fisico'].includes(s.type)&&typeof s.date==='string'&&s.date.startsWith(month+'-'));
 const rows=selected.filter(s=>s.date<=today),futureExcluded=selected.length-rows.length;
 const bjj=rows.filter(s=>s.type==='bjj'),physical=rows.filter(s=>s.type==='fisico'),measurements=countsCoverage(bjj);
 const ratings=list=>list.filter(s=>Number.isInteger(s.rpe)&&s.rpe>=1&&s.rpe<=10).map(s=>s.rpe);
 const summarizeEffort=list=>{const values=ratings(list);return {n:values.length,population:list.length,mean:values.length?Math.round(values.reduce((n,x)=>n+x,0)/values.length*10)/10:null}};
 const effort=ratings(rows),effortByType={bjj:summarizeEffort(bjj),physical:summarizeEffort(physical)},tech={};
 for(const s of bjj)for(const id of new Set(s.worked||[]))if(Object.hasOwn(TECH_BY_ID,id))tech[id]=(tech[id]||0)+1;
 const top=Object.entries(tech).map(([id,count])=>({id,name:TECH_BY_ID[id].name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'pt-BR')).slice(0,10);
 return {month,asOf:today,futureExcluded,submissions:submissionCoverage(bjj),total:rows.length,days:new Set(rows.map(s=>s.date)).size,minutes:rows.reduce((n,s)=>n+mins(s),0),bjj:bjj.length,bjjMinutes:bjj.reduce((n,s)=>n+mins(s),0),physical:physical.length,physicalMinutes:physical.reduce((n,s)=>n+mins(s),0),rounds:measurements.rounds.total??0,measurements,avgRpe:effort.length?Math.round(effort.reduce((n,x)=>n+x,0)/effort.length*10)/10:null,rpeCount:effort.length,effortByType,top};
}
export function monthReportHtml(r){
 const number=n=>Number(n).toLocaleString('pt-BR');
 const effortLabel=x=>x.mean===null?'Sem medida ('+x.n+'/'+x.population+')':number(x.mean)+' ('+x.n+'/'+x.population+' informados)';
 const metrics=[['Treinos de jiu-jitsu',r.bjj],['Minutos de jiu-jitsu',r.bjjMinutes],['Sessões físicas',r.physical],['Minutos de preparação física',r.physicalMinutes],['Total de minutos',r.minutes],['Dias com registro',r.days],['Rolas (campos preenchidos)',formatCoverageCount(r.measurements.rounds)],['Raspagens (campos preenchidos)',formatCoverageCount(r.measurements.sweeps)],['Passagens (campos preenchidos)',formatCoverageCount(r.measurements.passes)],['Quedas (campos preenchidos)',formatCoverageCount(r.measurements.takedowns)],['Esforço médio (1–10)',r.avgRpe===null?'Sem registro':number(r.avgRpe)+' ('+r.rpeCount+'/'+r.total+' informados)'],['Esforço BJJ (1–10)',effortLabel(r.effortByType.bjj)],['Esforço físico (1–10)',effortLabel(r.effortByType.physical)],['Aulas com registro integral de finalizações',r.submissions.sessionsComplete],['Aulas legadas sem informação',r.submissions.legacyUnknown],['Aulas parciais/não registradas',r.submissions.incompleteSessions],['Rolas na amostra completa',r.submissions.roundsTracked],['Média aplicada/sofrida por rola',r.submissions.roundsTracked?number(Math.round(r.submissions.trackedGiven/r.submissions.roundsTracked*10)/10)+' / '+number(Math.round(r.submissions.trackedTaken/r.submissions.roundsTracked*10)/10):'Sem amostra completa']];
 return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BJJ Evolução — Resumo mensal</title><style>body{font:16px/1.55 system-ui,sans-serif;color:#17251b;margin:28px auto;max-width:720px;padding:0 18px}h1{line-height:1.2}table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #bacbbd;text-align:left}th:last-child,td:last-child{text-align:right}small{color:#435649}@media print{body{margin:0;max-width:none}tr{break-inside:avoid}}</style></head><body><h1>BJJ Evolução · Resumo mensal</h1><p>Período: ${esc(r.month.slice(5)+'/'+r.month.slice(0,4))} · até ${esc(r.asOf.split('-').reverse().join('/'))}</p>${r.futureExcluded?`<p>${r.futureExcluded} registro(s) com data futura ficaram fora dos totais, sem serem apagados.</p>`:''}<table><thead><tr><th>Indicador</th><th>Registro</th></tr></thead><tbody>${metrics.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(typeof v==='number'?number(v):v)}</td></tr>`).join('')}</tbody></table><h2>Técnicas anotadas em aula</h2>${r.top.length?`<table><thead><tr><th>Técnica</th><th>Aulas</th></tr></thead><tbody>${r.top.map(t=>`<tr><td>${esc(t.name)}</td><td>${t.count}</td></tr>`).join('')}</tbody></table>`:'<p>Nenhuma técnica anotada em aula nesse período.</p>'}<p><small>Apenas registros do diário local, sem nomes, notas ou parceiros. Campos opcionais em branco não são zero; os valores históricos existentes foram mantidos, sem presumir como foram preenchidos. Médias de finalização só nas aulas explicitamente registradas por inteiro e com rolas; histórico legado ou parcial não entra na amostra de finalizações. Esforço é percepção anotada, não medida fisiológica: registros antigos podem ter valores pré-preenchidos. Não avalia graduação nem recomenda carga. Para imprimir ou salvar em PDF, use a opção de impressão do navegador.</small></p></body></html>`;
}


// Comparação descritiva por datas civis. Dias sem registro não significam descanso.
const compareToday=d=>`${String(d.getFullYear()).padStart(4,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const monthDays=ym=>{const [year,m]=ym.split('-').map(Number);return m===2?(year%4===0&&(year%100!==0||year%400===0)?29:28):[4,6,9,11].includes(m)?30:31;};
function predecessor(ym){const [y,m]=ym.split('-').map(Number);if(m===1&&y===0)return null;return m===1?`${String(y-1).padStart(4,'0')}-12`:`${String(y).padStart(4,'0')}-${String(m-1).padStart(2,'0')}`;}
const rangeOf=(month,days)=>({month,from:month+'-01',to:month+'-'+String(days).padStart(2,'0'),calendarDays:days});
const comparableAverage=(values)=>values.length?Math.round(values.reduce((n,v)=>n+v,0)/values.length*10)/10:null;
const sample=(values,population)=>({n:values.length,population,total:values.length?values.reduce((n,v)=>n+v,0):null,mean:comparableAverage(values)});
const durationValues=rows=>rows.filter(s=>(typeof s.duration==='number'||typeof s.duration==='string'&&s.duration.trim()!=='')&&Number.isFinite(Number(s.duration))&&Number(s.duration)>0&&Number(s.duration)<=300).map(s=>Number(s.duration));
const rpeValues=rows=>rows.filter(s=>Number.isInteger(s.rpe)&&s.rpe>=1&&s.rpe<=10).map(s=>s.rpe);
const rollValues=rows=>rows.filter(s=>Number.isInteger(s.rounds)&&s.rounds>=0&&s.rounds<=30).map(s=>s.rounds);
function periodSummary(history,range){
 const rows=history.filter(s=>s&&['bjj','fisico'].includes(s.type)&&typeof s.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(s.date)&&s.date>=range.from&&s.date<=range.to);
 const bjj=rows.filter(s=>s.type==='bjj'),physical=rows.filter(s=>s.type==='fisico'),daysRecorded=new Set(rows.map(s=>s.date)).size;
 return {...range,sessions:rows.length,bjj:bjj.length,physical:physical.length,daysRecorded,daysWithoutRecord:range.calendarDays-daysRecorded,
   duration:sample(durationValues(rows),rows.length),bjjDuration:sample(durationValues(bjj),bjj.length),physicalDuration:sample(durationValues(physical),physical.length),
   rounds:sample(rollValues(bjj),bjj.length),rpe:sample(rpeValues(rows),rows.length),bjjRpe:sample(rpeValues(bjj),bjj.length),physicalRpe:sample(rpeValues(physical),physical.length),restDays:null};
}
/** Mês aberto compara dias equivalentes do anterior; fechamento usa os dois meses completos. */
export function monthlyComparison(history,month,now=new Date()){
 if(!validMonth(month)||Number.isNaN(now.valueOf()))throw Error('Mês ou data de referência inválidos');
 const today=compareToday(now),current=today.slice(0,7),h=Array.isArray(history)?history:[],prior=predecessor(month);
 const futureExcluded=h.filter(s=>s&&['bjj','fisico'].includes(s.type)&&typeof s.date==='string'&&s.date.startsWith(month+'-')&&s.date>today).length;
 if(month>current)return {status:'futuro',month,today,selected:null,previous:null,futureExcluded,unequalDays:false};
 const partial=month===current,days=partial?Number(today.slice(8)):monthDays(month),selected=periodSummary(h,rangeOf(month,days));
 const previous=prior?periodSummary(h,rangeOf(prior,partial?Math.min(days,monthDays(prior)):monthDays(prior))):null;
 return {status:partial?'em curso':'fechado',month,today,selected,previous,futureExcluded,unequalDays:!!previous&&selected.calendarDays!==previous.calendarDays};
}
const numberPt=(n,decimal=false)=>n===null?'—':Number(n).toLocaleString('pt-BR',decimal?{minimumFractionDigits:1,maximumFractionDigits:1}:{maximumFractionDigits:1});
const asSample=(s,field,decimal=false)=>s.population===0?'Sem registros':(s[field]===null?'Sem medida':numberPt(s[field],decimal))+' ('+s.n+'/'+s.population+')';
export function comparisonPeriodLabel(p){return p?p.from.split('-').reverse().join('/')+' a '+p.to.split('-').reverse().join('/'):'Sem período anterior';}
export const COMPARISON_NOTE='Dias sem registro não significam dias de descanso: não há registro explícito de descanso neste relatório. As médias descrevem apenas medidas anotadas (n/total de registros pertinentes); não estimam dias faltantes, lesões nem recomendam carga.';
export function comparisonDescription(c){
 if(c.status==='futuro')return 'Mês futuro ainda não observado. Nenhum período foi contado.';
 let base=c.status==='em curso'?'Mês em curso, até hoje (o dia atual ainda pode mudar). Anterior até o mesmo dia do mês, quando disponível.':'Meses fechados: os dois intervalos completos.';
 if(c.unequalDays)base+=' Os intervalos têm números de dias diferentes; observe as datas antes de comparar totais.';
 if(!c.selected.sessions||c.previous&&!c.previous.sessions)base+=' Há período sem registro, não necessariamente sem treino.';
 return base;
}
export function comparisonRows(c){
 if(!c.selected)return [];
 const row=(label,fn)=>({label,selected:fn(c.selected),previous:c.previous?fn(c.previous):'—'});
 return [
  row('Dias observados',p=>numberPt(p.calendarDays)),row('Dias com registro',p=>numberPt(p.daysRecorded)),
  row('Dias sem registro',p=>numberPt(p.daysWithoutRecord)),row('Sessões registradas',p=>numberPt(p.sessions)),
  row('BJJ / físico',p=>numberPt(p.bjj)+' / '+numberPt(p.physical)),
  row('Duração total (min)',p=>asSample(p.duration,'total')),
  row('Duração média (min)',p=>asSample(p.duration,'mean',true)),
  row('Minutos BJJ',p=>asSample(p.bjjDuration,'total')),row('Minutos físicos',p=>asSample(p.physicalDuration,'total')),
  row('Rolas registradas',p=>asSample(p.rounds,'total')),row('Rolas/aula medida',p=>asSample(p.rounds,'mean',true)),
  row('RPE médio (1–10)',p=>asSample(p.rpe,'mean',true)),row('RPE BJJ',p=>asSample(p.bjjRpe,'mean',true)),
  row('RPE físico',p=>asSample(p.physicalRpe,'mean',true))];
}
export function monthlyComparisonHtml(c){
 const rows=comparisonRows(c);
 return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BJJ Evolução — Comparação mensal privada</title><style>body{font:16px/1.5 system-ui,sans-serif;color:#17251b;margin:24px auto;max-width:760px;padding:0 14px}table{table-layout:fixed;width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #bacbbd;text-align:left;overflow-wrap:anywhere}th:first-child{width:40%}td:not(:first-child){text-align:right}small{color:#435649}@media print{body{margin:0;max-width:none}tr{break-inside:avoid}}</style></head><body><h1>BJJ Evolução · Comparação mensal</h1><p>${esc(comparisonDescription(c))}</p>${c.futureExcluded?`<p>${numberPt(c.futureExcluded)} registro(s) com data futura foram mantidos no histórico e não entram nos totais.</p>`:''}${rows.length?`<table><thead><tr><th scope="col">Indicador</th><th scope="col">Selecionado<br><small>${esc(comparisonPeriodLabel(c.selected))}</small></th><th scope="col">Anterior<br><small>${esc(comparisonPeriodLabel(c.previous))}</small></th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r.label)}</th><td>${esc(r.selected)}</td><td>${esc(r.previous)}</td></tr>`).join('')}</tbody></table>`:''}<p>${esc(COMPARISON_NOTE)}</p><p><small>Relatório privado, sem nomes, parceiros, anotações ou identificadores. Gerado apenas dos registros locais; este arquivo não envia dados.</small></p></body></html>`;
}
