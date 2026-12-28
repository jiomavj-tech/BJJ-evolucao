import {TECH_BY_ID} from './techniques.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const validMonth=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const mins=s=>Number.isFinite(Number(s.duration))?Math.max(0,Number(s.duration)):0;
/** Resumo somente de registros feitos; não inclui nome, anotação nem parceiros. */
export function monthReport(history,month){
 if(!validMonth(month))throw Error('Mês inválido');
 const rows=(history||[]).filter(s=>['bjj','fisico'].includes(s.type)&&typeof s.date==='string'&&s.date.startsWith(month+'-'));
 const bjj=rows.filter(s=>s.type==='bjj'),physical=rows.filter(s=>s.type==='fisico');
 const effort=rows.filter(s=>Number.isInteger(s.rpe)&&s.rpe>=1&&s.rpe<=10).map(s=>s.rpe),tech={};
 for(const s of bjj)for(const id of new Set(s.worked||[]))if(Object.hasOwn(TECH_BY_ID,id))tech[id]=(tech[id]||0)+1;
 const top=Object.entries(tech).map(([id,count])=>({id,name:TECH_BY_ID[id].name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'pt-BR')).slice(0,10);
 return {month,total:rows.length,days:new Set(rows.map(s=>s.date)).size,minutes:rows.reduce((n,s)=>n+mins(s),0),bjj:bjj.length,bjjMinutes:bjj.reduce((n,s)=>n+mins(s),0),physical:physical.length,physicalMinutes:physical.reduce((n,s)=>n+mins(s),0),rounds:bjj.reduce((n,s)=>n+(Number.isInteger(s.rounds)&&s.rounds>=0?s.rounds:0),0),avgRpe:effort.length?Math.round(effort.reduce((n,x)=>n+x,0)/effort.length*10)/10:null,rpeCount:effort.length,top};
}
export function monthReportHtml(r){
 const number=n=>Number(n).toLocaleString('pt-BR');
 const metrics=[['Treinos de jiu-jitsu',r.bjj],['Minutos de jiu-jitsu',r.bjjMinutes],['Sessões físicas',r.physical],['Minutos de preparação física',r.physicalMinutes],['Total de minutos',r.minutes],['Dias com registro',r.days],['Rolas registradas',r.rounds],['Esforço médio (1–10)',r.avgRpe===null?'Sem registro':number(r.avgRpe)+' ('+r.rpeCount+' registros)']];
 return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BJJ Evolução — Resumo mensal</title><style>body{font:16px/1.55 system-ui,sans-serif;color:#17251b;margin:28px auto;max-width:720px;padding:0 18px}h1{line-height:1.2}table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #bacbbd;text-align:left}th:last-child,td:last-child{text-align:right}small{color:#435649}@media print{body{margin:0;max-width:none}tr{break-inside:avoid}}</style></head><body><h1>BJJ Evolução · Resumo mensal</h1><p>Período: ${esc(r.month.slice(5)+'/'+r.month.slice(0,4))}</p><table><thead><tr><th>Indicador</th><th>Registro</th></tr></thead><tbody>${metrics.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(typeof v==='number'?number(v):v)}</td></tr>`).join('')}</tbody></table><h2>Técnicas anotadas em aula</h2>${r.top.length?`<table><thead><tr><th>Técnica</th><th>Aulas</th></tr></thead><tbody>${r.top.map(t=>`<tr><td>${esc(t.name)}</td><td>${t.count}</td></tr>`).join('')}</tbody></table>`:'<p>Nenhuma técnica anotada em aula nesse período.</p>'}<p><small>Apenas registros do diário local, sem nomes, notas ou parceiros. Não avalia graduação nem recomenda carga. Para imprimir ou salvar em PDF, use a opção de impressão do navegador.</small></p></body></html>`;
}
