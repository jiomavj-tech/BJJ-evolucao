/** Diagnóstico de tamanhos locais: não exporta mídias, não solicita persistência nem faz limpeza. */
export const BJJ_BACKUP_LIMIT=80_000_000; // limite atual do exportador JSON, em bytes
const finite=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
export function utf8Bytes(value){
 if(value===null)return 0; // chave ausente conhecida
 if(typeof value!=='string')return null;
 try{return new TextEncoder().encode(value).length;}catch{return null;}
}
export async function originStorageInfo(api){
 let usage=null,quota=null,persisted=null;
 try{if(typeof api?.estimate==='function'){const e=await api.estimate();usage=finite(e?.usage);quota=finite(e?.quota);}}catch{}
 try{if(typeof api?.persisted==='function'){const p=await api.persisted();if(typeof p==='boolean')persisted=p;}}catch{}
 return {usage,quota,persisted};
}
export function storageDiagnostic({raw,backupJson,media,origin,memoryOnly=false,conflict=false}={}){
 const storedBytes=utf8Bytes(raw),jsonBytes=utf8Bytes(backupJson),ok=media?.status==='ok';
 const photoBytes=ok?finite(media.bytes):null,photos=ok?finite(media.photos):null,base64Bytes=ok?finite(media.base64Bytes):null;
 const minimum=typeof backupJson==='string'&&jsonBytes!==null&&base64Bytes!==null?jsonBytes+base64Bytes:null;
 return {storedBytes,storedPresent:typeof raw==='string'?true:raw===null?false:null,jsonBytes:typeof backupJson==='string'?jsonBytes:null,
  photos,photoBytes,base64Bytes,mediaStatus:media?.status||'unknown',backupMinimum:minimum,
  nearLimit:minimum!==null&&minimum>=BJJ_BACKUP_LIMIT*.9,overEstimate:minimum!==null&&minimum>=BJJ_BACKUP_LIMIT,
  origin:{usage:finite(origin?.usage),quota:finite(origin?.quota),persisted:typeof origin?.persisted==='boolean'?origin.persisted:null},
  memoryOnly:!!memoryOnly,conflict:!!conflict};
}
export function formatStorageBytes(n){
 if(finite(n)===null)return 'Não informado';
 const units=['B','kB','MB','GB','TB'];let value=n,i=0;while(value>=1000&&i<units.length-1){value/=1000;i++;}
 return new Intl.NumberFormat('pt-BR',{maximumFractionDigits:i?2:0}).format(value)+' '+units[i];
}
