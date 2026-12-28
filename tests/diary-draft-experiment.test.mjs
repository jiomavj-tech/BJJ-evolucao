import test from 'node:test';
import assert from 'node:assert/strict';
import {DRAFT_KEY,DRAFT_FIELDS,DRAFT_PENDING,validDraftContent,validDiaryDraft,readDiaryDraft,writeDiaryDraft,removeDiaryDraft,draftSourceHash,sameDraftContent} from '../diary-draft.mjs';
const content={fields:Object.fromEntries(Object.keys(DRAFT_FIELDS).map(k=>[k,k==='note'?'Rascunho sintético':''])),pending:Object.fromEntries(Object.keys(DRAFT_PENDING).map(k=>[k,''])),chips:{given:[],taken:[],worked:['g-fechada'],partners:[]},trouble:['costas']};
const draft={schema:1,id:'synthetic',savedAt:'2026-12-28T02:00:00.000Z',editingId:null,sourceHash:null,content};
function mock(){let map=new Map(),fail=false;return {getItem:k=>map.has(k)?map.get(k):null,setItem(k,v){if(fail)throw new Error('quota');map.set(k,v)},removeItem:k=>map.delete(k),fail(v){fail=v}};}
test('rascunho incompleto é válido, sem coercer campos nem inventar treino',()=>{
 assert.equal(validDiaryDraft(draft),true);
 assert.equal(validDraftContent({...content,fields:{...content.fields,note:3}}),false);
 assert.equal(validDraftContent({...content,fields:{...content.fields,note:'a'.repeat(1001)}}),false);
 assert.equal(validDraftContent({...content,chips:{...content.chips,partners:[null]}}),false);
 assert.equal(validDiaryDraft({...draft,editingId:'old',sourceHash:null}),false);
 assert.equal(sameDraftContent(content,JSON.parse(JSON.stringify(content))),true);
});
test('quota, cópia inválida e conflito preservam bytes; descarte exige correspondência',()=>{
 const s=mock();assert.equal(readDiaryDraft(s).status,'none');const raw=writeDiaryDraft(draft,null,s);assert.equal(readDiaryDraft(s).draft.id,'synthetic');
 s.setItem('calistenia_bjj_v1','HISTORICO_ORIGINAL');s.fail(true);
 assert.throws(()=>writeDiaryDraft({...draft,id:'other'},raw,s),/quota/);assert.equal(s.getItem(DRAFT_KEY),raw);
 s.fail(false);const newRaw=writeDiaryDraft({...draft,id:'other'},raw,s);
 assert.throws(()=>writeDiaryDraft({...draft,id:'third'},raw,s),/outra aba/);assert.equal(removeDiaryDraft(raw,s),false);assert.equal(s.getItem(DRAFT_KEY),newRaw);
 assert.equal(s.getItem('calistenia_bjj_v1'),'HISTORICO_ORIGINAL');assert.equal(removeDiaryDraft(newRaw,s),true);
 s.setItem(DRAFT_KEY,'{malformado');assert.equal(readDiaryDraft(s).status,'invalid');assert.equal(s.getItem(DRAFT_KEY),'{malformado');
});
test('edição só guarda fingerprint do registro e detecta alteração',async()=>{
 const s={id:'old',type:'bjj',date:'2026-12-20',duration:60,note:'texto sintético'};
 const raw=JSON.stringify(s),hash=await draftSourceHash(s);
 assert.match(hash,/^[0-9a-f]{64}$/);assert.equal(await draftSourceHash(JSON.parse(raw)),hash);assert.notEqual(await draftSourceHash({...s,note:'alterado'}),hash);
 assert.equal(validDiaryDraft({...draft,editingId:'old',sourceHash:hash}),true);assert.equal(JSON.stringify(s),raw);
});

test('compatibilidade P1: rascunho anterior significa não informado; verdadeiro/falso preservados sem inferência',()=>{
 const legacy=structuredClone(content);delete legacy.fields.submissionsRecorded;
 assert.equal(validDraftContent(legacy),true);assert.equal(sameDraftContent(legacy,content),true);
 const explicit={...content,fields:{...content.fields,submissionsRecorded:'1'}};
 const partial={...content,fields:{...content.fields,submissionsRecorded:'0'}};
 assert.equal(validDraftContent(explicit),true);assert.equal(validDraftContent(partial),true);
 assert.equal(sameDraftContent(legacy,explicit),false);assert.equal(sameDraftContent(legacy,partial),false);
 assert.equal(validDraftContent({...content,fields:{...content.fields,submissionsRecorded:'x'}}),false);
 const storage=mock();const raw=writeDiaryDraft({...draft,content:explicit},null,storage);assert.equal(readDiaryDraft(storage).draft.content.fields.submissionsRecorded,'1');
 assert.throws(()=>writeDiaryDraft({...draft,content:partial},null,storage),/outra aba/);assert.equal(storage.getItem(DRAFT_KEY),raw);
});
