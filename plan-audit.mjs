/** Auditoria somente de cálculo, sem alteração de dados.
 * A agenda é intenção; diário é registro; associação ao horário exige confirmação. */
import {occurrences, iso, slotMinutes, REASONS} from './schedule.mjs';
const minutes=s=>{const [h,m]=s.split(':').map(Number);return 60*h+m;};
const time=(o,m)=>{const d=new Date(o.date+'T00:00:00');d.setMinutes(m);return d;};
const due=(o,n)=>time(o,minutes(o.slot.start)+slotMinutes(o.slot))<=n;
const begun=(o,n)=>time(o,minutes(o.slot.start))<=n;
const signature=o=>JSON.stringify([o.date,o.slot.kind,o.slot.start,o.slot.end,o.slot.label||'']);
const index=(p,h,n)=>{
 const all=occurrences(p,p?.start,p?.end), days=new Map(), ids=new Map(), links=new Map();
 for(const s of h||[]){
  if(!s||typeof s.id!=='string'||!s.id||s.date>iso(n))continue;
  const a=ids.get(s.id)||[];a.push(s);ids.set(s.id,a);
 }
 for(const [id,ls] of ids)if(ls.length===1){const s=ls[0],k=s.date+'|'+s.type;const ar=days.get(k)||[];ar.push(id);days.set(k,ar);}
 // Reserve all explicit links, including orphan, duplicate and invalid ones.
 const byKey=new Map(all.map(o=>[o.key,o])),keyCounts=new Map();for(const o of all)keyCounts.set(o.key,(keyCounts.get(o.key)||0)+1);
 for(const [key,l] of Object.entries(p?.log||{}))if(l?.s==='feito'&&typeof l.id==='string'){
  const a=links.get(l.id)||[];a.push(key);links.set(l.id,a);
 }
 return {all,days,ids,links,byKey,keyCounts};
};
export function auditPlan(p,h,n=new Date(),from=p?.start,to=p?.end){
 const {all,days,ids,links,byKey,keyCounts}=index(p,h,n);
 if(p){from=from>p.start?from:p.start;to=to<p.end?to:p.end;}
 const rows=all.filter(o=>o.date>=from&&o.date<=to).map(o=>{
  const l=p?.log?.[o.key],base={...o};
  const pendingStatus=due(o,n)?'pendente':begun(o,n)?'em_andamento':'previsto';
  if(keyCounts.get(o.key)!==1)return {...base,status:pendingStatus,review:true,hasLink:!!l,linkIssue:'horário duplicado no plano'};
  if(o.date>iso(n))return {...base,status:'previsto'};
  if(l?.s==='nao')return {...base,status:'nao',reason:Object.hasOwn(REASONS,l.r)?l.r:null};
  if(l?.s==='feito'){
   const matches=ids.get(l.id)||[];
   if(matches.length===1&&links.get(l.id)?.length===1&&matches[0].date===o.date&&matches[0].type===o.slot.kind)
    return {...base,status:'confirmado',sessionId:l.id};
   return {...base,status:pendingStatus,review:true,hasLink:true,linkIssue:matches.length!==1?'registro ausente ou ID ambíguo':links.get(l.id)?.length!==1?'registro vinculado mais de uma vez':'data ou modalidade diferente'};
  }
  const candidateIds=(days.get(o.date+'|'+o.slot.kind)||[]).filter(id=>!links.has(id));
  return {...base,status:pendingStatus,candidateIds};
 });
 const confirmed=rows.filter(o=>o.status==='confirmado'), confirmedIds=new Set(confirmed.map(o=>o.sessionId));
 const eligible=rows.filter(o=>!['previsto','em_andamento'].includes(o.status));
 const registered=[...ids.values()].filter(x=>x.length===1&&x[0].date>=from&&x[0].date<=to);
 const ambiguousIds=[...ids.values()].filter(x=>x.length>1&&x.some(s=>s.date>=from&&s.date<=to)).length;
 const missed=rows.filter(o=>o.status==='nao').length,pending=rows.filter(o=>o.status==='pendente').length;
 const orphans=Object.entries(p?.log||{}).filter(([key])=>!byKey.has(key)).map(([key,l])=>({key,status:l.s}));
 return {rows,orphans,total:rows.length,confirmed:confirmed.length,missed,pending,review:rows.filter(o=>o.review).length+orphans.length,eligible:eligible.length,planned:rows.filter(o=>o.status==='previsto').length,inProgress:rows.filter(o=>o.status==='em_andamento').length,registered:registered.length,unlinked:registered.filter(x=>!confirmedIds.has(x[0].id)).length,ambiguousIds,pct:eligible.length?Math.round(100*confirmed.length/eligible.length):null};
}
/** Explicit proposal; receiver must persist and confirm separately, never creates history. */
export function linkExisting(p,h,key,id,n=new Date()){
 const o=auditPlan(p,h,n).rows.find(x=>x.key===key);
 if(o?.status!=='pendente'||!o.candidateIds?.includes(id))return null;
 return {...p,log:{...(p.log||{}),[key]:{s:'feito',id}}};
}
/** Never reinterpret legacy summaries. New summary stores semantics and historical cutoff. */
/** Retirar somente resposta explicitamente identificada como inválida/órfã; não apaga diário. */
export function unlinkInvalid(p,h,key,n=new Date()){
 const a=auditPlan(p,h,n);if(!p?.log||!Object.hasOwn(p.log,key)||(!a.rows.some(r=>r.key===key&&r.review)&&!a.orphans.some(r=>r.key===key)))return null;
 const log={...p.log};delete log[key];return {...p,log};
}
export function proposedArchive(p,h,n=new Date()){
 if(!p||!p.start||p.start>iso(n))return null;
 const a=auditPlan(p,h,n);
 return {name:p.name,start:p.start,end:p.end<iso(n)?p.end:iso(n),done:a.confirmed,past:a.eligible,semantics:'explicit-v1',cutoff:iso(n),total:a.total,pending:a.pending,missed:a.missed,registered:a.registered,unlinked:a.unlinked,review:a.review,pct:a.pct};
}
/** Existing plan should be archived before changing elapsed/answered occurrences.
 * Future-only changes are allowed iff actual past keys/signatures and explicit future answers are preserved. */
export function routineImpact(before,after,n=new Date()){
 const b=occurrences(before,before?.start,before?.end),a=occurrences(after,after?.start,after?.end);
 const older=new Map(b.filter(x=>due(x,n)||before.log?.[x.key]).map(x=>[x.key,signature(x)]));
 const current=new Map(a.filter(x=>due(x,n)||before.log?.[x.key]).map(x=>[x.key,signature(x)]));
 const changed=[...new Set([...older.keys(),...current.keys()])].filter(k=>older.get(k)!==current.get(k));
 const changedLog=Object.entries(before?.log||{}).filter(([k,v])=>JSON.stringify(after?.log?.[k])!==JSON.stringify(v)).map(([k])=>k);
 return {requiresArchive:changed.length>0||changedLog.length>0,changed,changedLog};
}
