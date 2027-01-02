/** Rascunho local da sessão física, no mesmo registro JSON transacional.
 * O relógio recuperado sempre está pausado, nunca conta o intervalo fechado. */
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const short=(x,n)=>typeof x==='string'&&x.length<=n;
export const emptyFinish=()=>({duration:null,rpe:'',note:''});
export function validSeries(series,done){
 if(series===undefined)return true;
 return Array.isArray(series)&&series.length<=100&&series.length<=Number(done||0)&&new Set(series.map(x=>x?.n)).size===series.length&&series.every(x=>obj(x)&&int(x.n,1,Number(done||0))&&Object.keys(x).every(k=>['n','reps','kg','seconds'].includes(k))&&(x.reps!==undefined||x.kg!==undefined||x.seconds!==undefined)&&(x.reps===undefined||int(x.reps,1,1000))&&(x.kg===undefined||finite(x.kg,0,1000))&&(x.seconds===undefined||int(x.seconds,1,3600)));
}
export function setSeriesField(rows,n,field,raw){
 if(!int(n,1,100)||!['reps','kg','seconds'].includes(field))return null;
 const text=String(raw).trim(),v=text===''?undefined:Number(text.replace(',','.'));
 if(v!==undefined&&(field==='kg'?!finite(v,0,1000):!int(v,1,field==='reps'?1000:3600)))return null;
 const item={...(rows.find(x=>x.n===n)||{n})};if(v===undefined)delete item[field];else item[field]=v;
 return [...rows.filter(x=>x.n!==n),...(Object.keys(item).length>1?[item]:[])].sort((a,b)=>a.n-b.n);
}
export function timerSnapshot(t){
 if(!t)return null;
 return {...t,status:t.status==='running'?'paused':t.status,reason:t.status==='running'?'recuperado':t.reason,last:null,slots:t.slots.map(s=>({...s}))};
}
function validTimer(t,maxItems){
 if(t===null)return true;
 if(!obj(t)||!['ready','paused','done','stopped'].includes(t.status)||!['work','rest'].includes(t.phase)||t.last!==null||!Array.isArray(t.slots)||!t.slots.length||t.slots.length>200||!int(t.workMs,5000,300000)||t.workMs%1000!==0||!int(t.restMs,0,300000)||t.restMs%1000!==0||!int(t.cursor,0,t.slots.length)||!finite(t.remainingMs,0,t.phase==='work'?t.workMs:t.restMs)||!([null,'modo','oculto','intervalo','recuperado'].includes(t.reason)))return false;
 if((t.status==='done')!==(t.cursor===t.slots.length)||t.status==='done'&&t.remainingMs!==0||t.status!=='done'&&t.remainingMs<=0)return false;
 return t.slots.every(s=>obj(s)&&short(s.name,200)&&typeof s.id==='string'&&/^\d{1,2}$/.test(s.id)&&int(Number(s.id),0,maxItems-1)&&int(s.series,1,20)&&int(s.sets,s.series,20));
}
export function validPhysicalDraft(d,w){
 if(d===undefined)return true;
 if(!obj(d)||d.version!==1||!obj(d.finish)||!obj(d.config)||typeof d.applied!=='boolean'||!obj(d.series))return false;
 const f=d.finish,c=d.config,max=w.day?.ids?.length||100;
 if(!(f.duration===null||short(f.duration,20))||!short(f.note,1000)||!['','1','2','3','4','5','6','7','8','9','10'].includes(f.rpe))return false;
 if(!['15','20','30','custom'].includes(c.work)||!short(c.custom,20)||!short(c.rest,20)||!['plan','1','2','3','4','5','6','7','8','9','10'].includes(c.sets)||!short(c.target,12)||!(c.target==='all'||/^ex:\d{1,2}$/.test(c.target)))return false;
 if(!validTimer(d.timer,max))return false;
 if(d.baseline!==null&&(!obj(d.baseline)||Object.entries(d.baseline).some(([k,v])=>!/^\d{1,2}$/.test(k)||!int(Number(k),0,max-1)||!int(v,0,100))))return false;
 if(d.timer&&d.baseline===null)return false;
 return Object.entries(d.series).every(([k,v])=>/^\d{1,2}$/.test(k)&&int(Number(k),0,max-1)&&validSeries(v,w.completed[k]));
}

export function validCustomRoutine(r,byId){
 if(r===undefined||r===null)return true;
 return obj(r)&&typeof r.title==='string'&&!!r.title.trim()&&r.title.length<=80&&Array.isArray(r.rows)&&r.rows.length>0&&r.rows.length<=12&&new Set(r.rows.map(x=>x?.id)).size===r.rows.length&&r.rows.every(x=>obj(x)&&typeof x.id==='string'&&Object.hasOwn(byId,x.id)&&int(x.sets,1,10));
}
