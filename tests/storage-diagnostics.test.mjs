import test from 'node:test';import assert from 'node:assert/strict';
import {measureMediaFootprint} from '../media.mjs';
import {BJJ_BACKUP_LIMIT,utf8Bytes,originStorageInfo,storageDiagnostic,formatStorageBytes} from '../storage-diagnostics.mjs';
test('contagem agregada de blobs e zero conhecido, sem abrir ou codificar imagens',()=>{
 const a=new Blob(['abc'],{type:'image/jpeg'}),b=new Blob(['1234'],{type:'image/png'});
 const records=[['tec:one',{frames:[a,null]}],['ex:two',{frames:[undefined,b]}]];
 const m=measureMediaFootprint(records);
 assert.deepEqual(m,{status:'ok',photos:2,bytes:7,base64Bytes:Math.ceil(3/3)*4+'data:image/jpeg;base64,'.length+Math.ceil(4/3)*4+'data:image/png;base64,'.length});
 assert.deepEqual(measureMediaFootprint([]),{status:'ok',photos:0,bytes:0,base64Bytes:0});
 assert.deepEqual(measureMediaFootprint([['__bjj_restore_pending__',{}],...records]),{status:'pending'});
 assert.deepEqual(measureMediaFootprint([['tec:bad',{frames:[{}]}]]),{status:'invalid'});
 assert.equal(a.size,3);assert.equal(b.size,4);
});
test('API origem: zero conhecido, erro/desconhecido e nunca solicita persistência',async()=>{
 let writes=0;const info=await originStorageInfo({estimate:async()=>({usage:0,quota:1e9}),persisted:async()=>false,persist:async()=>{writes++;return true;}});
 assert.deepEqual(info,{usage:0,quota:1e9,persisted:false});assert.equal(writes,0);
 const unknown=await originStorageInfo({estimate:async()=>{throw Error('quota');},persisted:async()=>{throw Error('indisponível');}});
 assert.deepEqual(unknown,{usage:null,quota:null,persisted:null});assert.deepEqual(await originStorageInfo(undefined),unknown);
 assert.deepEqual(await originStorageInfo({estimate:async()=>({usage:-1,quota:0}),persisted:async()=>true}),{usage:null,quota:0,persisted:true});
});
test('diagnóstico não retorna conteúdo, distingue chave ausente de leitura falha e marca limite aproximado',()=>{
 assert.equal(utf8Bytes('á'),2);assert.equal(utf8Bytes(null),0);assert.equal(utf8Bytes(undefined),null);assert.equal(formatStorageBytes(0),'0 B');assert.equal(formatStorageBytes(null),'Não informado');
 const m={status:'ok',photos:1,bytes:1,base64Bytes:27},d=storageDiagnostic({raw:'segredo-sintético',backupJson:'{}',media:m,origin:{usage:0,quota:1e9,persisted:false}});
 assert.ok(!JSON.stringify(d).includes('segredo'));assert.equal(d.backupMinimum,29);assert.equal(d.storedPresent,true);assert.equal(d.nearLimit,false);
 const none=storageDiagnostic({raw:null,backupJson:'{}',media:{status:'ok',photos:0,bytes:0,base64Bytes:0}});
 assert.equal(none.storedBytes,0);assert.equal(none.storedPresent,false);assert.equal(none.photos,0);
 const unknown=storageDiagnostic({media:{status:'invalid'}});
 assert.equal(unknown.storedPresent,null);assert.equal(unknown.storedBytes,null);assert.equal(unknown.photos,null);assert.equal(unknown.backupMinimum,null);
 const over=storageDiagnostic({backupJson:'{}',media:{...m,base64Bytes:BJJ_BACKUP_LIMIT-1},memoryOnly:true,conflict:true});assert.equal(over.nearLimit,true);assert.equal(over.overEstimate,true);assert.equal(over.memoryOnly,true);assert.equal(over.conflict,true);
});
