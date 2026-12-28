/** Busca local, sem alteração dos registros nem envio de dados. */
import {BY_ID} from './core.mjs';
import {techName,BELTS,PARTNER_OUT} from './bjj.mjs';
import {SESSION_KINDS,TROUBLE_SPOTS,aliasesFor} from './techniques.mjs';
const own=(obj,k)=>Object.hasOwn(obj,k)?obj[k]:undefined;
const arr=v=>Array.isArray(v)?v:[];
export const normalizeSearch=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export const exerciseName=item=>item?.name||own(BY_ID,item?.id)?.name||item?.id||'Exercício não identificado';
export function historyText(s){
 const base=[s.date,s.date?.split('-').reverse().join('/'),s.title,s.note,s.type==='bjj'?'jiu jitsu bjj tatame':'preparação física',own(SESSION_KINDS,s.kind)];
 for(const k of ['worked','given','taken'])for(const id of arr(s[k]))base.push(techName(id),id,...aliasesFor(id));
 for(const id of arr(s.trouble))base.push(own(TROUBLE_SPOTS,id)?.label||id);
 for(const p of arr(s.partners))base.push(p.name,own(BELTS,p.belt)?.label,own(PARTNER_OUT,p.out));
 for(const i of arr(s.items))base.push(exerciseName(i),i.id,i.dose);
 return normalizeSearch(base.filter(v=>typeof v==='string').join(' '));
}
export function parseQuery(q=''){
 let date=null,invalid=false;
 const rest=String(q).slice(0,180).replace(/\b(\d{4}-\d\d-\d\d|\d\d\/\d\d\/\d{4})\b/g,m=>{
  const d=m.includes('/')?m.split('/').reverse().join('-'):m;
  if(date&&date!==d)invalid=true;
  const epoch=Date.parse(d);if(!Number.isFinite(epoch)||new Date(epoch).toISOString().slice(0,10)!==d)invalid=true;
  date=d;return ' ';
 });
 return {date,invalid,words:normalizeSearch(rest).split(/\s+/).filter(Boolean)};
}
export function findHistory(history,{query='',type='todos',kind='todos',from='',to=''}={}){
 const q=parseQuery(query);if(q.invalid||from&&to&&from>to)return [];
 return (history||[]).filter(s=>{
  if(!s||(type!=='todos'&&s.type!==type)||(kind!=='todos'&&s.kind!==kind)||(from&&s.date<from)||(to&&s.date>to)||(q.date&&s.date!==q.date))return false;
  if(!q.words.length)return true;
  const text=historyText(s);return q.words.every(w=>text.includes(w));
 });
}
