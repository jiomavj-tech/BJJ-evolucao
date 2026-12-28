/** Protótipo de rascunho de diário BJJ: armazenamento local separado.
 * Não registra sessão, XP, histórico, mídia ou backup. Nenhuma sincronização.
 */
import {validBjjSession} from './bjj.mjs';
export const DRAFT_KEY='bjj_evolucao_rascunho_diario_v1';
export const DRAFT_FIELDS=Object.freeze({date:10,duration:12,rounds:12,rpe:12,focus:100,kind:20,sweeps:12,passes:12,takedowns:12,note:1000,submissionsRecorded:1});
export const DRAFT_PENDING=Object.freeze({'pt-name':40,'pt-belt':20,'pt-out':20,'pick-given':40,'pick-taken':40,'pick-worked':40});
const MAX_RAW=30000;
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exactStrings=(v,shape)=>plain(v)&&Object.keys(v).length===Object.keys(shape).length&&Object.entries(shape).every(([k,max])=>Object.hasOwn(v,k)&&typeof v[k]==='string'&&v[k].length<=max);
export function validDraftContent(c){
 return plain(c)&&(exactStrings(c.fields,DRAFT_FIELDS)&&['','0','1'].includes(c.fields.submissionsRecorded)||(!Object.hasOwn(c.fields??{},'submissionsRecorded')&&exactStrings(c.fields,Object.fromEntries(Object.entries(DRAFT_FIELDS).filter(([k])=>k!=='submissionsRecorded')))))&&exactStrings(c.pending,DRAFT_PENDING)&&plain(c.chips)&&Array.isArray(c.trouble)&&['given','taken','worked','partners'].every(k=>Array.isArray(c.chips[k]))&&validBjjSession({given:c.chips.given,taken:c.chips.taken,worked:c.chips.worked,partners:c.chips.partners,trouble:c.trouble});
}
export function validDiaryDraft(d){
 if(!plain(d)||d.schema!==1||typeof d.id!=='string'||!d.id||d.id.length>100||typeof d.savedAt!=='string'||d.savedAt.length>30||Number.isNaN(Date.parse(d.savedAt))||!validDraftContent(d.content))return false;
 return d.editingId===null?d.sourceHash===null:typeof d.editingId==='string'&&d.editingId.length>=1&&d.editingId.length<=100&&typeof d.sourceHash==='string'&&/^[0-9a-f]{64}$/.test(d.sourceHash);
}
/** A leitura inválida não sobrescreve nem apaga o valor original. */
export function readDiaryDraft(storage){
 let raw;try{raw=(storage??globalThis.localStorage).getItem(DRAFT_KEY);}catch{return {status:'unavailable',raw:null,draft:null};}
 if(raw===null)return {status:'none',raw:null,draft:null};
 if(typeof raw!=='string'||raw.length>MAX_RAW)return {status:'invalid',raw,draft:null};
 try{const draft=JSON.parse(raw);return validDiaryDraft(draft)?{status:'valid',raw,draft}:{status:'invalid',raw,draft:null};}catch{return {status:'invalid',raw,draft:null};}
}
export function writeDiaryDraft(draft,expectedRaw,storage=globalThis.localStorage){
 if(!validDiaryDraft(draft))throw Error('Rascunho inválido');
 const raw=JSON.stringify(draft);if(raw.length>MAX_RAW)throw Error('Rascunho muito grande');
 if(storage.getItem(DRAFT_KEY)!==expectedRaw)throw Error('O rascunho mudou em outra aba');
 storage.setItem(DRAFT_KEY,raw);return raw;
}
export function removeDiaryDraft(expectedRaw,storage=globalThis.localStorage){
 if(storage.getItem(DRAFT_KEY)!==expectedRaw)return false;
 storage.removeItem(DRAFT_KEY);return true;
}
/** Fingerprint local: impede retomar uma edição sobre o registro alterado, sem duplicar o original no rascunho. */
export async function draftSourceHash(record){
 if(!record||record.type!=='bjj'||typeof globalThis.crypto?.subtle?.digest!=='function')throw Error('Não foi possível verificar o registro de origem');
 const hash=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(record)));
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
export function sameDraftContent(a,b){
 const canonical=c=>({...c,fields:Object.fromEntries(Object.keys(DRAFT_FIELDS).map(k=>[k,c.fields[k]??'']))});
 return validDraftContent(a)&&validDraftContent(b)&&JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
}
