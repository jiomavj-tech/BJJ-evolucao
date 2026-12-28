/** Flashcards de vocabulário — somente fatos do catálogo existente, não instruções de execução. */
import {TECHNIQUES,TECH_CATEGORIES,aliasesFor,techniqueSources} from './techniques.mjs';
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const sources=ids=>{const m=new Map();for(const id of ids)for(const s of techniqueSources(id))if(/^https:\/\//.test(s.url)&&!m.has(s.url))m.set(s.url,s);return [...m.values()];};
export function flashcards(){
 const groups=new Map(),cards=[];
 for(const t of TECHNIQUES){
  const aliases=aliasesFor(t.id),ids=[t.id];
  cards.push({id:'pt:'+t.id,direction:'pt',ids,categories:[t.cat],prompt:t.name,question:aliases.length?'Quais termos de busca associados aparecem no catálogo?':'Qual categoria aparece no catálogo?',answers:aliases.length?[...aliases]:[TECH_CATEGORIES[t.cat]],note:aliases.length?'Termos associados de busca, não necessariamente tradução literal.':'Sem termo inglês documentado nesta ficha; não inventamos tradução.',sources:sources(ids)});
  for(const a of aliases){const k=normalize(a),g=groups.get(k)||{label:a,techniques:[]};if(!g.techniques.some(x=>x.id===t.id))g.techniques.push(t);groups.set(k,g);}
 }
 for(const [key,g] of groups){
  const ids=g.techniques.map(t=>t.id);
  cards.push({id:'termo:'+key,direction:'termo',ids,categories:[...new Set(g.techniques.map(t=>t.cat))],prompt:g.label,question:'A quais fichas do catálogo este termo de busca está associado?',answers:g.techniques.map(t=>t.name),note:ids.length>1?'Há mais de uma ficha: não force uma única resposta.':'Associação de busca; não prova equivalência técnica ou execução.',sources:sources(ids)});
 }
 return cards;
}
export function filterCards(cards,{category='todas',direction='todos',query=''}={}){
 const q=normalize(query);
 return cards.filter(c=>(category==='todas'||c.categories.includes(category))&&(direction==='todos'||c.direction===direction)&&normalize(c.prompt).includes(q));
}
export const PROGRESS_KEY='bjj_flashcards_vocab_demo_v1';
export function validProgress(p,cards=flashcards()){
 if(!p||p.schema!==1||!p.marks||typeof p.marks!=='object'||Array.isArray(p.marks))return false;
 const ids=new Set(cards.map(c=>c.id)),keys=Object.keys(p.marks);
 return keys.length<=cards.length&&keys.every(k=>ids.has(k)&&['lembrei','rever'].includes(p.marks[k]));
}
export function updateProgress(old,id,result,cards=flashcards()){
 if(!validProgress(old,cards)||!cards.some(c=>c.id===id)||!['lembrei','rever'].includes(result))throw Error('Revisão inválida');
 return {schema:1,marks:{...old.marks,[id]:result}};
}
