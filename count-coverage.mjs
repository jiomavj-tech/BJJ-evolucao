/** Preenchimento dos campos numéricos opcionais; não estima ausências nem redefine registros antigos. */
export const COUNT_FIELDS=Object.freeze({rounds:30,sweeps:50,passes:50,takedowns:50});
export function optionalInteger(raw,max,min=0){
 if(raw===null||raw===undefined||typeof raw==='string'&&!raw.trim())return {ok:true,value:undefined};
 if(typeof raw!=='string'&&typeof raw!=='number')return {ok:false,value:undefined};
 const n=Number(raw);return Number.isInteger(n)&&n>=min&&n<=max?{ok:true,value:n}:{ok:false,value:undefined};
}
export function knownCount(s,key){
 return Object.hasOwn(COUNT_FIELDS,key)&&Number.isInteger(s?.[key])&&s[key]>=0&&s[key]<=COUNT_FIELDS[key];
}
/** Campanha de cobertura: só campos presentes e válidos. Zero existente continua zero,
 * sem tentar inferir se o valor antigo veio de medição ou preenchimento padrão. */
export function countCoverage(history,key){
 const bjj=(history||[]).filter(s=>s?.type==='bjj');
 const values=bjj.filter(s=>knownCount(s,key)).map(s=>s[key]);
 return {n:values.length,population:bjj.length,total:values.length?values.reduce((a,b)=>a+b,0):null};
}
export const countsCoverage=history=>Object.fromEntries(Object.keys(COUNT_FIELDS).map(k=>[k,countCoverage(history,k)]));
export function formatCoverageCount(c){
 return c.population===0?'— (sem aulas)':(c.total===null?'—':String(c.total))+' ('+c.n+'/'+c.population+' preenchidos)';
}
