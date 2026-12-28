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
